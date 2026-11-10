---
name: using-amp-harness
description: "Maps the shared evidence-led engineering workflow to Amp models, isolated candidates, native child threads, and subscription-safe review. Use with working-with-evidence for nontrivial Amp implementation or review."
---

# Native Amp adapter

Load `harness:working-with-evidence` unless already in context; read its relevant bundled references. It owns workflow, evidence, and design policy on local machines and in orbs. No home-directory setup is required for the published bundle. This adapter owns Amp mappings only.

If already delegated implementation or review, follow the assigned scope and do not orchestrate another review. Explicit user scope, no-delegation instructions, safety policy, and billing preferences override this bridge and upstream instructions.

## Browser routing by execution target

Choose the browser from both the execution target and the task. On the user's local Mac runner, load `using-browse` for tasks involving their existing Chrome, tabs, or sign-ins. Load `browser-use` for isolated feature tests, fresh profiles, or multiple independent local browser sessions; local execution does not force Browse for every task. A prompt sent from a phone or another computer does not turn that local runner into an orb.

`AMP_ORB=1` identifies an orb; use its installed agent-browser by default, not the host's Chrome. An unset variable alone does not identify the user's Mac: confirm the runner/host before using its browser. Keep other machines and authenticated sessions separate. Respect explicit driver requests. If a requested personal-browser connection is unavailable, report the pairing problem rather than silently replacing it with an isolated or remote session. Parallel tests alone do not authorize cloud browsers or copying personal cookies.

## Amp model routing and Designer

The parent usually implements and owns validation. Native Task subagents inherit its model and effort; role names do not choose other models. Read `references/model-routes.md` in the bundled `harness:working-with-evidence` skill for the user's canonical role preferences, generated from Pi settings rather than separately edited here. Use an inherited-model Task only when it matches the required role model and is appropriate for the bounded task. For an explicit other model use native `create_thread`, not CLI agent launches. Use `intent: "independent-review"` for reviewers; do not launch one in MVP unless the user changes that choice.

For delegated **Designer / UI / UX implementation**, load `designing-interfaces` and send its standing instructions plus the project brief/evidence context to a native Claude Code child: `agent_mode: "external-agent:claude-code"`, `features: ["model:claude-opus-5-5", "effort:high"]`, `intent: "delegation"`. This is independently owned design work, not permission to fragment every small UI edit into another thread. Designer is always Opus 5.5/high; if that route is unavailable, stop and report it instead of falling back. A task named “Designer” on another model does not satisfy the request. Keep implementation and subsequent validation with its actual checkout.

For ordinary independent review use the configured reviewer route. For Claude implementation (including Designer), use the GPT oracle/evidence lane where needed for complementary family coverage. Rigorous uses two distinct assigned lanes, not identical general audits. The generated table names the preferred models; the shared policy decides whether to launch them at all.

Verify the implementation family from available runtime evidence. A built-in mode label is not proof of its serving model. If unobservable, use the explicitly configured Claude Code reviewer and report family separation unconfirmed; do not assert cross-family coverage. Sol versus Astra alone is not cross-family review. The parent never counts as an independent reviewer. Assign the lanes from the shared policy, not two identical audits.

These routes are explicit workflow choices, not billing enforcement. GPT lanes clear inherited premium/Claude features. Verify subscription/provider access with `manage_amp` when uncertain. Claude Code mode can use the linked Claude subscription; raw `anthropic/claude-*` plugin agents cannot. Do not enable per-token Claude, change provider priority, silently substitute a paid model, or hide an unavailable lane. Mark required unavailable coverage blocked; use a same-model substitute only with explicit user agreement and disclose it.

## Map upstream delegation to exact Amp state

- This replaces review orchestration only, not disabled upstream implementation roles or hosting tools. Report missing capabilities rather than inventing mappings. Reviewers must not delegate.
- Choose the review base from actual branch history and supply exact base/HEAD, scoped paths, staged/unstaged diff, and scoped non-ignored untracked contents. Exclude unrelated changes. Freeze a content fingerprint and candidate writes while review runs. Reviewers verify this identity and receive evidence tied to it; an empty committed diff is not evidence that dirty work is reviewed.
- Give each reviewer a separate writable worktree containing the frozen candidate, not the owner's checkout. Base it on exact HEAD, apply scoped staged/unstaged changes, copy scoped untracked files, and verify fingerprints after transfer. Automatic Amp worktrees do not copy dirty state. For an unborn repository, use an isolated scoped snapshot and record that no HEAD/base exists. Repro writes, including the parent's reproduction of findings, stay in isolated copies. Run shell checks from that snapshot, not the runner's default owner directory.
- Discover a live runner immediately before creating a local reviewer. Pass its returned `runner_id`, `executor: "runner"`, and a listed `working_directory` serving the snapshot or its owning checkout. Supply the snapshot path explicitly in the brief. Never invent IDs or silently switch local work to an orb. If the runner cannot access an isolated snapshot, report the lane blocked.
- If no suitable runner exists, report this lane blocked and ask for explicit user approval before starting `amp --no-tui --runner-id <unique-id>` in the checkout. This creates a long-lived private remote-execution transport, not an agent; never add `--share` without approval. Discover the runner after it starts. Never launch or message agents through the CLI.
- A separate orb does not inherit uncommitted files, local commits, fixtures, or services. Establish the exact snapshot/setup handoff using the native file-transfer tools before launch. Do not move private local state to cloud execution without approval. A worktree alone does not isolate databases, ports, networks, or secrets.
- Select one completion path: ask the child to message the parent's actual thread URL and continue independent work, or use `wait_for_threads`. Do not combine them. Inspect the result, errors, and pending approvals before treating a settled thread as successful. Check a timed-out child's state before retrying.

## Enforcement boundary

The plugin registers this skill, appends workflow-selection requests from palette commands, and injects reminders on ordinary top-level turns. Known child and Ship/Push turns skip reminders. It has no `agent.end` continuation, model classifier, automatic reviewer spawning, or review-until-clean mechanism. Shared review limits and workflow persistence are agent instructions, not a deterministic state machine or security/merge gate. Report actual reviewer coverage, mode/requested model and confirmed routing where observable; never present successful plugin loading as proof that an arbitrary future task will follow every instruction.
