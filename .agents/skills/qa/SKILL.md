---
name: qa
description: Tests website and web-app flows through the existing local Browser Use harness and returns an evidence-backed 1–5 quality score. Use for QA, checking whether a flow works, or evaluating a local dev server or website. No cloud browser or public tunnel is required.
---

# QA with the Local Harness

Exercise the requested user journey in the local browser, verify its actual outcomes, and give a concise verdict. Follow the shared workflow's clarification, evidence, delegation, and review policies; QA does not start another orchestration loop.

## Agree on the test

- Identify the URL, requested flow, and observable success condition. Ask if the target is missing or consequential uncertainty cannot be resolved from the project. If no flow is specified, propose the obvious happy path and state the scope.
- Establish which application/backend and account the local browser would reach. A QA request is not permission to submit real payments, send messages, provision billed resources, delete data, or create production accounts. Use approved test data and stop before unauthorized side effects.
- Separate appearance, interaction, persistence, and performance claims. Decide what observation would distinguish success from a plausible failure before clicking.

## Use the existing local driver

Load `browser-use` for browser mechanics, then read [the QA methodology](references/methodology.md). This skill's local-only route takes precedence over that driver's optional cloud recipes.

1. Check `command -v browser-use`, `browser-use --version`, and `browser-use --help`. Use its installed Python-on-stdin helper interface. If only `browser-harness` is installed, check its own version/help and use that local equivalent consistently; do not assume every diagnostic flag is shared between the two commands.
2. Verify the selected daemon/CDP endpoint is local. Reuse the default local daemon without inventing per-flow names. Check inherited `BU_NAME`, `BU_CDP_URL`, `BU_CDP_WS`, and `BU_AUTOSPAWN` routing without logging credentials; do not silently reuse a remote session or enable cloud auto-spawn. If routing is ambiguous, resolve it before browser actions.
3. Open a task-owned background tab and retain its exact target ID. Subsequent calls must attach to that target before inspecting or acting. Do not navigate an existing user tab, foreground the browser, close unrelated tabs, or change browser-wide state to obtain a clean test.
4. Open local dev servers directly at their local URL. No public tunnel, Browser Use API key, cloud account, paid browser agent, or hosted session is required. On another executor, `localhost` refers to that executor, not the user's Mac; report an unreachable target rather than exposing or transferring it automatically.

If the binary, browser connection, permission, or required capability is missing, report the blocker. Do not install/update tools, approve system/browser permission prompts, alter debugging settings, transfer cookies, change providers, or fall back to a remote browser as hidden setup.

## Execute and inspect

- Serialize browser actions through the shared local daemon. Parallel agents may do independent non-browser work, but must not race over its current tab. Do not create extra daemons or cloud sessions just to fan out QA.
- Exercise the happy path and meaningful negative/boundary cases appropriate to the request. Verify displayed state and, when authorized and relevant, saved state after reload or revisit. A successful click or HTTP response is not proof of persistence.
- Inspect available console/network errors attributable to the tested flow; distinguish existing noise, browser extensions, test setup, and unreachable services from application defects. Do not silently replace the backend with mocks to get a pass.
- Capture representative affected states when judging appearance and actually inspect them with available image tools. If image inspection is unavailable, continue supported DOM/accessibility checks but mark visual quality unverified; do not start paid visual agents or pretend a saved screenshot was inspected.
- Record the exact URL/target, relevant viewport/account/backend context, steps, expected versus observed results, and inspected evidence. Do not export cookies, credentials, private browsing history, or unrelated user content.

## Finish and report

Close only task-owned tabs that are no longer useful; retain a tab needed for requested review or unsaved work. Leave the shared browser, daemon, and unrelated sessions running. Restore only task-local settings you deliberately changed; do not reset the user's profile or clear shared storage.

Lead with `Score: N/5` using the [rubric](references/methodology.md#scoring-and-reporting), followed by tested scope, outcomes, concrete issues, and evidence. For multiple flows, report per-flow results and do not average away a broken critical path. Mark untested, blocked, mock-only, and visually unverified coverage explicitly. When environment/access prevents a meaningful run, report `Not scored — blocked` rather than rating the application as broken or passed.
