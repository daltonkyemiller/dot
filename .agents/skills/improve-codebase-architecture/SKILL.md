---
name: improve-codebase-architecture
description: Investigates architectural friction and proposes focused refactoring opportunities grounded in real callers and tests. Use when asked to improve architecture, consolidate coupled modules, or make a codebase easier to understand and test.
---

# Improve Codebase Architecture

Investigate and propose before changing code. Follow the shared workflow for scope, upfront clarification, planning, delegation, review budgets, and evidence; this skill does not create a separate orchestration loop.

## Ground the investigation

- Establish the user's pain and desired outcome. Ask about consequential uncertainty before designing a solution; inspect the repository to resolve questions the code can answer.
- Read project guidance, relevant domain vocabulary, and existing architecture decisions when present. Do not require or create `CONTEXT.md` or ADRs just to use this skill.
- Trace a concrete behavior through its public interface, callers, dependencies, and tests. Use the project's nouns; do not impose a separate vocabulary or audit unrelated areas.
- Distinguish observed friction from a plausible concern. Cite files and callers showing duplicated decisions, leaked invariants, change amplification, or behavior that cannot be exercised through a useful public interface.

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
