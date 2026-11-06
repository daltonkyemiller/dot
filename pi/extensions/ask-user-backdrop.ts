import type { ExtensionAPI, Theme } from "@earendil-works/pi-coding-agent";
import { mixColors, visibleWidth, type Component, type OverlayHandle, type OverlayOptions, type TUI } from "@earendil-works/pi-tui";

const BACKDROP_MIX = 0.72;
const SGR_PATTERN = /\x1b\[[0-9;:]*m/g;
const RESET_STYLE = "\x1b[0m";

// Pi 1.4 exposes no public backdrop hook. Keep the internal dependency isolated here.
type BackdropHost = TUI & {
  compositeOverlays(lines: string[], width: number, height: number): string[];
};

function supportsBackdrop(tui: TUI): tui is BackdropHost {
  return "compositeOverlays" in tui
    && typeof tui.compositeOverlays === "function";
}

export function installAskBackdrop(tui: TUI, getTheme: () => Theme, isQuestionPending: () => boolean) {
  if (!supportsBackdrop(tui)) return undefined;

  const originalComposite = tui.compositeOverlays;
  const originalShowOverlay = tui.showOverlay;
  const trackedOverlays = new Map<OverlayHandle, { options?: OverlayOptions; restore(): void }>();

  function dimLine(line: string) {
    // Image payloads are not text; leave their control strings byte-for-byte intact.
    if (line.includes("\x1b_G") || line.includes("\x1b]1337;File=")) return line;
    const theme = getTheme();
    const foreground = mixColors(theme.colors.text, theme.colors.toolPendingBg, BACKDROP_MIX, "srgb");
    return RESET_STYLE + theme.style(line.replace(SGR_PATTERN, ""), { fg: foreground }) + RESET_STYLE;
  }

  const showOverlay: TUI["showOverlay"] = function (component, options) {
    if (!isQuestionPending()) return originalShowOverlay.call(tui, component, options);

    const originalRender = component.render;
    const render: Component["render"] = function (width) {
      const panelBackground = getTheme().getBgAnsi("customMessageBg");
      return originalRender.call(component, width).map((line) => {
        const padding = " ".repeat(Math.max(0, width - visibleWidth(line)));
        // Restore the panel surface after resets and transparent background resets inside its content.
        const filled = (line + padding).replace(/\x1b\[(?:0|49)?m/g, (reset) => reset + panelBackground);
        return panelBackground + filled + RESET_STYLE;
      });
    };
    component.render = render;
    const handle = originalShowOverlay.call(tui, component, options);
    const originalHide = handle.hide;
    const restore = () => {
      if (component.render === render) component.render = originalRender;
      if (handle.hide === hide) handle.hide = originalHide;
    };
    const hide = () => {
      trackedOverlays.delete(handle);
      restore();
      originalHide.call(handle);
    };
    handle.hide = hide;
    trackedOverlays.set(handle, { options, restore });
    return handle;
  };

  const composite: BackdropHost["compositeOverlays"] = function (lines, width, height) {
    const hasVisibleQuestion = isQuestionPending() && [...trackedOverlays].some(([handle, entry]) =>
      !handle.isHidden() && (entry.options?.visible?.(width, height) ?? true));
    const background = hasVisibleQuestion ? lines.map(dimLine) : lines;
    return originalComposite.call(tui, background, width, height);
  };

  tui.showOverlay = showOverlay;
  tui.compositeOverlays = composite;
  tui.requestRender();

  return () => {
    if (tui.showOverlay === showOverlay) tui.showOverlay = originalShowOverlay;
    if (tui.compositeOverlays === composite) tui.compositeOverlays = originalComposite;
    for (const entry of trackedOverlays.values()) entry.restore();
    trackedOverlays.clear();
    tui.requestRender(true);
  };
}

export default function (pi: ExtensionAPI) {
  let pendingQuestions = 0;
  let removeBackdrop: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined;

  function cleanup() {
    unsubscribe?.();
    unsubscribe = undefined;
    removeBackdrop?.();
    removeBackdrop = undefined;
    pendingQuestions = 0;
  }

  pi.on("session_start", async (_event, ctx) => {
    cleanup();
    if (ctx.mode !== "tui") return;

    unsubscribe = pi.events.on("herdr:blocked", (data: unknown) => {
      if (typeof data !== "object" || data === null || !("active" in data)) return;
      if (data.active === true) pendingQuestions += 1;
      if (data.active === false) pendingQuestions = Math.max(0, pendingQuestions - 1);
    });

    await ctx.ui.custom<void>((tui, _theme, _keybindings, done) => {
      removeBackdrop = installAskBackdrop(tui, () => ctx.ui.theme, () => pendingQuestions > 0);
      if (!removeBackdrop) ctx.ui.notify("ask_user backdrop: incompatible Pi renderer; no rendering hooks installed.", "warning");
      done();
      return { render: () => [] };
    });
  });

  pi.on("session_shutdown", cleanup);
}
