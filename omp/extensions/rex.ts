import { basename } from "node:path";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

const HOOK_TIMEOUT_MS = 5000;
const TITLE_REFRESH_MS = 1000;

export default function rexContext(pi: ExtensionAPI) {
  let context: string | undefined;
  let titleTimer: NodeJS.Timeout | undefined;

  pi.on("session_start", async (_event, ctx) => {
    context = undefined;
    clearInterval(titleTimer);
    titleTimer = undefined;
    if (ctx.mode !== "tui" || !process.env.REX_SESSION || !process.env.REX_BLOCK) return;

    const updateTitle = () => {
      ctx.ui.setTitle(pi.getSessionName() || basename(ctx.sessionManager.getCwd()) || "omp");
    };
    updateTitle();
    // omp clears title overrides on rename but exposes no extension rename event.
    titleTimer = setInterval(updateTitle, TITLE_REFRESH_MS);
    titleTimer.unref();

    try {
      const result = await pi.exec("rex", ["__internal", "session-start", "--agent", "omp"], {
        cwd: ctx.cwd,
        timeout: HOOK_TIMEOUT_MS,
      });
      if (result.code !== 0) {
        pi.logger.warn("Rex startup hook failed", { code: result.code, stderr: result.stderr });
        return;
      }
      context = result.stdout.trim() || undefined;
    } catch (error) {
      pi.logger.warn("Could not run Rex startup hook", { error: String(error) });
    }
  });

  pi.on("before_agent_start", (event) => {
    if (!context) return;
    return { systemPrompt: [...event.systemPrompt, context] };
  });

  pi.on("session_shutdown", () => {
    clearInterval(titleTimer);
    titleTimer = undefined;
  });
}
