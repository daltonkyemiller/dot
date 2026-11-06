import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const QUESTION_MESSAGE = Buffer.from("Waiting for your answer in ask_user").toString("base64");
// Rex displays child records, but our notification test only chimed for a root transition.
const BLOCKED_STATUS = `\x1b]7501;state=blocked:app=pi:kind=question:msg=${QUESTION_MESSAGE}\x1b\\`;

export default function (pi: ExtensionAPI) {
  let pendingQuestions = 0;
  let unsubscribe: (() => void) | undefined;
  let restoreStatus: (() => void) | undefined;

  function cleanup() {
    unsubscribe?.();
    unsubscribe = undefined;
    if (pendingQuestions > 0) {
      pendingQuestions = 0;
      restoreStatus?.();
    }
    restoreStatus = undefined;
  }

  pi.on("session_start", (_event, ctx) => {
    cleanup();
    if (ctx.mode !== "tui" || !process.stdout.isTTY || !process.env.REX_SESSION) return;

    restoreStatus = () => {
      const state = ctx.isIdle() ? "idle" : "working";
      process.stdout.write(`\x1b]7501;state=${state}:app=pi\x1b\\`);
    };

    unsubscribe = pi.events.on("herdr:blocked", (data: unknown) => {
      if (typeof data !== "object" || data === null || !("active" in data)) return;
      if (data.active === true) {
        pendingQuestions += 1;
        if (pendingQuestions === 1) process.stdout.write(BLOCKED_STATUS);
        return;
      }
      if (data.active !== false || pendingQuestions === 0) return;
      pendingQuestions -= 1;
      if (pendingQuestions === 0) restoreStatus?.();
    });
  });

  pi.on("session_shutdown", cleanup);
}
