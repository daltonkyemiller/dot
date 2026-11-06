# Shared Agent Instructions

These instructions apply across coding agents. Follow them when working in any local repo.

## Engineering workflow

@~/.agents/instructions/review-workflow.md

Agents without `@`-import support must read `~/.agents/instructions/review-workflow.md` directly. It owns MVP versus Standard versus Rigorous intent, review budgets, and stopping rules.

For nontrivial engineering work, load `working-with-evidence` (or Amp's bundled `harness:working-with-evidence`). Its packaged references supply the same workflow, evidence, design, and native-agent guidance on machines without this home-directory layout. Do not load complete upstream orchestration collections by default.

Read `~/.agents/instructions/evidence.md` for substantial verification and `~/.agents/instructions/design.md` for UI work, or their bundled equivalents in that skill. Require fresh, claim-specific execution evidence; review alone is not proof. Local Mac/iOS, Fleet Linux, and orbs are separate execution targets, never silent fallbacks.

## Tools, targets, and publication

Discover the actual available connection, installed tool, and schema before promising an external integration. Use the task's authorized account and target; do not require a particular gateway, install a replacement, or initiate account setup just because a capability is missing. Report the gap and ask only when a consequential choice is needed.

The local Browser Use harness is the default for browser work on this host. Host applications, authenticated browsers, a physical phone, Fleet Linux guests, simulators, and orbs are distinct targets. Do not silently substitute one or transfer sessions/private data between them. Fleet's guest control does not authorize controlling the host; retain its exact-assignment and checkpoint boundaries. For actual phone operation use Ghosthand's task-scoped instructions, not for general phone advice or app development. No skill or task request grants blanket app/system permissions; obtain explicit consent for a permission and its scope, prefer least access, and never bypass a refusal.

Creating a website, local artifact, preview, or static build does not authorize publication. Publish only when requested, following an established project destination and access policy; ask when either is unclear. Use `public-site-deployment` only for explicit `*.dalton.computer` operations. Do not select an anonymous host, public tunnel, or paid service as an automatic fallback.

## Skill Use

Before writing or modifying code, use the `code-style` skill:

- If your agent has a native skill tool, load `code-style`.
- Otherwise, read `~/.agents/skills/code-style/SKILL.md` and treat it as mandatory.

Use `testing-practices` when adding or changing tests. The shared design policy owns UI/UX and specialist-skill precedence: project identity first, Impeccable for process/quality, and narrowly selected craft/motion references. Landing-page prescriptions and broad research triggers are not universal visual laws.

Do not wait for an explicit reminder when the task clearly matches a skill description.

## Commit Guidelines

- Always use conventional commits, such as `feat:`, `fix:`, `chore:`, `docs:`, or `refactor:`.
- Never add co-author lines to commit messages.

## Coding Practices

These are a short always-on summary. The full source of truth is `code-style`.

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
- Code should be self-documenting and readable without comments. Only add comments for genuinely complex logic.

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
