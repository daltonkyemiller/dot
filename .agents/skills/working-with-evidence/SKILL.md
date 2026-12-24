---
name: working-with-evidence
description: "Plans, implements, reviews, and proves engineering work with proportionate MVP, Standard, or Rigorous workflows. Use for nontrivial implementation, deferred review, consequential planning, or requests for evidence that a goal was achieved."
---

# Evidence-led engineering

Use native agent and execution tools, not a second agent runtime. Read `references/workflow.md` for intent, review budgets, and stopping rules, and `references/evidence.md` for verification. For UI work, also read `references/design.md`. These are packaged views of the canonical dotfiles policies, not independent policy copies.

If already a delegated worker or reviewer, follow the assigned scope; do not launch reviewers. Explicit user scope, no-delegation instructions, safety rules, and billing preferences take precedence.

Delegated implementation still requires clarification of consequential product ambiguity. Inspect existing contracts; if user-visible behavior or data handling remains undecided, return a concise question, alternatives, and a recommendation to the assigning parent, then pause the affected work before editing it. Do not silently pick a product contract just because it is reversible. Honor decisions already supplied and choose routine internal details yourself. This is intake, not another review; see `references/workflow.md`.

## One task, one observable outcome

1. Read the owning code and project guidance. Verify the reported problem; do not treat a proposed cause as established fact.
2. State the intended outcome, non-goals, and observable acceptance criteria, briefly for small work. Choose a workflow from the user's intent under the shared policy. Ask only consequential questions that investigation cannot answer. A precise request needs no ritual interview.
3. Identify the actual execution target and available tools before promising proof. Local Mac/Xcode, iOS simulator/device, Fleet Linux, and Amp orbs are separate targets. Never silently substitute one for another.
4. Implement the smallest verifiable end-to-end slice. Use `code-style`; use `testing-practices` when writing tests. Exercise public seams, derive expected results independently, and avoid speculative scaffolding. The parent normally implements and owns validation; delegate only genuinely separate work.
5. Execute the acceptance checks against the actual candidate using the project's existing verification skill or harness. The evidence policy routes requested recipe creation/maintenance to `building-verification-skills` and measured performance/evaluation claims to `references/benchmarking.md`; neither is mandatory for ordinary validation. Reproduce the original failure for a bug fix; for appearance changes inspect rendered captures of affected states on the appropriate platform. Record the evidence and its limits before asking a reviewer for an opinion.
6. When the selected workflow calls for independent review, use the native adapter below and the bounded review brief. Fix demonstrated blockers coherently, then revalidate affected checks. Spend the optional recheck only as the policy permits.
7. Reconcile the task record against all agreed acceptance checks and the authorized delivery endpoint. If work remains with a safe authorized next action, continue rather than handing off a phase recap. Follow the workflow reference's Complete/Continue/Waiting/Blocked rules; preserve review usage across iterations. Hand back the shortest complete result only at completion or a genuine waiting/blocked boundary, with fresh evidence, review coverage, limitations, and actual delivery state. Local edits, commits, pushes, publication, and deployment are different states. Never invent permission for external actions.

## Native agent adapters

- **Amp:** load `harness:using-amp-harness` for model routing, exact local/orb handoff, and native thread review. Native Task subagents do not select another model by role name.
- **Pi:** read `references/pi.md`. Use installed `pi-subagents` and the existing configured model routes, not Pistack wrappers or packaged review-loop defaults.
- **Unavailable adapter:** report the missing capability; do not simulate independent review with the implementing context or silently switch environments/providers.

Ordinary language is sufficient: “MVP first; review later,” “be rigorous,” “grill me before coding,” and “review the deferred work now.” Optional Pi `/workflow` and Amp Harness palette commands send the same user intent. They do not change the billing model, grant permissions, classify quoted keywords, or enable automatic continuation. “Keep going until done” separately requests a bounded completion loop where the native adapter supports one; never imply unsupported harnesses have an automatic wake mechanism.

## Bounded review brief

Provide every reviewer with:

- User goal, acceptance criteria, non-goals, selected workflow, and assigned review lane.
- Exact baseline and scoped candidate, including staged, unstaged, deleted, and relevant untracked files; a content fingerprint; an isolated working copy; and any required setup. An automatic worktree is not a dirty-state transfer.
- Evidence locations, executed commands/results, known gaps, and relevant contracts/callers. Do not expose credentials, unrelated private state, or services without authorization.
- For risky shared contracts, serialization, lifecycle, concurrency, or migrations, name the key facts the change's safety depends on, their downstream consumers, and the executed probes or missing evidence. The already-budgeted reviewer challenges those premises beyond symbol search; this supplements risk coverage, not another review lane. Preserve unverified concerns when a safe runtime probe is unavailable.
- The task-wide launches already used and remaining budget, copied from the selected policy. State “Do not delegate or spawn reviewers.”
- A concise result with separate spec/behavior and quality/invariant verdicts as appropriate. Classify findings as blocking, nonblocking, or unverified concern; cite concrete impact and exact repro evidence when executed. Do not repeat the entire suite without a named doubt.

Reviewer output is a hypothesis to adjudicate, not proof or a vote. Reproduce retained failures safely. A clean review cannot turn a failing, missing, stale, or wrong-target check into a pass. Preserve review receipts with the final evidence rather than relying on expiring agent output.

## Inspiration, not dependencies

`references/sources.md` pins the pstack, Pocock, and Superpowers ideas behind this adaptation. Consult it when researching or explaining a technique, not as a mandatory download on each task. Their complete playbooks, automatic commits, arena/swarm panels, issue-tracker workflows, and review-until-clean loops are not enabled. New machinery should fill an observed gap, not reproduce those frameworks by default.
