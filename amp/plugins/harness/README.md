# Personal Amp harness

Thin Amp integration for the shared evidence-led workflow, not a pstack installation. Registers `harness:working-with-evidence` and `harness:using-amp-harness`, workflow and stop-loop palette commands, a skill-gated `task_completion` tool, and top-level reminders. End-turn continuation is off unless the user confirms a task-specific loop. No automatic reviewer launches or classifier calls.

## Local installation

Run `./amp/install` from dotfiles. It installs shared guidance links, builds the owned core bundle from `.agents/skills/working-with-evidence`, and links the parent `amp/plugins` directory and canonical `amp/settings.json` into Amp's local configuration directory. Unknown conflicting guidance/plugin/settings entries are refused. The parent link is necessary because this Amp version does not discover symlinked plugin entries, and registered bundled skills must resolve inside the plugin directory.

The settings replace automatic Claude skill imports with explicit user/project Claude skill roots and the tool-owned frontend-design provider root. Document/native-control skills stay available; Figma/Medusa plugin caches are not imported. Provider versions and synced buckets remain tool-owned, not copied or pinned in these paths. Other plugin-cache imports are opt-in through these settings.

The ignored `skills/working-with-evidence` directory is generated output, not an editing location. Its marker records source hashes. Rebuilding refuses modified/unowned output instead of destroying edits. Update shared sources and rerun the installer after changes. The native adapter and plugin entrypoint here are directly linked source.

Start a new Amp session for global guidance. `plugins: reload` refreshes plugin code/resources in an existing session, not its initial global instructions. Check `amp plugins list` and `amp skill info harness:working-with-evidence`.

## Use

Talk normally: “MVP first, review later,” “be rigorous,” “grill me before coding,” or “review the deferred work now.” The four Harness palette commands append equivalent user intent. Selection is task-scoped conversation state, not a global mode flag or a model/billing switch.

For substantial builds, agents investigate facts and clarify unresolved product decisions before implementation. Explicit deep grilling follows the decision tree until shared understanding, without a fixed two-round cutoff. Precise fixes and MVP requests stay proportionate.

Say “keep going until done” to request automatic continuation. The agent loads the Amp adapter and calls `task_completion.start`; a confirmation shows the agreed scope/acceptance checks, target, delivery endpoint, review usage and a five-follow-up cap with normal model charges. No keywords automatically activate it. Task checkpoints classify continue/complete/waiting/blocked. A phase recap without a terminal checkpoint triggers a bounded follow-up to reconcile outstanding work. Model-reported evidence is not independently verified by this hook.

Cancel with Amp's Stop or disarm future follow-ups using **Harness → Stop completion loop**. Complete/waiting/blocked, errors, new user requests, Ship/Push, or exhaustion also disarm. The command does not cancel a running tool. New user messages, including answers to clarification, require fresh confirmation to resume; review usage for the same task must be reconstructed, not reset. Activation is memory-only and lost safely on reload/restart. The transcript retains the plan and checkpoints. Other harnesses receive the shared completion policy, not an unsupported automatic wake mechanism.

The shared workflow owns review budgets and stopping rules. Its evidence and design policies apply to both agents and every target. The Amp adapter owns native thread routing, isolated dirty-state handoff, and billing boundaries only. Known child and Ship/Push turns skip reminder injection; this is not a security/recursion guard.

Role preferences are generated from `pi/settings.json` plus Amp-only `model-overrides.json` into the bundled core's `references/model-routes.md` and runtime `references/role-catalog.ts`; briefs live once in `role-briefs.json`. Overrides replace a role's model/thinking for Amp without writing Pi settings. Rebuild with `python3 .agents/build-release.py --local-plugin` after changing these sources. The local and publishable bundles use the same generated catalog.

The skill-gated `role_agent` tool offers read-only catalog/preparation and background custom launches. Evidence Auditor and Oracle use GPT-6.1 Sol/high custom agents for review and ordinary planning, with inherited premium features cleared. Other roles return native Claude Code presets preserving subscription routing; they never become raw Anthropic plugin agents. Worker uses Opus 5.5/high through that Claude Code route for non-design implementation, because plugin agents cannot select it. Designer retains the shared `designing-interfaces` playbook and Opus 5.5/high for all design work, including implementation. The `claude-code` Opus role is now read-only technical planning. Fable/Astra are explicit-request-only deep planning, never automatic escalation or review. Standard uses one reviewer, Sol for Opus implementation; Rigorous uses distinct Opus and Sol lanes. No additional reviews are enabled.

Each assignment includes scope, candidate/evidence, actual target/workspace, acceptance/delivery endpoint, workflow and reported review usage. Custom launches use only the plugin's current workspace; the API cannot select another working directory. Independent custom review requires the user to open a top-level thread with a plugin executor attached to the isolated snapshot; agent-created children cannot recursively launch roles. When necessary, select an isolated snapshot through native `create_thread` with `agent_mode: "openai/gpt-6.1-sol"`, `effort: "high"`, and `features: []`; requested effort does not attest runtime parity. Claude presets are not launches and do not consume review budget. Required unavailable routes are reported, not silently substituted. Registration does not prove account access, subscription billing, or future model obedience. Custom Auditor and Oracle children get no direct edit tools. Custom children omit delegation/plugin tools, but shell/MCP access and native Claude child restrictions remain prompt-directed, not a security sandbox. No paid live-agent evaluation is run by the test suite.

Amp's account-level **New Threads Start On** setting selects the model for new threads; role routing does not switch existing thread models. A planning parent hands non-design code to Worker and design work to Designer. Pi's executable defaults remain unchanged; Amp overrides apply only in Amp. Worker and Designer use the linked Claude subscription through Claude Code mode, never a per-token Anthropic route. Provider priority, mode-dial pins, premium speeds, and subscriptions are not changed by this plugin.

## Personal Amp publication

`python3 .agents/build-release.py --dry-run` validates the catalog and prints a deterministic manifest without writing or pushing. `--output NEW_DIRECTORY` creates a reviewable release containing:

- `plugins/harness/`: self-contained plugin plus dereferenced workflow/evidence/design resources and generated role routes;
- `skills/`: portable authored and vendored skills from `.agents/skills`, including Designer and retained upstream origin records;
- `AGENTS.md`: generated account entrypoint within Amp's 8,000-character limit, loading full policies from the bundled skill rather than duplicating them;
- `manifest.json`: hashes, modes, provenance, explicit exclusions, and `published: false`.

Host-only, tool-owned, selective landing-page, and unsupported binary skill packages are not silently published. Missing required design/core skills fail the build. Existing output is never overwritten. Filename checks and a selected source manifest are not a general secret scanner: inspect the diff and private data before publishing.

Publication is a separate approved action. Discover destinations with `amp plugins repositories` and `amp skills repositories`, prepare the respective canonical User repository clones, copy only their release subtrees, inspect diffs, then commit and push only with permission. Do not reset dirty publication clones or delete unknown remote entries. Update account Global AGENTS through Amp settings separately; plugin/skill pushes do not update that setting. Local plugin/skill names can mask the published versions, so test actual hosted resolution in an isolated executor after publication.

Start with manual publication. A GitHub Action can later validate/build this same manifest and propose a release; automatic account writes need a deliberately approved credential and publication policy. No Action, push, global setting change, or orb provisioning is enabled here.

## Checks and limits

Run `python3 .agents/build-release.py --local-plugin`, then `bun test ./amp/plugins/harness/tests`; broader installer, release, evidence, and Pi checks live under `.agents/tests` and `pi/tests`.

These are prompt-directed workflows, not a coded merge gate or proof of future model obedience. Executed receipts establish only their actual scenarios and candidate/target identity. Native Apple, Fleet Linux, and orb verification remain separate, capability-checked paths.

Plugin tests exercise lifecycle callbacks deterministically; successful loading and read-only tool calls establish registration, not a real multi-turn run. Host follow-up event delivery/message fidelity, user-message ordering, and arbitration with other continuation plugins require a separately approved live-agent evaluation with an explicit session/cost budget. Until then, report automatic continuation end-to-end as unverified. The reserved `Harness completion follow-up: ` prefix identifies plugin-generated control messages; unmatched/stale messages with it are cancelled before inference, including after a reload.
