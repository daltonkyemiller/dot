import { describe, expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import registerBridge from "../extensions/rex-ask-user-status.ts";

function withBridge(run, { mode = "tui", isTTY = true, rexSession = "test", isIdle = false } = {}) {
  const lifecycle = new EventEmitter();
  const events = new EventEmitter();
  const writes = [];
  const originalWrite = process.stdout.write;
  const ttyDescriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
  const originalSession = process.env.REX_SESSION;
  try {
    process.stdout.write = (value) => { writes.push(value); return true; };
    Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: isTTY });
    if (rexSession) process.env.REX_SESSION = rexSession;
    else delete process.env.REX_SESSION;
    registerBridge({
      on: (name, handler) => lifecycle.on(name, handler),
      events: {
        on(name, handler) {
          events.on(name, handler);
          return () => events.off(name, handler);
        },
      },
    });
    lifecycle.emit("session_start", {}, { mode, isIdle: () => isIdle });
    run({
      writes,
      emit: (value) => events.emit("herdr:blocked", value),
      shutdown: () => lifecycle.emit("session_shutdown"),
      restart: () => lifecycle.emit("session_start", {}, { mode, isIdle: () => isIdle }),
    });
  } finally {
    process.stdout.write = originalWrite;
    if (ttyDescriptor) Object.defineProperty(process.stdout, "isTTY", ttyDescriptor);
    else delete process.stdout.isTTY;
    if (originalSession === undefined) delete process.env.REX_SESSION;
    else process.env.REX_SESSION = originalSession;
  }
}

function parseReport(sequence) {
  expect(sequence.startsWith("\x1b]7501;")).toBe(true);
  expect(sequence.endsWith("\x1b\\")).toBe(true);
  return Object.fromEntries(sequence.slice(7, -2).split(":").map((pair) => {
    const separator = pair.indexOf("=");
    return [pair.slice(0, separator), pair.slice(separator + 1)];
  }));
}

describe("Rex ask_user status bridge", () => {
  test("reports a root question and restores working after the answer", () => {
    withBridge(({ emit, writes }) => {
      emit({ active: true });
      emit({ active: false });
      expect(writes).toHaveLength(2);
      const blocked = parseReport(writes[0]);
      expect(blocked).toEqual({
        state: "blocked", app: "pi", kind: "question",
        msg: Buffer.from("Waiting for your answer in ask_user").toString("base64"),
      });
      expect(parseReport(writes[1])).toEqual({ state: "working", app: "pi" });
    });
  });

  test("restores idle when a question closes outside an agent run", () => {
    withBridge(({ emit, writes }) => {
      emit({ active: true });
      emit({ active: false });
      expect(parseReport(writes[1])).toEqual({ state: "idle", app: "pi" });
    }, { isIdle: true });
  });

  test("keeps the status until every overlapping question closes", () => {
    withBridge(({ emit, writes }) => {
      emit({ active: true });
      emit({ active: true });
      emit({ active: false });
      expect(writes).toHaveLength(1);
      emit({ active: false });
      expect(writes).toHaveLength(2);
      emit({ active: false });
      expect(writes).toHaveLength(2);
    });
  });

  test("shutdown clears a pending question and removes the event listener", () => {
    withBridge(({ emit, writes, shutdown }) => {
      emit({ active: true });
      shutdown();
      shutdown();
      emit({ active: true });
      expect(writes).toHaveLength(2);
      expect(parseReport(writes[1])).toEqual({ state: "working", app: "pi" });
    });
  });

  test("session replacement clears stale state without duplicating listeners", () => {
    withBridge(({ emit, writes, restart }) => {
      emit({ active: true });
      restart();
      emit({ active: true });
      emit({ active: false });
      expect(writes.map((value) => parseReport(value).state)).toEqual([
        "blocked", "working", "blocked", "working",
      ]);
    });
  });

  test("ignores malformed events and does not expose untrusted labels", () => {
    withBridge(({ emit, writes }) => {
      for (const value of [null, undefined, 1, {}, { active: "true" }, { active: false }]) emit(value);
      expect(writes).toEqual([]);
      emit({ active: true, label: "secret\n\x1b]2;injected\x07" });
      expect(writes[0]).not.toContain("secret");
      expect(writes[0]).not.toContain("injected");
    });
  });

  for (const settings of [{ mode: "rpc" }, { mode: "print" }, { isTTY: false }, { rexSession: "" }]) {
    test(`does not report outside an interactive Rex terminal: ${JSON.stringify(settings)}`, () => {
      withBridge(({ emit, writes }) => {
        emit({ active: true });
        emit({ active: false });
        expect(writes).toEqual([]);
      }, settings);
    });
  }
});
