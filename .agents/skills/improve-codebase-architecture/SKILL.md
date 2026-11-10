---
name: improve-codebase-architecture
description: Investigates architectural friction and implicit state machines grounded in real callers and tests. Use when asked to find hidden lifecycle state, untangle coupled flags or effects, improve architecture, or make a codebase easier for developers and agents to understand and test.
---

# Improve Codebase Architecture

Investigate and propose before changing code. Follow the shared workflow for scope, upfront clarification, planning, delegation, review budgets, and evidence; this skill does not create a separate orchestration loop.

## Ground the investigation

- Establish the user's pain and desired outcome. Ask about consequential uncertainty before designing a solution; inspect the repository to resolve questions the code can answer.
- Read project guidance, relevant domain vocabulary, and existing architecture decisions when present. Do not require or create `CONTEXT.md` or ADRs just to use this skill.
- Trace a concrete behavior through its public interface, callers, dependencies, and tests. Use the project's nouns; do not impose a separate vocabulary or audit unrelated areas.
- Distinguish observed friction from a plausible concern. Cite files and callers showing duplicated decisions, leaked invariants, change amplification, or behavior that cannot be exercised through a useful public interface.

## Find implicit state machines

For a requested state-machine audit, use `code-style`'s lifecycle-state guidance. Inspect stateful flows across the agreed application scope, not just files matching `state` or `machine`: coupled booleans, nullable data, effect chains, callbacks, route changes, and persisted status can jointly encode a lifecycle.

- Inventory each candidate's state owner, reachable states, events, guards, side effects, and callers. Trace how state is initialized, updated, persisted, and restored where applicable. Distinguish independent settings from mutually exclusive lifecycle states.
- Identify the concrete problem: contradictory combinations, duplicated transition rules, unclear ownership, or ordering-sensitive updates. Separate a reproduced failure from a structural risk; an implicit representation alone does not prove a bug.
- Recommend the smallest explicit model that addresses that problem. Evaluate UX (feedback, interruption, recovery), DX (ownership, coupled decisions, tests), and AX (discoverable contracts and predictable edits). Record a benefit or tradeoff for each; recommend leaving a sound flow alone when a rewrite has no demonstrated payoff.
- Establish behavior-preservation checks before implementation: normal transitions and relevant errors, retries, cancellation, duplicate or out-of-order events, and restoration. Name public or persisted contracts that constrain the refactor and missing evidence that prevents a no-regression claim.

Report the areas inspected and coverage gaps rather than claiming to have found every machine from a text search. Rank findings and propose focused changes; an audit request does not authorize rewriting the application. If implementation is requested, follow the settled scope and the behavior-preserving sequence below.

## Prefer less machinery

Look for opportunities to concentrate a coherent responsibility behind a smaller, understandable interface. A large implementation is not itself evidence that a module is useful or needs splitting.

Apply the deletion test: if removing a wrapper eliminates complexity without spreading obligations across callers, prefer removing it. If callers would each need to reimplement the hidden rules, preserve or improve that responsibility's boundary.

Do not add ports, adapters, interfaces, or dependency injection merely because they are familiar patterns. Identify the actual variation or testing need and consider a direct implementation first. Existing decisions are constraints; reopening one needs demonstrated friction and an explicit tradeoff.

## Present an actionable proposal

For each worthwhile candidate, give:

- The observed problem and affected files/callers.
- The smallest proposed change, what it removes or hides, and what must remain unchanged.
- Expected benefit, meaningful tradeoffs, and migration risk.
- How existing public-behavior tests and focused runtime checks would establish preserved behavior.

Rank candidates by benefit relative to cost and recommend a starting point. When alternative designs have materially different consequences, explain those differences and ask before committing to one. Do not spawn parallel designers or mutate code, glossaries, or decision records as a side effect of discussion.

If implementation is explicitly requested and the plan is settled, preserve behavior while refactoring, run the relevant checks, and only then make separately requested behavior changes. Reuse existing tests; do not delete coverage merely because modules moved.
