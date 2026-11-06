import { readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, extname, resolve } from "node:path";
import { convertToPng, ToolExecutionComponent, type ExtensionAPI, type ExtensionContext, type Theme } from "@earendil-works/pi-coding-agent";
import {
  allocateImageId, deleteKittyImage, getCapabilities, getImageDimensions,
  Image, matchesKey, truncateToWidth, visibleWidth,
  type Component, type TUI, type TuiMouseEvent,
} from "@earendil-works/pi-tui";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const IMAGE_MIME_TYPES = new Map([
  [".png", "image/png"], [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"],
  [".gif", "image/gif"], [".webp", "image/webp"],
]);

export interface LightboxImage {
  readonly data: string;
  readonly mimeType: string;
  readonly label: string;
}

type OverlayHost = TUI & {
  compositeOverlays(lines: string[], width: number, height: number): string[];
};

function supportsBackdrop(tui: TUI): tui is OverlayHost {
  return "compositeOverlays" in tui && typeof tui.compositeOverlays === "function";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function collectSessionImages(entries: readonly unknown[]): LightboxImage[] {
  return entries.flatMap((entry) => {
    if (!isRecord(entry) || entry.type !== "message" || !isRecord(entry.message)) return [];
    const message = entry.message;
    if (!Array.isArray(message.content)) return [];
    const label = typeof message.toolName === "string" ? message.toolName : String(message.role);
    return message.content.flatMap((block: unknown) => {
      if (!isRecord(block) || block.type !== "image" || typeof block.data !== "string" || typeof block.mimeType !== "string") return [];
      return [{ data: block.data, mimeType: block.mimeType, label }];
    });
  });
}

// Pi exposes Image but not its source or image-click hooks. Isolate and check this private seam.
function sourceOf(image: unknown): LightboxImage | undefined {
  if (!isRecord(image) || typeof image.base64Data !== "string" || typeof image.mimeType !== "string") return undefined;
  return { data: image.base64Data, mimeType: image.mimeType, label: "Image preview" };
}

export function imagePlacement(line: string) {
  const match = /\x1b_G([^;]*);/.exec(line);
  if (!match) return undefined;
  const controls = new Map(match[1].split(",").map((control) => {
    const [key, value] = control.split("=");
    return [key, Number(value)];
  }));
  const imageId = controls.get("i");
  const columns = controls.get("c");
  const rows = controls.get("r");
  if (!imageId || !columns || !rows) return undefined;
  return { imageId, columns, rows };
}

export function toolImageAt(tool: Component, event: TuiMouseEvent): LightboxImage | undefined {
  if (!("imageComponents" in tool) || !Array.isArray(tool.imageComponents)) return undefined;
  const lines = tool.render(event.width);
  for (const image of tool.imageComponents) {
    if (!(image instanceof Image)) continue;
    const id = image.getImageId();
    if (id === undefined) continue;
    for (const [row, line] of lines.entries()) {
      const metadata = imagePlacement(line);
      if (metadata?.imageId !== id) continue;
      const col = visibleWidth(line.slice(0, line.indexOf("\x1b_G")));
      if (event.y >= row && event.y < row + metadata.rows && event.x >= col && event.x < col + metadata.columns) return sourceOf(image);
    }
  }
  return undefined;
}

function isPrimary(event: TuiMouseEvent): boolean {
  return event.button === "left" && !event.shift && !event.alt && !event.ctrl;
}

export function installImageClicks(tui: TUI, open: (image: LightboxImage) => void): () => void {
  const toolPrototype = ToolExecutionComponent.prototype;
  const imagePrototype: Component = Image.prototype;
  const originalToolMouse = toolPrototype.handleMouse;
  const originalImageMouse = imagePrototype.handleMouse;
  let isInstalled = true;

  function handleImage(event: TuiMouseEvent, image: LightboxImage | undefined) {
    if (!isInstalled || tui.mode !== "fullscreen" || tui.hasOverlay() || !image || !isPrimary(event)) return undefined;
    if (event.type === "press") return { handled: true };
    if (event.type !== "click") return undefined;
    open(image);
    return { handled: true };
  }

  const toolMouse: typeof originalToolMouse = function (this: ToolExecutionComponent, event) {
    if (isInstalled && isPrimary(event) && (event.type === "press" || event.type === "click")) {
      const handled = handleImage(event, toolImageAt(this, event));
      if (handled) return { handled: true, target: { component: this, originX: event.screenX - event.x, originY: event.screenY - event.y, width: event.width, height: event.height } };
    }
    return originalToolMouse.call(this, event);
  };
  const imageMouse: NonNullable<Component["handleMouse"]> = function (this: Image, event) {
    return handleImage(event, sourceOf(this)) ?? originalImageMouse?.call(this, event);
  };
  toolPrototype.handleMouse = toolMouse;
  imagePrototype.handleMouse = imageMouse;

  return () => {
    isInstalled = false;
    if (toolPrototype.handleMouse === toolMouse) toolPrototype.handleMouse = originalToolMouse;
    if (imagePrototype.handleMouse === imageMouse) {
      if (originalImageMouse) imagePrototype.handleMouse = originalImageMouse;
      else Reflect.deleteProperty(imagePrototype, "handleMouse");
    }
  };
}

export class ImageLightbox implements Component {
  private image: Image | undefined;
  private cachedSize = "";
  private readonly imageId = allocateImageId();

  constructor(
    private readonly source: LightboxImage,
    private readonly tui: TUI,
    private readonly theme: Theme,
    private readonly close: () => void,
  ) {}

  render(width: number): string[] {
    const height = Math.max(1, this.tui.terminal.rows);
    const imageHeight = Math.max(1, height - 1);
    const size = `${width}:${imageHeight}`;
    if (!this.image || this.cachedSize !== size) {
      this.cachedSize = size;
      this.image = new Image(this.source.data, this.source.mimeType, { fallbackColor: (text) => this.theme.fg("warning", text) }, {
        maxWidthCells: Math.max(1, width - 2), maxHeightCells: imageHeight, imageId: this.imageId,
      });
    }
    const imageLines = this.image.render(width);
    const metadata = imageLines.map(imagePlacement).find((entry) => entry !== undefined);
    const left = Math.max(0, Math.floor((width - (metadata?.columns ?? width)) / 2));
    const top = Math.max(0, Math.floor((imageHeight - imageLines.length) / 2));
    const lines = Array.from({ length: height }, () => " ".repeat(width));
    for (const [index, line] of imageLines.entries()) {
      if (top + index >= imageHeight) break;
      lines[top + index] = " ".repeat(left) + line + " ".repeat(Math.max(0, width - left - visibleWidth(line)));
    }
    const label = this.source.label.replace(/[\x00-\x1f\x7f-\x9f]/g, " ");
    lines[height - 1] = this.theme.fg("dim", truncateToWidth(` Esc / q close · ${label}`, width, ""));
    return lines;
  }

  handleInput(data: string): void {
    if (matchesKey(data, "escape") || matchesKey(data, "ctrl+c") || data === "q") this.close();
  }

  handleMouse(event: TuiMouseEvent) {
    if (event.type === "click" && event.button === "left" && event.y === event.height - 1) this.close();
    return { handled: true };
  }

  invalidate(): void {
    this.image?.invalidate();
  }

  dispose(): void {
    this.tui.terminal.write(deleteKittyImage(this.imageId));
  }
}

export async function readLocalImage(path: string, cwd: string): Promise<LightboxImage> {
  const unquoted = path.replace(/^(["'])(.*)\1$/, "$2");
  const expanded = unquoted.startsWith("~/") ? resolve(homedir(), unquoted.slice(2)) : resolve(cwd, unquoted);
  const mimeType = IMAGE_MIME_TYPES.get(extname(expanded).toLowerCase());
  if (!mimeType) throw new Error("Choose a PNG, JPEG, GIF, or WebP image.");
  const info = await stat(expanded);
  if (!info.isFile() || info.size > MAX_FILE_BYTES) throw new Error("Choose a regular image file smaller than 50 MiB.");
  const data = (await readFile(expanded)).toString("base64");
  if (!getImageDimensions(data, mimeType)) throw new Error("The file does not contain a supported image.");
  return { data, mimeType, label: basename(expanded) };
}

export default function (pi: ExtensionAPI) {
  let removeClicks: (() => void) | undefined;
  let closeViewer: (() => void) | undefined;
  let isOpening = false;
  let generation = 0;

  async function show(source: LightboxImage, ctx: ExtensionContext) {
    if (ctx.mode !== "tui" || isOpening) return;
    if (getCapabilities().images !== "kitty") {
      ctx.ui.notify("Image lightbox needs a Kitty-graphics-capable terminal, such as Rex.", "warning");
      return;
    }
    isOpening = true;
    const openedAt = generation;
    try {
      const converted = source.mimeType === "image/png" ? source : await convertToPng(source.data, source.mimeType);
      if (openedAt !== generation) return;
      if (!converted) throw new Error("Could not convert this image to PNG for the terminal.");
      await ctx.ui.custom<void>((tui, theme, _keys, done) => {
        if (!supportsBackdrop(tui)) throw new Error("Image lightbox is incompatible with this Pi renderer.");
        const originalComposite = tui.compositeOverlays;
        const viewer = new ImageLightbox({ ...source, ...converted }, tui, theme, done);
        let isVisible = true;
        // Pi otherwise preserves underlying image lines through overlays. Blank the base, not the transcript.
        const composite: OverlayHost["compositeOverlays"] = (lines, width, height) =>
          originalComposite.call(tui, isVisible ? lines.map(() => "") : lines, width, height);
        tui.compositeOverlays = composite;
        closeViewer = done;
        return {
          render: (width) => viewer.render(width),
          handleInput: (data) => viewer.handleInput(data),
          handleMouse: (event) => viewer.handleMouse(event),
          invalidate: () => viewer.invalidate(),
          dispose() {
            isVisible = false;
            // Pi's TUI proxy returns a new bound function on every read, so identity checks cannot own this cleanup.
            tui.compositeOverlays = originalComposite;
            viewer.dispose();
            closeViewer = undefined;
            // A screen redraw alone can reuse placement-only commands for thumbnails hidden by the viewer.
            // Rebuild mounted images so the restored transcript transmits their pixels again.
            tui.invalidate();
            tui.requestRender(true);
          },
        };
      }, { overlay: true, overlayOptions: { width: "100%", maxHeight: "100%", anchor: "top-left", margin: 0 } });
    } catch (error) {
      ctx.ui.notify(`Image lightbox: ${error instanceof Error ? error.message : String(error)}`, "error");
    } finally {
      if (openedAt === generation) isOpening = false;
    }
  }

  async function openLatest(ctx: ExtensionContext) {
    const images = collectSessionImages(ctx.sessionManager.getBranch());
    const image = images.at(-1);
    if (!image) {
      ctx.ui.notify("No images on this session branch yet. Use /image path/to/image.png to open a file.", "info");
      return;
    }
    await show(image, ctx);
  }

  pi.registerCommand("image", {
    description: "Fit the latest session image (or a local image path) to the terminal; Esc closes",
    handler: async (args, ctx) => {
      if (!args.trim()) return openLatest(ctx);
      try {
        await show(await readLocalImage(args.trim(), ctx.cwd), ctx);
      } catch (error) {
        ctx.ui.notify(`Image lightbox: ${error instanceof Error ? error.message : String(error)}`, "error");
      }
    },
  });
  pi.registerShortcut("ctrl+alt+i", { description: "Maximize the latest session image", handler: openLatest });

  function cleanup() {
    generation += 1;
    closeViewer?.();
    closeViewer = undefined;
    removeClicks?.();
    removeClicks = undefined;
    isOpening = false;
  }

  pi.on("session_start", async (_event, ctx) => {
    cleanup();
    if (ctx.mode !== "tui") return;
    await ctx.ui.custom<void>((tui, _theme, _keys, done) => {
      removeClicks = installImageClicks(tui, (image) => { void show(image, ctx); });
      done();
      return { render: () => [], invalidate() {} };
    });
  });
  pi.on("session_shutdown", cleanup);
}
