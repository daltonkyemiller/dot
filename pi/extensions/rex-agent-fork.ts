import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  const directory = join(homedir(), ".cache", "rex-agent-forks");
  const path = join(directory, `pi-${process.pid}.json`);

  pi.on("session_start", (_event, ctx) => {
    if (ctx.mode !== "tui" || !process.env.REX_BLOCK || !process.env.REX_SESSION) return;
    const session = ctx.sessionManager.getSessionFile();
    if (!session) return;
    const start = execFileSync("/bin/ps", ["-p", String(process.pid), "-o", "lstart="], {
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "C", TZ: "UTC" },
      timeout: 5_000,
    }).trim();
    const record = {
      pid: process.pid,
      process_start: start,
      session,
      session_id: ctx.sessionManager.getSessionId(),
      rex_block: process.env.REX_BLOCK,
      rex_session: process.env.REX_SESSION,
      executable: [process.execPath, process.argv[1]],
      arguments: process.argv.slice(2),
    };
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const temporary = `${path}.tmp`;
    writeFileSync(temporary, JSON.stringify(record), { mode: 0o600 });
    renameSync(temporary, path);
  });

  pi.on("session_shutdown", () => {
    rmSync(path, { force: true });
  });
}
