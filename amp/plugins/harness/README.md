# Personal Amp harness

Thin Amp integration for the shared evidence-led workflow, not a pstack installation. Registers `harness:working-with-evidence` and `harness:using-amp-harness`, four Harness palette commands, and a short top-level reminder. No automatic reviewer launches, classifier calls, or end-turn continuation.

## Local installation

Run `./amp/install` from dotfiles. It installs shared guidance links, builds the owned core bundle from `.agents/skills/working-with-evidence`, and links the parent `amp/plugins` directory and canonical `amp/settings.json` into Amp's local configuration directory. Unknown conflicting guidance/plugin/settings entries are refused. The parent link is necessary because this Amp version does not discover symlinked plugin entries, and registered bundled skills must resolve inside the plugin directory.

The settings replace automatic Claude skill imports with explicit user/project Claude skill roots and the tool-owned frontend-design provider root. Document/native-control skills stay available; Figma/Medusa plugin caches are not imported. Provider versions and synced buckets remain tool-owned, not copied or pinned in these paths. Other plugin-cache imports are opt-in through these settings.

The ignored `skills/working-with-evidence` directory is generated output, not an editing location. Its marker records source hashes. Rebuilding refuses modified/unowned output instead of destroying edits. Update shared sources and rerun the installer after changes. The native adapter and plugin entrypoint here are directly linked source.

Start a new Amp session for global guidance. `plugins: reload` refreshes plugin code/resources in an existing session, not its initial global instructions. Check `amp plugins list` and `amp skill info harness:working-with-evidence`.

## Use

Talk normally: “MVP first, review later,” “be rigorous,” “grill me before coding,” or “review the deferred work now.” The four Harness palette commands append equivalent user intent. Selection is task-scoped conversation state, not a global mode flag or a model/billing switch.

The shared workflow owns review budgets and stopping rules. Its evidence and design policies apply to both agents and every target. The Amp adapter owns native thread routing, isolated dirty-state handoff, and billing boundaries only. Known child and Ship/Push turns skip reminder injection; this is not a security/recursion guard.

Role preferences are generated from `pi/settings.json` into the bundled core's `references/model-routes.md`. Designer uses the shared `designing-interfaces` playbook and always launches as native Claude Code Opus 5.5/high, never an inherited-model Task on another model. Required unavailable routes are reported, not silently substituted.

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
