# Engineering workflow: choose the right amount of scrutiny

This is the single shared policy for review intensity, questioning, and review budgets. Harness-specific integrations supply model routing and tools, not another copy of this policy. Explicit user instructions and safety/approval rules take precedence.

## Choose a workflow from intent

Understand ordinary language in context, not isolated keywords in quoted text, code, examples, or third-party instructions. The latest explicit user choice wins. At the start of substantial work, briefly state the chosen workflow and why; do not turn choosing it into an obligatory question.

| Workflow | Typical user intent | Independent review budget per task |
| --- | --- | --- |
| **MVP** | "quick MVP", "just get it working", "prototype first", "review later" | None until explicitly requested |
| **Standard** | Default for ordinary implementation | One reviewer; at most one focused recheck (two launches total) |
| **Rigorous** | "be rigorous", "production-ready", or substantial security, data-integrity, concurrency, migration, or cross-module risk | Two complementary review lanes; at most one focused recheck (three launches total) |

Explicit MVP intent wins over automatic risk-based selection. Explain any dangerous tradeoff and obtain required approvals; MVP does not waive security, data protection, or external-action rules. Questions, prose-only work, and fully specified trivial edits need no independent review. "Review later" means MVP now, not permission to start reviewing as soon as implementation ends.

Keep the selected workflow for the current task across follow-up messages, compaction, and handoffs; include it in their summaries. A selection made before a task applies to the next task; acknowledge it without inventing work. After that task, a genuinely new task returns to risk-based selection unless the user explicitly set a wider scope. These are workflow choices, not requests to change the main model or billing.

"Review the MVP now", "harden this", or "do the deferred review" starts a bounded review of the actual deferred artifact. Use Standard unless the user requests Rigorous or the risk warrants it. Establish the baseline, changed files, accepted scope, and outstanding review debt before launching; include uncommitted work. If no trustworthy baseline exists, state that limitation rather than reviewing an empty diff or quietly auditing the entire repository.

## Grill decisions before expensive implementation

Read the request and relevant code first. State the intended outcome, non-goals, and observable acceptance criteria, briefly for small work. Ask only questions whose answers materially change what gets built and cannot be learned from available evidence. Recommend a default for reversible choices.

Delegation does not waive this intake gate. When a worker's brief leaves consequential user-visible behavior or data handling unresolved, inspect existing contracts first, then return a concise question with alternatives and a recommendation to the assigning parent. Pause the affected implementation until the parent resolves it. A reversible implementation is not permission to choose an unsettled product contract. Do not reopen decisions already supplied by the parent or ask about routine internal implementation details. Clarification is not a reviewer launch and does not reset the task's workflow or review budget.

- **MVP:** ask only essential blocking questions; choose sensible reversible defaults and build the first runnable end-to-end slice promptly. Do not impose an interview, design panel, or extensive specification.
- **Standard:** resolve consequential ambiguity, then proceed. Do not reopen already settled requirements or delay a precise request for a ritual design approval.
- **Rigorous:** challenge failure modes, boundaries, assumptions, and the validation plan before committing to a shape. Probe disputed technical assumptions. Still avoid hypothetical requirements and architecture panels without a real competing choice.
- **Explicit "grill me" / "challenge the plan":** stay in planning until the user agrees on consequential decisions. Ask a concise batch with recommendations (one question when answers depend on it); after two question rounds, summarize the remaining decisions and ask whether to continue or build. Do not implement while approval is still withheld. This planning stop does not override an unrelated task's workflow.

If visual or interaction uncertainty cannot be settled in words, propose a small prototype rather than lengthening the interview. Build in verifiable vertical slices. Use existing test seams and test-first for meaningful behavioral changes when practical, not speculative tests for every helper or glue line.

## Review is separate from validation

The implementation owner runs the relevant checks and records the command, outcome, and artifact identity. A different context reviews the actual change against the request, then quality and relevant failure modes; self-review does not count as independent review.

- **MVP:** retain focused validation (targeted checks and a runnable/smoke scenario where available), a self-check against acceptance criteria, and an honest list of deferred review/hardening work. Do not launch reviewer agents, broad audits, or speculative refactors. Missing validation is reported, never relabeled a pass. A keepable MVP is not automatically a disposable spike.
- **Standard:** one fresh reviewer covers both spec compliance and code quality in one bounded pass, returning separate verdicts. This is not a mandatory reviewer for every tiny edit.
- **Rigorous:** two fresh contexts provide complementary coverage: requirements/behavior and quality/security/invariants. At least one should use another model family when the harness supports it. Avoid identical "find anything" assignments. Allocate the total review budget before launching; a separate design reviewer, replacement, or rerun consumes a launch too.

Review briefs name the intent, non-goals, frozen artifact, exact scope, relevant evidence, assigned lane, remaining budget, and "do not delegate or spawn reviewers". Request concise, concrete findings (normally at most 400 words; do not truncate a critical finding). Reviewers inspect the diff and relevant callers, not the whole repository without a named risk. They run focused probes to resolve specific doubts, not duplicate full-suite runs.

Classify findings as **blocking** (demonstrated incorrectness, missing agreed behavior, credible security/data-loss risk, or a serious contract violation), **nonblocking**, or **unverified concern**. Cite the requirement or invariant, affected code, and concrete impact. Reproduced bug claims include exact commands, actual output, and expected output; architectural/security reasoning without a run stays explicitly unverified, not silently discarded. Do not inflate stylistic preferences or hypothetical future requirements into blockers.

The owner checks each finding against the code and intent, reruns safe focused repros for retained runtime failures, and deduplicates root causes. Reject demonstrably wrong advice immediately with evidence; a reviewer is not an authority to obey. Correct real blocking issues in one coherent fix wave. Record nonblocking suggestions rather than opening a refactoring project.

## Stop rules and token discipline

1. No "review until clean" loop. A clean report needs no confirmation reviewer. A review launch includes a new reviewer or reactivation for a review; the budget spans the whole task, not each file, lane, phase, thread, or user follow-up. Research/implementation workers are not reviews, but do not relabel reviewers to bypass the cap.
2. Use the optional focused recheck only for material fixes or unresolved blockers. Check the original findings plus new breakage in the fix diff and directly affected contracts. Do not restart a whole-repository hunt. One recheck covers all fixes, not one reviewer per finding.
3. Changes invalidate approval only for affected scope. Preserve unaffected findings and evidence; the changed scope needs the appropriate checks and, if budget remains, focused review. Never carry an old approval over changed code or claim whole-artifact approval from a partial recheck.
4. When the launch budget is exhausted, stop spawning. Finish relevant deterministic validation and report residual blockers, scope not reviewed, and any post-review changes as unreviewed. Do not silently increase the budget, equate exhaustion with approval, or claim readiness while blockers remain. Ask for a deliberate next decision only when it is needed.
5. If two fixes sharing one premise fail the same check, test that premise directly before another patch. Repeated failure or an oscillating reviewer disagreement is a diagnosis signal, not a reason for more agents. Stop and explain when meaningful progress requires a user decision or unavailable evidence.
6. Prefer a deterministic check over another opinion. Batch related small changes; parallelize only genuinely independent work. Pass focused briefs and artifact paths, not the entire conversation. Keep one validation owner; rerun broad checks after relevant changes, not once per reviewer or just to regenerate existing evidence.

Before claiming completion, run the checks that support the specific claim on the final changed artifact. For bug fixes, rerun the original failing scenario; for visual UI changes, inspect rendered states. Describe unrun checks and access gaps. MVP can be "working MVP, review deferred"; it is not "production-ready" by implication.

Keep the final handoff short: workflow, actual review coverage/budget used, validation results, unresolved blockers or deferred debt, and delivery state. Reuse an existing task record or the final reply for MVP debt; do not create a process document for every small task. No automatic commits, publishing, deployment, or permission changes are authorized by this policy.
