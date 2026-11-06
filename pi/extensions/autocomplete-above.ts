// Draws the editor's autocomplete menu as an overlay above the editor instead of
// appending it below, so opening `/`, `@`, or `$` completion never resizes the
// layout. Fullscreen only; regular mode keeps Pi's inline menu.
import type { ExtensionAPI, Theme } from "@earendil-works/pi-coding-agent";
import type { Component, OverlayHandle, OverlayOptions, TUI } from "@earendil-works/pi-tui";

type AutocompleteEditor = Component & { isShowingAutocomplete(): boolean };
type LayoutFrame = { height: number; lines: string[] };

const PATCHED = Symbol.for("dot.autocompleteAbove.patched");
const ANSI = /\x1b(?:\[[0-9;?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)|_[^\x07\x1b]*(?:\x07|\x1b\\))/g;

function isAutocompleteEditor(value: unknown): value is AutocompleteEditor {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as AutocompleteEditor).isShowingAutocomplete === "function" &&
    typeof (value as AutocompleteEditor).render === "function"
  );
}

// Editor wrappers such as Zentui's keep the real editor in `base`; render through
// the outer wrapper so its menu styling is kept.
function unwrapEditor(value: unknown): AutocompleteEditor | undefined {
  for (let depth = 0; depth < 5 && typeof value === "object" && value !== null; depth++) {
    if (isAutocompleteEditor(value)) return value;
    value = (value as { base?: unknown }).base;
  }
  return undefined;
}

type MountedEditor = { component: Component; editor: AutocompleteEditor };

function findEditor(component: unknown, seen = new Set<unknown>()): MountedEditor | undefined {
  if (typeof component !== "object" || component === null || seen.has(component)) return undefined;
  seen.add(component);
  const editor = unwrapEditor(component);
  if (editor) return { component: component as Component, editor };
  const children = (component as { children?: unknown }).children;
  if (!Array.isArray(children)) return undefined;
  for (const child of children) {
    const editor = findEditor(child, seen);
    if (editor) return editor;
  }
  return undefined;
}

// The editor frame ends at its bottom border; everything after it is the menu.
function menuStart(lines: string[]): number {
  for (let index = 1; index < lines.length; index++) {
    if (lines[index].replace(ANSI, "").startsWith("─")) return index + 1;
  }
  return lines.length;
}

function frameRow(frame: LayoutFrame, editorLines: string[]): number | undefined {
  const first = editorLines[0];
  const last = editorLines.at(-1);
  for (let row = frame.lines.length - editorLines.length; row >= 0; row--) {
    if (frame.lines[row] === first && frame.lines[row + editorLines.length - 1] === last) return row;
  }
  return undefined;
}

export default function (pi: ExtensionAPI) {
  pi.on("session_start", (_event, ctx) => {
    if (ctx.mode !== "tui") return;

    ctx.ui.setWidget("autocomplete-above", (tui: TUI, theme: Theme) => {
      let menu: string[] = [];
      let handle: OverlayHandle | undefined;
      let previousEditorLines: string[] = [];
      let rowsBelowEditor: number | undefined;
      const options: OverlayOptions = { row: 0, col: 0, width: "100%", nonCapturing: true };

      let menuOwner: AutocompleteEditor | undefined;

      const hideMenu = () => {
        menu = [];
        handle?.hide();
        handle = undefined;
      };

      // Selectors such as /model replace the editor without closing its menu, so
      // only draw while the menu's editor is still mounted and showing it.
      const overlay: Component = {
        render: (width) => {
          const mounted = findEditor(tui);
          if (mounted?.editor !== menuOwner || !menuOwner?.isShowingAutocomplete()) {
            queueMicrotask(hideMenu);
            return [];
          }
          return [theme.fg("borderMuted", "─".repeat(width)), ...menu];
        },
        invalidate: () => {},
      };

      const patch = ({ component, editor }: MountedEditor) => {
        if ((component as Record<symbol, unknown>)[PATCHED]) return;
        (component as Record<symbol, unknown>)[PATCHED] = true;
        const render = component.render.bind(component);

        component.render = (width) => {
          const lines = render(width);
          if (tui.mode !== "fullscreen") return lines;

          const frame = (tui as unknown as { currentLayout?: LayoutFrame }).currentLayout;
          if (frame && previousEditorLines.length > 0) {
            const row = frameRow(frame, previousEditorLines);
            if (row !== undefined) rowsBelowEditor = frame.height - row - previousEditorLines.length;
          }

          const split = menuStart(lines);
          const editorLines = lines.slice(0, split);
          menu = editor.isShowingAutocomplete() ? lines.slice(split) : [];
          previousEditorLines = editorLines;

          if (menu.length === 0 || rowsBelowEditor === undefined) {
            const inline = menu.length === 0 ? editorLines : lines;
            hideMenu();
            return inline;
          }

          menuOwner = editor;
          const editorTop = tui.terminal.rows - rowsBelowEditor - editorLines.length;
          options.row = Math.max(0, editorTop - menu.length - 1);
          handle ??= tui.showOverlay(overlay, options);
          return editorLines;
        };
      };

      const patchCurrentEditor = () => {
        const mounted = findEditor(tui);
        if (mounted) patch(mounted);
      };
      const removeListener = tui.addInputListener(() => {
        patchCurrentEditor();
        return undefined;
      });

      return {
        render: () => {
          patchCurrentEditor();
          return [];
        },
        invalidate: () => {},
        dispose: () => {
          removeListener();
          handle?.hide();
        },
      };
    });
  });
}
