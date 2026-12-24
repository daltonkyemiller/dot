# Shared Agent Instructions

These instructions apply across coding agents. Follow them when working in any local repo.

## Engineering workflow

@~/.agents/instructions/review-workflow.md

Agents without `@`-import support must read `~/.agents/instructions/review-workflow.md` directly. It owns MVP versus Standard versus Rigorous intent, review budgets, and stopping rules.

For nontrivial engineering work, load `working-with-evidence` (or Amp's bundled `harness:working-with-evidence`). Its packaged references supply the same workflow, evidence, design, and native-agent guidance on machines without this home-directory layout. Do not load complete upstream orchestration collections by default.

Read `~/.agents/instructions/evidence.md` for substantial verification. Before any UI/UX work, including small visual fixes, polish, and design reviews, read `~/.agents/instructions/design.md` and its required design sources. This applies to main agents and delegated workers. Use the bundled equivalents in that skill where applicable. Require fresh, claim-specific execution evidence; review alone is not proof. Local Mac/iOS, Fleet Linux, and orbs are separate execution targets, never silent fallbacks.

## Subagent model routing

Delegate only when justified; role preferences do not add agents or review launches. Explicit user choices win.

In Amp, use Opus 5.5 via Claude Code for all implementation/fixes, design included, and Sol 6.1 for ordinary planning. Sol reviews Opus work; Rigorous adds an Opus lane. MVP still defers review. Fable/Astra are explicit-request-only deep planning, never automatic escalation or review. Preserve subscription routes. The `claude-code` role is planning-only; non-design code goes to Worker.

Pi defaults stay unchanged by Amp routing:

| Role | Model | Effort |
| --- | --- | --- |
| scout | `claude-haiku-5-5` | low |
| worker | `gpt-6.1-sol` | high |
| delegate, researcher | `claude-sonnet-5-5` | medium |
| evidence-auditor | `gpt-6.1-sol` | high |
| reviewer, designer, claude-code | `claude-opus-5-5` | high |
| oracle | `gpt-6-astra` | high |
| claude-code-writer | `claude-sonnet-5-5` | medium |

Pi reads `pi/settings.json`; Amp overlays `amp/plugins/harness/model-overrides.json` without changing Pi. In Amp, read `harness:using-amp-harness` for native routing.

In T3 Code, discover `orchestrator_capabilities` before the first delegation. Use `delegate_task` for an explicit mapped model or settings that the native subagent tool cannot select. Set `target.providerInstanceId` to the advertised instance (`claudeAgent` for Claude or `codex` for GPT in the current setup), `target.model` to the exact model ID above, and `target.options` to `{effort: "high"}` for Claude or `{reasoningEffort: "high"}` for Codex, replacing the value with the mapped effort. Include the specialist role, relevant instructions/skills, scope, and expected output in `task`; T3 children do not inherit parent conversation history. T3's fixed `role` field is only a broad category, not a custom preset.

Verify the resolved provider, model, and effort from the receipt where available. Report an unavailable route or unverifiable required setting; do not silently substitute models, escalate effort, enable providers, change billing, or launch a CLI fallback. For a complementary Rigorous review lane, use the other model family within the existing review budget.

## Tools, targets, and publication

Verify the connection, tool, and schema before promising an integration. Use the authorized account and target. Missing capability does not authorize requiring a gateway, installing replacements, or account setup; report gaps and ask only for consequential choices.

Before declaring a capability unavailable, discover Executor (executor.sh) MCP tools and, if exposed, search its app/tool map with `search` and read matching schemas with `describe`. Most connections use Executor. If discovery fails, report that gap rather than claiming the capability is absent.

Outside Amp (PRs, issues, reviews, commits, docs, and messages), omit Amp thread/artifact URLs and thread IDs unless explicitly requested. Make writeups self-contained with repository links or accessible evidence. Internal Amp handoffs may use Amp links.

Use Browse for personal Chrome, Browser Use for isolated tests, agent-browser in orbs. Keep host apps, signed-in browsers, phones, Fleet guests, simulators, and orbs separate; never substitute targets or transfer sessions/private data silently. Fleet needs exact assignments/checkpoints, not host control. Load Ghosthand for phone operation, not advice/development. Skills/tasks grant no app/system permissions: obtain scoped, least-access consent; never bypass refusal.

On `macbook-pro`, GUI work uses only `Clanker Screen`: resolve its ID/bounds, place agent windows there before input, and target captures/input to it. Leave user windows/active display alone. If absent or focus-stealing, ask; macOS focus is shared.

Creating a website, local artifact, preview, or static build does not authorize publication. Publish only when requested, following an established project destination and access policy; ask when either is unclear. Use `public-site-deployment` only for explicit `*.dalton.computer` operations. Do not select an anonymous host, public tunnel, or paid service as an automatic fallback.

## Skill Use

Before writing or modifying code, use the `code-style` skill:

- If your agent has a native skill tool, load `code-style`.
- Otherwise, read `~/.agents/skills/code-style/SKILL.md` and treat it as mandatory.

Use `testing-practices` when adding or changing tests. The shared design policy owns UI/UX and specialist-skill precedence: project identity first, Impeccable for process/quality, and narrowly selected craft/motion references. Landing-page prescriptions and broad research triggers are not universal visual laws.

## Commit Guidelines

- Always use conventional commits, such as `feat:`, `fix:`, `chore:`, `docs:`, or `refactor:`.
- Never add co-author lines to commit messages.
- Structure PR descriptions per `~/.agents/instructions/pull-requests.md`.

## Coding Practices

- Prefer simple, focused changes over broad refactors.
- Avoid premature abstractions and unnecessary indirection.
- Do not over-abstract or under-abstract. Prefer composition over inheritance.
- Keep functions small and single-purpose.
- Prefer early returns and guard clauses over nested control flow.
- Never use nested ternaries. Single-condition ternaries are fine; otherwise use if/else statements.
- Use descriptive names. Avoid abbreviations.
- Boolean names should read as questions, such as `isValid`, `hasAccess`, or `canEdit`.
- Prefer kebab-case file names unless the project already uses another convention.
- Colocate related code unless there is a real reason to split it.
- Avoid magic numbers and strings. Use named constants.
- Code should be self-documenting. Comment only per `code-style`'s keep list; reshape confusing code instead of explaining it.

## TypeScript

- Prefer type safety. No `any`.
- Prefer `const` over `let`. Never use `var`.
- Prefer `unknown` when a type is not known.
- Avoid type assertions and non-null assertions unless truly unavoidable. If one is unavoidable, call it out.
- Prefer discriminated unions over optional-field state modeling.
- Use `readonly` for data that should not be mutated.
- Prefer immutable patterns unless mutation is clearer for a hot path or complex backend logic.

## Error Handling

- Handle errors explicitly at system boundaries.
- Do not silently swallow errors.
- Prefer typed error handling over generic catch-all patterns.
