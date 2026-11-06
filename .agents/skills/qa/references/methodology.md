# Local QA Methodology

The `qa` skill owns the test plan and verdict; `browser-use` owns browser mechanics. Inspect installed help/helper definitions when a command differs rather than installing a different version to fit a recipe.

## Target ownership and navigation

The local daemon has one mutable current target. Serialize all browser operations, retain the task's exact target ID, and attach to it before every follow-up batch. Another tab with the same URL is not proof of ownership.

The installed `new_tab(url)` helper may reuse an attached blank tab. To avoid navigating a user's blank tab, first create an owned `about:blank` tab, then navigate that exact target. For a harness advertising these helpers, adapt this example to the agreed URL:

```bash
browser-use <<'PY'
import json

target_id = new_tab("about:blank")
goto_url("http://localhost:3000")
wait_for_load()
print(json.dumps({"targetId": target_id, "page": page_info()}))
PY
```

Retain the returned target ID in the task record. Before later batches, call `switch_tab` with that exact ID, without activation. Verify the URL/page identity before input; if the target disappeared or changed unexpectedly, inspect what happened rather than selecting the first matching user tab or replaying a mutation.

Use background CDP actions and fresh accessibility/DOM observations to locate controls. If using coordinates, derive them from the current target's DOM or an unscaled screenshot with known viewport mapping. Screenshots resized for review are not automatically valid click coordinates. Reobserve after navigation, layout changes, or failed input.

## Exercise outcomes, not clicks

1. **Establish context.** Record the app/backend, relevant account/test state, URL and viewport. Local sessions contain real cookies and extensions; disclose these limits rather than claiming a clean-browser or cross-browser test. A new tab does not isolate cookies or storage.
2. **Capture a baseline.** Inspect the initial state and collect task-relevant console/network observations when available. Avoid draining another task's event stream; serialize access and attribute observations to this target and time window.
3. **Run the journey.** Interact like a user, checking each meaningful postcondition. Clear editable inputs appropriately and verify their resulting values. Use bounded waits for the expected state, not repeated clicks after an uncertain timeout.
4. **Probe discriminating cases.** Choose cases where a plausible bug would differ: empty required input, invalid values, an asymmetric filter, a boundary, back navigation, or reload persistence. Scale to the ask, not a fixed checklist. Mutating cases still require authorization and approved test data.
5. **Inspect nonvisual failures.** Where the installed driver supports them, use `drain_events()` and focused DOM checks for exceptions, relevant console errors, failed requests, and unexpected responses. Absence of collected events is not proof that monitoring covered the flow. An analytics warning is not automatically an application blocker.
6. **Inspect visuals when claimed.** Capture the relevant states with `capture_screenshot(path)`, preserve each exact path, and inspect the images. Include narrow/wide or error/loading states when in scope. Use the shared evidence policy for final captures; recordings are only needed when requested or necessary for the claim.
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
