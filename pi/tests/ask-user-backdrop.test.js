import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const installRoot = join(homedir(), ".pi/agent/install");
const version = readFileSync(join(installRoot, "current-version"), "utf8").trim();
const tuiEntry = join(installRoot, "releases", version, "node_modules/@earendil-works/pi-tui/dist/index.js");
const installedTui = await import(tuiEntry);
// Resolve the host-supplied package to its real exports, without installing another SDK copy.
mock.module("@earendil-works/pi-tui", () => installedTui);
const { TuiMainScreen, TuiAltScreen, rgbColor, backgroundAnsi, styleText, stripTerminalSequences, visibleWidth } = installedTui;
const { installAskBackdrop } = await import("../extensions/ask-user-backdrop.ts");

function createTheme(background = 28) {
  return {
    colors: { text: rgbColor(231, 231, 231), toolPendingBg: rgbColor(background, background, background) },
    getBgAnsi: () => backgroundAnsi(rgbColor(background, background, background), "truecolor"),
    style: (text, options) => styleText(text, options, "truecolor"),
  };
}

function fixture(Renderer) {
  const terminal = { columns: 60, rows: 20, hideCursor() {}, write() {} };
  const tui = new Renderer(terminal);
  tui.requestRender = () => {};
  const background = Array.from({ length: 20 }, (_, index) => `\x1b[1;31mBackground ${index}\x1b[0m`);
  let pending = false;
  let theme = createTheme();
  const originalShowOverlay = tui.showOverlay;
  const originalComposite = tui.compositeOverlays;
  const remove = installAskBackdrop(tui, () => theme, () => pending);
  const component = { render: () => ["\x1b[97mQuestion\x1b[0m", "Answer"] };
  const originalRender = component.render;
  return {
    tui, background, component, originalRender, originalShowOverlay, originalComposite, remove,
    setPending: (value) => { pending = value; },
    setTheme: (value) => { theme = value; },
    render: (width = 60, height = 20) => tui.compositeOverlays(background, width, height),
    show: (options = {}) => tui.showOverlay(component, { width: 24, row: 5, col: 10, ...options }),
  };
}

for (const Renderer of [TuiMainScreen, TuiAltScreen]) {
  describe(Renderer.name, () => {
    test("dims background without changing its text, and keeps question colors intact", () => {
      const view = fixture(Renderer);
      expect(view.render()).toEqual(view.background);
      view.setPending(true);
      const handle = view.show();
      const frame = view.render();
      expect(frame[0]).not.toContain("\x1b[1;31m");
      expect(frame[0]).toContain("\x1b[38;2;85;85;85m");
      expect(stripTerminalSequences(frame[0])).toBe("Background 0");
      expect(frame[5]).toContain("\x1b[97mQuestion");
      const questionLine = view.component.render(24)[0];
      expect(visibleWidth(questionLine)).toBe(24);
      expect(questionLine).toContain("\x1b[48;2;28;28;28m");
      handle.hide();
      view.remove();
    });

    test("Alt+O style hiding restores the background, and reopening dims it again", () => {
      const view = fixture(Renderer);
      view.setPending(true);
      const handle = view.show();
      expect(view.render()[0]).not.toBe(view.background[0]);
      handle.setHidden(true);
      expect(view.render()).toEqual(view.background);
      handle.setHidden(false);
      expect(view.render()[0]).not.toBe(view.background[0]);
      handle.hide();
      expect(view.render()).toEqual(view.background);
      expect(view.component.render).toBe(view.originalRender);
      view.remove();
    });

    test("unrelated overlays are neither restyled nor dimmed", () => {
      const view = fixture(Renderer);
      const handle = view.show();
      expect(view.render()[0]).toBe(view.background[0]);
      expect(view.component.render).toBe(view.originalRender);
      view.setPending(true);
      expect(view.render()[0]).toBe(view.background[0]);
      handle.hide();
      view.remove();
    });

    test("visibility conditions and terminal resizing do not leave a dimmed screen", () => {
      const view = fixture(Renderer);
      view.setPending(true);
      const handle = view.show({ visible: (width) => width >= 50 });
      expect(view.render(60)[0]).not.toBe(view.background[0]);
      expect(view.render(40)[0]).toBe(view.background[0]);
      expect(view.render(60)[0]).not.toBe(view.background[0]);
      view.setPending(false);
      expect(view.render()[0]).toBe(view.background[0]);
      handle.hide();
      view.remove();
    });

    test("reload restores methods and component rendering even with an open question", () => {
      const view = fixture(Renderer);
      view.setPending(true);
      const handle = view.show();
      view.remove();
      expect(view.tui.showOverlay).toBe(view.originalShowOverlay);
      expect(view.tui.compositeOverlays).toBe(view.originalComposite);
      expect(view.component.render).toBe(view.originalRender);
      expect(view.render()[0]).toBe(view.background[0]);
      handle.hide();
    });

    test("uses the current theme rather than retaining startup colors", () => {
      const view = fixture(Renderer);
      view.setPending(true);
      const handle = view.show();
      const dark = view.render()[0];
      view.setTheme(createTheme(60));
      expect(view.render()[0]).not.toBe(dark);
      expect(view.component.render(24)[0]).toContain("\x1b[48;2;60;60;60m");
      handle.hide();
      view.remove();
    });

    test("leaves terminal image payloads untouched", () => {
      const view = fixture(Renderer);
      view.setPending(true);
      const handle = view.show();
      view.background[0] = "\x1b_Ga=T,f=100;opaque-image-data\x1b\\";
      expect(view.render()[0]).toBe(view.background[0]);
      handle.hide();
      view.remove();
    });
  });
}

test("accepts the zero-arity method wrappers exposed by the actual Pi host", () => {
  const view = fixture(TuiAltScreen);
  view.remove();
  const original = view.tui.compositeOverlays;
  view.tui.compositeOverlays = function (...args) {
    return original.apply(this, args);
  };
  expect(view.tui.compositeOverlays.length).toBe(0);
  const remove = installAskBackdrop(view.tui, createTheme, () => true);
  expect(remove).toBeFunction();
  const handle = view.show();
  expect(view.render()[0]).not.toBe(view.background[0]);
  handle.hide();
  remove();
});

test("refuses an incompatible compositor without installing a partial hook", () => {
  const tui = { showOverlay() {}, requestRender() {} };
  const original = tui.showOverlay;
  expect(installAskBackdrop(tui, createTheme, () => true)).toBeUndefined();
  expect(tui.showOverlay).toBe(original);
});
