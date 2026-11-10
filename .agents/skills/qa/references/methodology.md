# Local QA Methodology

The `qa` skill owns the test plan and verdict. Use `browser-use` for isolated local testing, `using-browse` for the user's personal Chrome, and agent-browser by default in an Amp orb. Follow the selected driver's installed guide rather than installing a different version to fit a recipe.

## Target ownership and navigation

For isolated Browser Use tests, retain each SDK-owned browser and the harness environment returned by its `start()`. Route every helper call to that exact browser, not the shared personal-Chrome daemon. Independent cases may use separate browsers concurrently; never share their profiles or mutable routing environment. Stop only those browsers in cleanup.

For personal-Chrome work, Browse MCP keeps the current session agent-scoped. With its CLI, create and retain an explicit task-named session and pass it on every execute. Serialize dependent operations within that session. Another tab with the same URL is not proof of ownership. For a task-owned page in personal Chrome, adapt this Browse example's session name and URL to the task:

```bash
browse session new qa-local --allow-origin http://localhost:3000
browse execute --session qa-local 'await page.goto("http://localhost:3000"); return { url: page.url(), title: await page.title(), snapshot: await snapshot() }'
```

Retain the session and page identity in the task record. To inspect an existing user tab, ask the user to lend it with Browse's toolbar button, then adopt its exact tab ID into the task's session. Verify URL/page identity before input; if it disappeared or changed unexpectedly, inspect what happened rather than selecting the first matching user tab or replaying a mutation.

Use the selected driver's background input and fresh accessibility/DOM observations (`snapshot()` in Browse) to locate controls. If using coordinates, derive them from the current page's DOM or an unscaled screenshot with known viewport mapping. Screenshots resized for review are not automatically valid click coordinates. Reobserve after navigation, layout changes, or failed input.

## Exercise outcomes, not clicks

1. **Establish context.** Record the app/backend, relevant account/test state, URL, viewport, and whether the profile is fresh or personal. Personal Chrome contains real cookies and extensions; disclose these limits rather than claiming a clean-browser or cross-browser test. A new tab does not isolate cookies or storage.
2. **Capture a baseline.** Inspect the initial state and collect task-relevant console/network observations when available. Avoid draining another task's event stream; serialize access and attribute observations to this target and time window.
3. **Run the journey.** Interact like a user, checking each meaningful postcondition. Clear editable inputs appropriately and verify their resulting values. Use bounded waits for the expected state, not repeated clicks after an uncertain timeout.
4. **Probe discriminating cases.** Choose cases where a plausible bug would differ: empty required input, invalid values, an asymmetric filter, a boundary, back navigation, or reload persistence. Scale to the ask, not a fixed checklist. Mutating cases still require authorization and approved test data.
5. **Inspect nonvisual failures.** Use the selected driver's task-scoped console/network observations where available. Browse console collection is off by default; when needed, start `pageConsole` for the task's page and stop it afterward. Absence of collected events is not proof that monitoring covered the flow. An analytics warning is not automatically an application blocker.
6. **Inspect visuals when claimed.** Capture the relevant states with the selected driver's screenshot API, preserve each exact path, and inspect the images. Browse file paths must be inside its permitted roots. Include narrow/wide or error/loading states when in scope. Use the shared evidence policy for final captures; recordings are only needed when requested or necessary for the claim.
7. **Verify persistence separately.** When a save is authorized and part of the task, confirm the requested record/value survives the appropriate reload, revisit, or independent readback. Do not infer a save from a filled form, transport telemetry, or success toast alone.

Never clear the user's cookies, sign out of their account, switch their default profile, or enable a mock mode merely to make a check pass. If a one-shot case cannot safely be repeated, say so. Remove only disposable test state you created and are authorized to remove; preserve uncertain or user-owned state.

## Scoring and reporting

| Score | Observed result within the tested scope |
| --- | --- |
| **5** | The requested flow and in-scope checks pass, with no observed meaningful defects or friction. Not a claim that untested states are flawless. |
| **4** | The flow completes with minor, nonblocking presentation or usability issues. |
| **3** | The flow completes, but meaningful friction, a workaround, or a nonblocking defect remains. |
| **2** | Only part of the flow works; a significant demonstrated application defect blocks completion. |
| **1** | A demonstrated critical application failure prevents the task or causes data loss. |

Score task completion first, then meaningful errors and usability. Report each requested flow separately; the overall verdict must reflect a broken critical path rather than an average of unrelated successes. Never substitute a score for missing access or unavailable verification.

Return a compact report with:

- **Score or blocked status**, with any visual/environment coverage limitation beside it.
- **Scope and target:** URL, tested flow, relevant environment and session assumptions.
- **Result:** expected versus observed outcome, including persistence if exercised.
- **Issues:** concrete impact, reproduction steps and observed errors; separate demonstrated defects from unverified concerns.
- **Coverage:** meaningful cases tried and important checks not run.
- **Evidence:** inspected screenshots inline when useful, plus appropriate logs or a user-requested review surface. Redact sensitive content and do not pass off the host's localhost URL as reachable from another device.
