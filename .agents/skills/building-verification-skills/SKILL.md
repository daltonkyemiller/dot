---
name: building-verification-skills
description: "Creates or maintains a project-local skill that repeats a proven user-facing verification journey. Use when asked to make a verification skill, preserve a proof recipe, or repair an existing verification skill. Does not create skills merely because a project lacks one."
---

# Building verification skills

Capture an executable proof recipe for the next agent, using the project's existing tools rather than building another app driver.

Follow `working-with-evidence` and its evidence policy. Use the available skill-authoring and prompt-writing guidance (`building-skills` and `writing-prompts` in Amp) before editing instructions. The parent owns workflow intensity, delegation, and review budgets. A missing recipe alone does not authorize creating one; creation or maintenance must be requested or already included in the agreed deliverable.

## Discover the real journey

Read the project's instructions, run commands, existing tests and harnesses, and the source of the requested feature. Identify:

- The actual user surface and target: browser, CLI, service, native app, simulator, or device. Reuse the existing authorized harness and logins; discover available capabilities before promising a run.
- The selected candidate, including relevant dirty files, build identity, runtime/tool versions, and whether a running instance actually serves that build.
- Readiness, fixture data, authentication, and other prerequisites. A listening process is not necessarily a usable app.
- The smallest real user journey with an independently derived expected result and observable side effects.
- Isolation: which ports, profiles, directories, processes, and external state the run owns. Do not double-drive a shared session or write production data to manufacture evidence.

If the target cannot run, report the missing capability or prerequisite. Do not install dependencies, provision a replacement target, or repair unrelated product code implicitly. A recipe written without execution is a draft.

## Write the project skill

Use `.agents/skills/verifying-<project>/SKILL.md` in the target repository when its harness discovers that path; otherwise use its documented project-skill location. Match the frontmatter name to the directory and describe the real feature and activation conditions. Keep product-specific commands in that project, never in the personal/global authoring catalog.

Use exact commands, working directories, selectors, and assertions discovered above, with no unresolved placeholders. Document how to supply per-run values such as the expected candidate and fresh evidence directory without hard-coding a stale revision or private machine path. Include:

| Section | Required contract |
| --- | --- |
| Launch | Build/start the selected candidate with safe fixture state; identify the owned instance and its usable-readiness signal. A short-lived CLI may need only its existing build command. |
| Doctor | Check the actual target, candidate/build, prerequisites, and instance identity before driving. Reject a mismatch before any mutating action; do not let the instance supply its own expected identity. If identity cannot be checked, report it as unverified. |
| Drive | Exercise the real user surface through existing tools. Assert output values and side effects, not just exit status, internal setters, or a model's success claim. |
| Evidence | Record the action, observed result, candidate/target identity, commands, exit status, artifacts, and gaps under the shared evidence policy. Keep evidence outside disposable runtime state. |
| Cleanup | Remove only this run's owned processes and disposable data, including after a failed drive. Use owned handles/PIDs, not process-name killing. Verify the evidence survives; leave requested preview servers running and report them. |
| Coverage | Name the feature, source entry points and relevant inputs, required prerequisites, last-exercised source identity, and limitations. A historical successful run is not proof for a changed candidate. |

For multiple journeys, add a small `features/README.md` index with one file per distinct feature: user entry point, required state, drive command, observable outcome, and gotchas. Start with the requested feature; do not create a speculative inventory. Reference existing scripts instead of copying them. Add a helper only when the current harness cannot express a required operation, with its invocation and executable mode documented.

## Execute the recipe before handoff

Read the generated skill as a new agent would and run its instructions from launch through cleanup on the actual declared target. Inspect assertions and resulting artifacts yourself.

In disposable state, show that the journey catches one plausible broken behavior, then restore the candidate and rerun the same journey. Also demonstrate that Doctor refuses a wrong candidate/target before mutation. A deliberately supplied wrong expected output is not a broken-behavior control. If a control would require unauthorized actions or an unavailable target, report that gap instead of weakening the check.

After successful and failed runs, check cleanup and retained evidence. Record the actual command, status, candidate, and target for each control. Describe fixture-only proof as fixture-only; it establishes neither product coverage nor future agent obedience. No automatic live-agent evals, publication, commits, or tracker writes.

## Maintain an existing recipe

Read the recipe, its coverage record, changed source, and existing harness before editing. Select the affected journeys; a complete-map audit must account for every mapped feature. Classify each discrepancy:

- **Recipe drift:** commands, selectors, prerequisites, or descriptions no longer match intended behavior. Update the recipe and rerun the affected journey.
- **Harness gap:** intended behavior works but cannot be driven or observed through the documented harness. Repair only authorized verification tooling, then exercise it.
- **Product regression:** the real behavior violates the promised outcome. Report the failure and evidence; do not rewrite the promise to get green or fix product code without scope to do so.

Update last-exercised source identity only for journeys actually rerun. Preserve coverage gaps, blocked prerequisites, and unaffected history distinctly. A source-only audit is not live validation. Keep maintenance within the verification skill's owned directory unless the user authorized a wider change; no automatic schedule, PR, or reviewer fan-out.

## Hand off

Give the skill's project-local path, journey and target exercised, passing and failing controls, evidence location, cleanup result, and any unverified scope. Call an unexecuted recipe a draft. Preserve useful evidence and remove disposable scaffolding; retain a regression fixture only when it protects a real project contract.
