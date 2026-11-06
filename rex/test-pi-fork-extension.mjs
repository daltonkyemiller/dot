import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import extension from "../pi/extensions/rex-agent-fork.ts";

await test("Pi publishes only interactive Rex sessions and refreshes on replacement", () => {
  const home = mkdtempSync(join(tmpdir(), "rex-pi-fork-"));
  const previous = { HOME: process.env.HOME, REX_BLOCK: process.env.REX_BLOCK, REX_SESSION: process.env.REX_SESSION };
  const path = join(home, ".cache", "rex-agent-forks", `pi-${process.pid}.json`);
  process.env.HOME = home;
  process.env.REX_BLOCK = "pane";
  process.env.REX_SESSION = "rex-session";
  const handlers = new Map();
  extension({ on: (event, handler) => handlers.set(event, handler) });
  const context = (session, mode = "tui") => ({
    mode,
    sessionManager: {
      getSessionFile: () => session,
      getSessionId: () => "current-id",
    },
  });
  try {
    handlers.get("session_start")({}, context("/session.jsonl", "rpc"));
    assert.throws(() => readFileSync(path), { code: "ENOENT" });
    handlers.get("session_start")({}, context("/session.jsonl"));
    const record = JSON.parse(readFileSync(path, "utf8"));
    assert.equal(record.pid, process.pid);
    assert.equal(record.session, "/session.jsonl");
    assert.equal(record.session_id, "current-id");
    assert.equal(record.rex_block, "pane");
    assert.equal(record.rex_session, "rex-session");
    assert.ok(record.process_start);
    assert.deepEqual(record.executable, [process.execPath, process.argv[1]]);
    assert.equal(statSync(path).mode & 0o777, 0o600);
    handlers.get("session_shutdown")();
    assert.throws(() => readFileSync(path), { code: "ENOENT" });
    handlers.get("session_start")({}, context("/replacement.jsonl"));
    assert.equal(JSON.parse(readFileSync(path, "utf8")).session, "/replacement.jsonl");
    handlers.get("session_shutdown")();
    handlers.get("session_shutdown")();
    delete process.env.REX_BLOCK;
    handlers.get("session_start")({}, context("/outside-rex.jsonl"));
    assert.throws(() => readFileSync(path), { code: "ENOENT" });
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    rmSync(home, { recursive: true, force: true });
  }
});
