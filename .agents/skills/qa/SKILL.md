---
name: qa
description: Tests website and web-app flows with isolated local Browser Use sessions, or Browse when the user's existing Chrome is needed, and returns an evidence-backed 1–5 quality score. Use for QA, checking whether a flow works, or evaluating a local dev server or website. No cloud browser or public tunnel is required.
---

# QA with the Local Harness

Exercise the requested user journey in the appropriate browser, verify its actual outcomes, and give a concise verdict. Follow the shared workflow's clarification, evidence, delegation, and review policies; QA does not start another orchestration loop.

## Agree on the test

- Identify the URL, requested flow, and observable success condition. Ask if the target is missing or consequential uncertainty cannot be resolved from the project. If no flow is specified, propose the obvious happy path and state the scope.
- Establish which application/backend and account the local browser would reach. A QA request is not permission to submit real payments, send messages, provision billed resources, delete data, or create production accounts. Use approved test data and stop before unauthorized side effects.
- Separate appearance, interaction, persistence, and performance claims. Decide what observation would distinguish success from a plausible failure before clicking.

## Use the existing local driver

For ordinary feature tests, fresh profiles, or multiple independent local sessions, load `browser-use` and use isolated local browsers. When the task calls for the user's existing Chrome, tabs, or sign-ins, load `using-browse`. In an Amp orb, use its installed agent-browser by default. Respect explicit driver requests, then read [the QA methodology](references/methodology.md).

1. Check the selected driver's installed version and connection. For Browse, confirm the local relay and paired Chrome extension are connected and protocol-compatible. For isolated Browser Use, use the SDK's explicit local mode, not the CLI's default personal-Chrome connection or the SDK's cloud default.
2. Retain one independent browser/profile per isolated test session, or an agent-scoped Browse MCP session for personal-browser work. Apply the driver's origin restrictions to the agreed target. Multiple tabs in one profile are not isolated sessions.
3. Keep task-owned pages and browser identities distinct. For a user-owned tab, ask the user to lend it through Browse and adopt that exact tab. Do not navigate unrelated tabs, foreground the user's browser, or change browser-wide state to obtain a clean test.
4. Open local dev servers directly at their local URL. No public tunnel, cloud account, paid browser agent, or hosted session is required. On another executor, `localhost` refers to that executor, not the user's Mac; report an unreachable target rather than exposing or transferring it automatically.

If the binary, browser connection, permission, or required capability is missing, report the blocker. Do not install/update tools, approve system/browser permission prompts, alter debugging settings, transfer cookies, change providers, or fall back to a remote browser as hidden setup.

## Execute and inspect

- Serialize dependent actions within each session. Concurrent tests may use separate local Browser Use browsers and profiles; other agents must not share a mutable current page. Do not create cloud browsers just to fan out QA.
- Exercise the happy path and meaningful negative/boundary cases appropriate to the request. Verify displayed state and, when authorized and relevant, saved state after reload or revisit. A successful click or HTTP response is not proof of persistence.
- Inspect available console/network errors attributable to the tested flow; distinguish existing noise, browser extensions, test setup, and unreachable services from application defects. Do not silently replace the backend with mocks to get a pass.
- Capture representative affected states when judging appearance and actually inspect them with available image tools. If image inspection is unavailable, continue supported DOM/accessibility checks but mark visual quality unverified; do not start paid visual agents or pretend a saved screenshot was inspected.
- Record the exact URL/target, relevant viewport/account/backend context, steps, expected versus observed results, and inspected evidence. Do not export cookies, credentials, private browsing history, or unrelated user content.

## Finish and report

Stop only task-owned isolated browsers, or reset/delete task-owned Browse sessions, when no longer useful; retain a tab needed for requested review or unsaved work. Leave the user's browser, shared relay, and unrelated sessions running. Restore only task-local settings you deliberately changed; do not reset the user's profile or clear shared storage.

Lead with `Score: N/5` using the [rubric](references/methodology.md#scoring-and-reporting), followed by tested scope, outcomes, concrete issues, and evidence. For multiple flows, report per-flow results and do not average away a broken critical path. Mark untested, blocked, mock-only, and visually unverified coverage explicitly. When environment/access prevents a meaningful run, report `Not scored — blocked` rather than rating the application as broken or passed.
