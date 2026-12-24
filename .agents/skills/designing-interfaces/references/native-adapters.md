# One role, native adapters

`designing-interfaces/SKILL.md` is the shared standing instruction source. The Pi role file, Amp child-thread handoff, and T3 delegated-task brief are thin adapters, not independently maintained Designer playbooks. The parent owns review routing under `working-with-evidence`.

## T3 Code

Discover `orchestrator_capabilities` and use `delegate_task` with `role: "design"`, the advertised Claude provider instance, `target.model: "claude-opus-5-5"`, and `target.options: {effort: "high"}`. Verify the resolved route from the receipt. Apply the shared policy on unavailable or mismatched routes; do not substitute another model or enable a provider.

The task prompt must explicitly tell the child to read this skill, the canonical design policy, `references/source-and-defaults.md`, Impeccable, and applicable project/craft sources before acting. Give accessible paths or supply the required contents on a different target. T3 children receive the supplied task rather than the parent's conversation; selecting `role: "design"` does not load this playbook or skills. Include the scoped brief, candidate/evidence locations, relevant tool limitations, and the instruction not to delegate. The child reports which design sources it used alongside its implementation or audit evidence.

## Pi

The native wrapper is `.agents/agents/designer.md`. Installed `pi-subagents` 0.84.0 documents recursive legacy `.agents/**/*.md` project discovery in `docs/agents.md`; trusted project definitions can be shadowed by the project's native `.pi/agents` definitions. Shared installation/discovery outside this checkout belongs to the parent setup task, not this role. Discover the effective agent and settings before launch.

`pi/settings.json` is the canonical preference source: `subagents.agentOverrides.designer` selects the existing bridge-backed Claude Opus 5.5 route with native `thinking: high` (not OMP's `thinking-level`). The wrapper deliberately omits duplicate `model`/`thinking` frontmatter. The installed bridge registers `claude-opus-5-5`. Consult the generated `working-with-evidence/references/model-routes.md` for harness counterparts rather than maintaining another role registry here. Configuration establishes intent, not authenticated execution. Settings and explicit launch options retain native override precedence, but any effective route that differs from Opus 5.5/high violates this role's contract: parent and child must check the resolved receipt and stop on mismatch or unknown resolution. Do not fall through to the ordinary worker/default model or enable another provider.

Native field semantics verified against that installed version:

- `inheritProjectContext: true` retains repository instructions; `inheritSkills: true` exposes the discovered skill catalog for scoped specialist loading.
- `skills` selects named skills regardless of `inheritSkills`. It injects **metadata and file locations, not full bodies**. Read each required SKILL.md before acting. Missing named skills produce a warning, not a hard failure; do not treat a successful launch as proof they loaded. Locate an authorized canonical source or report the missing instruction before implementing without it.
- `skillPath: ../skills` resolves from the agent definition file and supplies private candidates for the explicit selection. It does not register them globally or install anything. This makes the source wrapper resolve its sibling shared skill tree in this checkout; wrappers deployed elsewhere must retain a valid skill path or use normal discovery.
- The explicit worker tool allowlist includes read/search, shell, edit/write, and supervisor contact. It is not the read-only reviewer's tool set and does not inherit arbitrary parent extension tools. An extension-backed browser/native/MCP tool additionally needs its real provider and an explicit permitted tool configuration; bash can use existing authorized CLI adapters. No tool or account is made available merely by this brief. Never fake verification when the available path cannot exercise the UI.
- `allowNestedSubagents: false` and an empty `allowedAgents` deny nested delegation; the role also prohibits launching agents through a shell workaround. Inherit the parent's scope, not its orchestration authority.

Pi file/settings edits require the host's `/reload` to refresh the catalog. Refreshing discovery is not a provider smoke test. Do not run installation or provider calls just to validate this role definition.

## Amp

The parent uses the native Claude Code child-thread adapter described by `harness:using-amp-harness`, with the native `external-agent:claude-code` feature and exact configuration **`model: claude-opus-5-5`, `effort: high`** on the configured subscription route. Supply the shared Designer skill and the exact scoped brief/candidate/evidence locations. Native Task inherits its parent's model; use it for Designer only if the runtime independently verifies that the actual child is Opus 5.5/high. Naming a Task `designer`, assuming the parent's model, or adding a model preference to a skill is not verification.

Discover actual native adapter capabilities and confirm the resolved model/effort in its receipt. If that route cannot select or verify Opus 5.5/high, stop and report it; do not create a provider, invoke a second runtime as an implicit fallback, or substitute any other model. A remote child does not automatically inherit local dirty files, tool sessions, browser logins, or running services. Follow the shared evidence workflow's transfer/target requirements.

The child reads the same shared standing instructions and required skills, honors its assigned scope, works directly, and returns evidence ready for the parent to review. Parent review is a separate bounded context, not a nested Designer action.
