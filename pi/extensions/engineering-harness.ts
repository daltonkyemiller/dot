import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const POLICY_DIRECTORY = "~/.agents/instructions";
const WORKFLOW_POLICY = `${POLICY_DIRECTORY}/review-workflow.md`;
const EVIDENCE_SKILL = "~/.agents/skills/working-with-evidence/SKILL.md";
const REMINDER = `Follow ${WORKFLOW_POLICY}, ${POLICY_DIRECTORY}/evidence.md, and ${POLICY_DIRECTORY}/design.md; load ${EVIDENCE_SKILL} when relevant. Interpret workflow intent from the conversation and retain the task's choice and remaining review budget in session summaries. Delegated assignments keep their assigned scope.`;

function workflowIntent(choice: string): string | undefined {
  switch (choice) {
    case "mvp":
      return "For the current task, use the MVP engineering workflow.";
    case "standard":
      return "For the current task, use the Standard engineering workflow.";
    case "rigorous":
      return "For the current task, use the Rigorous engineering workflow.";
    case "review":
      return "Review the current task's deferred artifact now, using its actual changes, accepted scope, and review history. This is a bounded review request, not permission for an unbounded review loop.";
    default:
      return undefined;
  }
}

export default function engineeringHarness(pi: ExtensionAPI) {
  if (process.env.PI_SUBAGENT_CHILD === "1") return;

  pi.on("before_agent_start", (event) => {
    if (event.messageType !== "user") return;
    return {
      message: {
        customType: "engineering-harness",
        content: REMINDER,
        display: false,
      },
    };
  });

  pi.registerCommand("workflow", {
    description: "Set this task's workflow: mvp, standard, rigorous, or review",
    handler: async (args, ctx) => {
      const intent = workflowIntent(args.trim().toLowerCase());
      if (!intent) {
        ctx.ui.notify("Usage: /workflow mvp|standard|rigorous|review", "warning");
        return;
      }
      pi.sendUserMessage(`${intent} Read ${WORKFLOW_POLICY} for the shared policy. Preserve this task-scoped choice and review history in session summaries; do not reset the budget.`, {
        deliverAs: "followUp",
      });
    },
  });
}
