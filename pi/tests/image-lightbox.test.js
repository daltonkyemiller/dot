import { afterEach, describe, expect, mock, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";

const installRoot = join(homedir(), ".pi/agent/install");
const version = readFileSync(join(installRoot, "current-version"), "utf8").trim();
const modules = join(installRoot, "releases", version, "node_modules/@earendil-works");
const tui = await import(join(modules, "pi-tui/dist/index.js"));
const agent = await import(join(modules, "pi-coding-agent/dist/index.js"));
const { createInteractiveTuiReference } = await import(join(modules, "pi-coding-agent/dist/modes/interactive/tui-renderer.js"));
mock.module("@earendil-works/pi-tui", () => tui);
mock.module("@earendil-works/pi-coding-agent", () => agent);
const { default: register, collectSessionImages, imagePlacement, ImageLightbox, installImageClicks, readLocalImage, toolImageAt } = await import("../extensions/image-lightbox.ts");
agent.initTheme("dark");

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=";
const source = { data: PNG, mimeType: "image/png", label: "Screenshot" };
const theme = { fg: (_token, text) => text };
const cleanups = [];
afterEach(() => { for (const cleanup of cleanups.splice(0).reverse()) cleanup(); });

function fixture(Renderer = tui.TuiAltScreen) {
  const writes = [];
  const terminal = { columns: 80, rows: 24, hideCursor() {}, write: (text) => writes.push(text) };
  const screen = new Renderer(terminal);
  screen.requestRender = () => {};
  tui.setCapabilities({ images: "kitty", trueColor: true, hyperlinks: true });
  tui.setCellDimensions({ widthPx: 10, heightPx: 20 });
  return { screen, terminal, writes };
}

function mouse(overrides = {}) {
  return { type: "click", button: "left", x: 0, y: 0, screenX: 0, screenY: 0, width: 80, height: 24, shift: false, ctrl: false, alt: false, ...overrides };
}

function toolFixture(screen, renderShell = "default") {
  const definition = {
    renderShell,
    renderCall: () => new tui.Text("Read screenshot", 0, 0),
    renderResult: () => new tui.Text("Screenshot loaded", 0, 0),
  };
  const tool = new agent.ToolExecutionComponent("read", "call-1", {}, {}, definition, screen, "/tmp");
  tool.updateResult({ content: [{ type: "image", data: PNG, mimeType: "image/png" }], details: {} });
  const lines = tool.render(80);
  const row = lines.findIndex((line) => imagePlacement(line));
  return { tool, row };
}

describe("session images", () => {
  test("reads only supplied branch entries and leaves messages unchanged", () => {
    const entries = [
      { type: "custom", data: source },
      { type: "message", message: { role: "user", content: [{ type: "image", ...source }] } },
      { type: "message", message: { role: "toolResult", toolName: "read", content: [{ type: "text", text: "x" }, { type: "image", ...source }] } },
      { type: "message", message: { role: "assistant", content: "No image" } },
      { type: "message", message: { content: [{ type: "image", data: 42 }] } },
    ];
    const before = JSON.stringify(entries);
    expect(collectSessionImages(entries)).toEqual([{ ...source, label: "user" }, { ...source, label: "read" }]);
    expect(JSON.stringify(entries)).toBe(before);
  });
});

for (const Renderer of [tui.TuiMainScreen, tui.TuiAltScreen]) {
  describe(Renderer.name, () => {
    test("fits the viewport, handles resize, and removes only its own image on disposal", () => {
      const { screen, terminal, writes } = fixture(Renderer);
      const lightbox = new ImageLightbox(source, screen, theme, () => {});
      const lines = lightbox.render(80);
      expect(lines).toHaveLength(24);
      expect(lines.at(-1)).toContain("Esc / q close");
      const placement = lines.map(imagePlacement).find(Boolean);
      expect(placement.columns).toBeLessThanOrEqual(80);
      expect(placement.rows).toBeLessThanOrEqual(23);
      terminal.rows = 6;
      const resized = lightbox.render(12);
      expect(resized).toHaveLength(6);
      expect(resized.every((line) => tui.visibleWidth(line) <= 12)).toBe(true);
      lightbox.dispose();
      expect(writes).toEqual([tui.deleteKittyImage(placement.imageId)]);
    });

    test("Escape, q, Ctrl+C and the footer close without leaking input", () => {
      const { screen } = fixture(Renderer);
      let closes = 0;
      const lightbox = new ImageLightbox(source, screen, theme, () => { closes++; });
      lightbox.handleInput("z");
      expect(closes).toBe(0);
      for (const key of ["\x1b", "q", "\x03"]) lightbox.handleInput(key);
      expect(closes).toBe(3);
      lightbox.handleMouse(mouse({ y: 23 }));
      expect(closes).toBe(4);
    });

    test("image clicks are enabled only in fullscreen and restore handlers on cleanup", () => {
      const { screen } = fixture(Renderer);
      const { tool, row } = toolFixture(screen);
      const original = agent.ToolExecutionComponent.prototype.handleMouse;
      const opened = [];
      const remove = installImageClicks(screen, (image) => opened.push(image));
      cleanups.push(remove);
      tool.handleMouse(mouse({ type: "press", y: row }));
      tool.handleMouse(mouse({ y: row }));
      expect(opened).toHaveLength(Renderer === tui.TuiAltScreen ? 1 : 0);
      tool.handleMouse(mouse({ y: row, ctrl: true }));
      expect(opened).toHaveLength(Renderer === tui.TuiAltScreen ? 1 : 0);
      remove();
      expect(agent.ToolExecutionComponent.prototype.handleMouse).toBe(original);
    });
  });
}

for (const shell of ["default", "self"]) {
  test(`hit testing respects image bounds in ${shell} tool shells`, () => {
    const { screen } = fixture();
    const { tool, row } = toolFixture(screen, shell);
    expect(row).toBeGreaterThan(0);
    expect(toolImageAt(tool, mouse({ y: row }))).toEqual({ ...source, label: "Image preview" });
    expect(toolImageAt(tool, mouse({ y: row - 1 }))).toBeUndefined();
    expect(toolImageAt(tool, mouse({ y: row, x: 79 }))).toBeUndefined();
    const opened = [];
    cleanups.push(installImageClicks(screen, (image) => opened.push(image)));
    tool.handleMouse(mouse({ type: "press", y: row }));
    tool.handleMouse(mouse({ y: row }));
    expect(opened).toHaveLength(1);
  });
}

test("unrelated overlays prevent background images from opening another viewer", () => {
  const { screen } = fixture();
  const { tool, row } = toolFixture(screen);
  const opened = [];
  cleanups.push(installImageClicks(screen, (image) => opened.push(image)));
  screen.showOverlay({ render: () => ["Question"] });
  tool.handleMouse(mouse({ y: row }));
  expect(opened).toEqual([]);
});

test("local file loading handles spaces and rejects corrupt files", async () => {
  const directory = await mkdtemp(join(tmpdir(), "pi-lightbox-"));
  try {
    await writeFile(join(directory, "a screenshot.png"), Buffer.from(PNG, "base64"));
    expect(await readLocalImage('"a screenshot.png"', directory)).toEqual({ ...source, label: "a screenshot.png" });
    await writeFile(join(directory, "broken.png"), "not a PNG");
    await expect(readLocalImage("broken.png", directory)).rejects.toThrow("supported image");
    await expect(readLocalImage("script.ts", directory)).rejects.toThrow("Choose a PNG");
    await expect(readLocalImage("missing.png", directory)).rejects.toThrow();
  } finally { await rm(directory, { recursive: true }); }
});

for (const useHostProxy of [false, true]) {
test(`closing restores the transcript with ${useHostProxy ? "Pi's actual TUI proxy" : "a direct renderer"}`, async () => {
  const { screen } = fixture();
  const extensionTui = useHostProxy ? createInteractiveTuiReference(() => screen) : screen;
  const background = ["PI TRANSCRIPT", "Existing conversation", "Editor ready"];
  const { tool } = toolFixture(screen);
  screen.addChild(tool);
  const inlineFrame = tool.render(80);
  screen.prepareKittyScreen(inlineFrame);
  expect(screen.prepareKittyScreen(inlineFrame).lines.some((line) => line.includes("a=p"))).toBe(true);
  const commands = new Map();
  const events = new Map();
  const notices = [];
  let component;
  let complete;
  const originalComposite = screen.compositeOverlays;
  const ctx = {
    mode: "tui", cwd: "/tmp", sessionManager: { getBranch: () => [{ type: "message", message: { role: "user", content: [{ type: "image", ...source }] } }] },
    ui: {
      notify: (...notice) => notices.push(notice),
      custom(factory, options) {
        if (!options?.overlay) { factory(extensionTui, theme, {}, () => {}); return Promise.resolve(); }
        return new Promise((resolve) => {
          complete = () => { component.dispose(); resolve(); };
          component = factory(extensionTui, theme, {}, complete);
        });
      },
    },
  };
  register({ registerCommand: (name, command) => commands.set(name, command), registerShortcut() {}, on: (name, handler) => events.set(name, handler) });
  cleanups.push(() => events.get("session_shutdown")());
  await events.get("session_start")({}, ctx);
  const pending = commands.get("image").handler("", ctx);
  expect(component.render(80)).toHaveLength(24);
  expect(screen.compositeOverlays).not.toBe(originalComposite);
  component.handleInput("\x1b");
  await pending;
  expect(screen.compositeOverlays(background, 80, 24)).toEqual(background);
  if (!useHostProxy) expect(screen.compositeOverlays).toBe(originalComposite);
  const restoredFrame = screen.prepareKittyScreen(tool.render(80));
  expect(restoredFrame.lines.some((line) => line.includes("a=T"))).toBe(true);
  expect(notices).toEqual([]);
});
}
