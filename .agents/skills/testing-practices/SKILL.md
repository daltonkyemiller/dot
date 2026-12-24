---
name: testing-practices
description: Guide for writing honest tests — what to test, how to structure and name them, and how to avoid mocks, sleeps, polls, and flake-masking retries or timeouts, with vitest and playwright patterns. Use when writing or fixing tests, debugging flaky tests, asked to add test coverage, or verifying code works.
user_invocable: true
---

# Testing Practices

## Philosophy

- Tests prove behavior, not implementation. Test what the code does, not how it does it.
- Don't mock what you don't own — prefer integration tests that hit real boundaries.
- A test that never fails is a test that doesn't test anything.

## Honest tests

Green is not the goal; a true signal is. These shortcuts all pass CI and all lie. They apply in every language and framework, whether or not a linter enforces them.

- **Real dependencies, not replacements.** Don't replace dependency behavior: no module mocks, stub implementations, canned return values, stubbed globals, patched prototypes, or hand-written fake clients. Run the real implementation. For the network, intercept at the request boundary (MSW, `page.route`, `responses`, `httpx_mock`, or the project's equivalent) and serve realistic responses. Spies may observe real calls, never change what they return.
- **Unhandled requests fail.** Configure request interception so any unmatched request errors (MSW: `onUnhandledRequest: "error"`). Add a handler for every request the test makes; pass through only local origins the test owns.
- **Await signals, not time.** Never sleep a fixed real-time delay in a test or hook (`setTimeout` promises, `Bun.sleep`, `time.sleep`, `page.waitForTimeout`). Await the operation itself or a promise its handler resolves. To move time, use fake timers and advance them.
- **No deadline polls on recorders.** Don't poll a request recorder, counter, or spy until a timeout (`expect.poll`, `vi.waitFor`, retry loops). Resolve a deferred (`Promise.withResolvers()`) from the handler that records the event and await it. Polling user-visible UI through web-first assertions such as Playwright's `expect(locator)` is fine.
- **Never mask flakes.** Don't add test retries, rerun-until-green, or raise test/hook timeouts. A test that passes on rerun is a flake: find the event it races and wait on it, or move slow shared setup into a once-per-suite hook. Report a flake you can't fix; don't hide it.
- **Ratchet, don't grow.** In code that already breaks these rules, add no new violations and leave the count lower than you found it when you touch the file. Don't copy the existing pattern into new tests.

## Test files

Follow the project's existing convention where one exists. Otherwise:

- Colocate tests with their subject (`foo.ts` + `foo.test.ts`) or in that module's local `tests/` directory, including test-only fixtures and snapshots. Cross-cutting E2E suites may live at the root.
- Name tests `<subject>.test.ts` (with a runtime infix such as `.browser.test.tsx` when needed), test data `<subject>.fixture.ts`, and helpers, harnesses, and fakes `<subject>.test-utils.ts`. No `.spec`, `.tests`, `helpers.ts`, `mocks.ts`, or `utils.ts` grab bags.

## What to Test

### Always test:
- Business logic and domain rules
- Edge cases and boundary conditions
- Error paths and failure modes
- Data transformations

### Don't bother testing:
- Simple pass-through functions
- Framework behavior (React rendering a div, Express calling middleware)
- Type-level guarantees (if the type system catches it, you don't need a runtime test)
- Implementation details (internal state, private methods, call counts)

## Vitest Patterns

Read `references/vitest.md` for patterns and conventions.

## Playwright Patterns

Read `references/playwright.md` for E2E testing patterns.

## Performance measurements

For a measured performance comparison or evaluation claim, resolve the installed `working-with-evidence` skill and read `references/benchmarking.md`. That reference owns measurement validity and reporting; ordinary test counts and correctness checks do not trigger it.

## Gotchas

- Don't mock the database. Use a real database (container, in-memory engine, or rolled-back transaction) to catch migration and query issues.
- Don't use `test.each` for fundamentally different test cases — it hurts readability. Use it for parameterized variations of the same logic.
- Don't assert on snapshot unless the output is small and stable. Snapshots of large objects or UI are brittle.
- Prefer `toEqual` over `toMatchObject` when you want to assert the full shape — `toMatchObject` silently ignores extra fields.
