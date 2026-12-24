# Evidence, not completion theatre

Prove agreed outcomes through reproducible observations of the actual candidate. Independent review is an additional signal, never a substitute for execution. No finite suite or screenshot proves absolute correctness for all possible behavior; make strong, specific claims and state what remains untested.

## Scale evidence to the claim

- A typo needs no test. A localized behavior change needs a targeted executed check. Shared or risky behavior needs broader checks and relevant negative/control cases. MVP retains focused validation even when independent review is deferred.
- Define observable acceptance criteria before choosing the check. Pick asymmetric inputs and both sides of important boundaries so plausible wrong implementations fail. Test outcomes, not mock call order or private helpers. A test that passes only with its dependency replaced, after a fixed sleep, on retry, or under a raised timeout is not evidence; follow `testing-practices`' honest-test rules.
- For bugs, reproduce the original scenario before and after when practical. If the baseline cannot run, disclose that rather than inventing before evidence.
- For UI appearance, render representative affected states/widths and inspect the captures. For interaction or semantics, exercise the interaction and inspect DOM/accessibility/native state as appropriate. Embed the final inspected captures or provide an appropriate live review surface. A screenshot of an unexercised state is not behavioral proof.
- Run checks on the final changed artifact. Old green output, a build from another checkout, an agent's assertion, and a successful transfer are not a passing acceptance check.

## Reuse project verification

Use the project's existing verification skill or harness for the relevant journey, checking that it still describes the selected candidate and actual target. If a recipe is stale, report the drift and validate directly through the available harness; maintain the recipe only when in scope. Load `building-verification-skills` when creating or maintaining a reusable recipe is requested or part of the agreed deliverable. A missing recipe alone does not authorize generating one; focused validation still applies. Product-specific recipes stay in their project, not the personal/global skill catalog.

For measured performance comparisons or evaluation claims, resolve the installed `working-with-evidence` skill and read `references/benchmarking.md` before measuring or relying on the result. It owns correctness/work counts, comparable configurations, repeatability, noise, limiter checks, and reporting limits; ordinary test counts do not trigger it.

## Keep the receipt proportional and reproducible

For substantial work, preserve a durable task record with:

| Field | Record |
| --- | --- |
| Goal | Acceptance criterion and the scenario/assertion that distinguishes success from failure |
| Candidate | Root, Git baseline/HEAD when available, selected paths, dirty/untracked/deleted content and mode hashes; record absent Git history explicitly |
| Target | Adapter and actual environment identity, not just a reusable display name; relevant OS/tool/runtime versions |
| Execution | Exact command/tool arguments, working directory, timestamps, exit/error/unknown status and observed result |
| Artifacts | Logs/reports and inspected screenshots/recordings with size/hash, collection method, and originating target |
| Review | Lane, frozen candidate, requested and observable resolved model, findings/adjudication, launches used and remaining budget |
| Limits | Skipped checks, stale evidence, unsupported targets, missing tools, human decisions, and delivery state |

Do not build a database or generate a process document for a tiny change. Use the existing task record or a short final reply when sufficient. Preserve important evidence outside expiring subagent directories; never publish logs containing secrets or unrelated private data. Keep scratch files out of source selection and remove disposable validation copies when finished.

The shared skill's `scripts/evidence.py` is an optional execution receipt collector. Run `python3 scripts/evidence.py --help` relative to the skill directory. It records selected Git content before/after a command, its combined log, declared artifacts, and a claimed target label. It does not know whether the command's assertions establish the goal or attest that a target label is truthful. Inspect the output and independently establish target identity. Verify a receipt before reusing it; changed source/artifact bytes invalidate it. Do not log credentials in arguments or output.

Selected scopes include ignored files, such as pinned source caches; keep scopes narrow to avoid unrelated dependencies or secrets. Only the receipt output directory is excluded, with its path recorded explicitly. Version 2 receipts require fresh capture; earlier receipts omitted ignored source inputs and are not accepted for reuse.

## Choose a real execution target

### Local macOS / Apple-native

Discover the actual Xcode/toolchain, simulator UDID or device identity and selected build/test destination. Use the project's native build/test/preview workflow. Inspect UI on the corresponding Mac/simulator/device. A Linux build, a simulator image, and a physical-device result are not interchangeable. Report unavailable signing, device access, or platform coverage; do not silently replace it with a web or Linux check.

### Fleet Linux

Load `fleet` before operating Fleet. Agents and editable worktrees stay on the host. Explicitly checkpoint the selected candidate; record the host fingerprint, VM generation ID, guest root, and checkpoint outcome. Verify guest contents and application readiness separately before accepting a test result. Reusable VM names, a fixed checkpoint acknowledgment, and a successful SSH dispatch are not source/readiness evidence.

Collect workload logs/reports and screenshots explicitly, respecting the actual retrieval limits. Hash retrieved artifacts on the host and retain their guest paths/tool source. Guest-reported provenance is cooperative evidence, not attestation against a malicious guest. Human shared input does not automatically pause an agent or grant exclusive takeover; coordinate it. Never claim current Fleet Linux guests ran Apple-native tests.

### Amp orb / other sandbox

Record repository/checkout identity, setup and relevant tool versions. Transfer and verify dirty/untracked candidate files explicitly; another thread or orb does not inherit them or local services. Check capability-dependent skills/tools in that environment. Do not move private local state into cloud execution, provision an environment, or change shared infrastructure without the necessary approval.

## Unknown is not failed or passed

A timeout, cancelled tool, lost connection, or transport error may leave a mutation's effect unknown. Inspect actual state before retrying. Preserve dispatched, completed, failed, blocked, stale, and unknown outcomes distinctly. A missing artifact is a gap, not a passing empty result. After source changes, invalidate affected evidence and review coverage; retain unaffected evidence only when its contract genuinely remains unchanged.

## Human review

Offer the useful review surface: native preview/simulator, Fleet viewer, local app, orb preview, or durable inspected artifacts. Follow requested human checkpoints and project approval rules; do not force a design ceremony on every small task. Pause conflicting automation before inviting interactive edits where the tool does not provide exclusive takeover. Human approval and automated verification answer different questions; record them separately.
