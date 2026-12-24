# Trustworthy measurements

Use for a measured speedup, regression, latency, throughput, resource-use comparison, or evaluation claim. Ordinary test counts and packaging checks are not benchmarks. This reference does not authorize new model sessions, load against shared systems, dependency setup, or a different execution target.

## State the decision before measuring

Write the claim you intend to support, the workload and actual target, the decision it would change, and the smallest effect that matters. Read the measurement harness: what starts and stops the clock, what is counted, which work is excluded, and how correctness and errors are checked.

A requested rough timing can be one run, labeled as such. Check that the work happened and outputs are correct even then. A one-run estimate is not evidence for choosing an implementation or reporting a reliable improvement.

## Validate the work and comparison

- Confirm the real work completes inside the measured interval: requests reach the service, generators are consumed, promises are awaited, results are used, and intended writes persist. Count completed work, errors, non-success responses, timeouts, and retries. Fast rejection or cached/skipped work is not equivalent to a successful workload.
- Derive expected outputs independently of the implementation. Compare the same valid results, not just output existence or successful exit. A side with incorrect results is not a performance winner.
- Pin each side's candidate and dependency versions; use comparable representative inputs, concurrency, release/build mode, and relevant runtime settings. Match production-relevant batching, indexes, pools, and cache conditions. If only one side is tuned, tune the other before choosing between implementations, or report the decision as inconclusive.
- Warm up as the real workload requires. Distinguish intentionally cold from warm measurements rather than silently combining them. Check host contention with tools available on the actual Mac/Linux/native target; do not assume Linux commands exist everywhere.

## Establish repeatability and explain the number

For a real comparison, start with at least five runs per side in alternating order. Retain individual observations and report the sample count, median, and range, with units and relevant cache/load conditions. If drift or ordering is plausible, counterbalance the starting side. If the gap is comparable to run-to-run variation, report no measurable difference or inconclusive, not a speedup; justify further trials instead of running until a preferred answer appears.

Identify the performance limiter from observed resource counters or a separate profiling run, then connect it to the code path: CPU, allocation/GC, lock, disk/network, or the load generator itself. Profiling overhead must not contaminate the reported timing. If the limiter is unknown, say so; a material unresolved measurement confound makes the adoption verdict inconclusive.

Check the arithmetic against the amount of work, core count, bandwidth, and the changed component's share of total time. A gain larger than the removed work's share indicates a different bottleneck, skipped work, or a measurement mistake worth investigating. Measure the end-to-end user path beside a microbenchmark; a faster helper is not automatically a faster product.

## Evaluation results

Apply trial validity, correct outcomes, comparable inputs/settings, repeated observations, and honest uncertainty to agent or model evaluations. Record actual model/route evidence where observable, missing/cancelled trials, scoring criteria, and per-case results. A timeout or incomplete trial is not a passing case; report it rather than dropping it from the denominator without explanation.

Use the same scenarios for old and new candidates and distinguish instruction-following outcomes from harness/setup failures. Do not substitute a CPU bottleneck explanation for evaluation validity. One model and a small fixture set establish only those cases, not cross-model reliability. Obtain explicit approval for the concrete model, scenarios, session count, tools, and costs before starting live-agent evals.

## Report

For performance, lead with **faster**, **slower**, **no measurable difference**, or **inconclusive**, limited to the tested workload. Include the primary result with units, run count, spread, correctness/error/work counts, relevant tuning, limiter evidence or its absence, and user-path relevance. For evaluations, lead with per-case outcomes and coverage limits, not a speed verdict. Keep the exact candidate/target, command, raw observations, and artifacts with the shared evidence receipt.

Missing correctness or completed-work checks, an untuned comparator, or unresolved measurement noise prevents a reliable winner. Report the gap; do not repair the claim by hiding failures, narrowing away relevant costs, or treating a passing harness as proof that it measures the intended task.

## Source

Locally adapted ideas from Open Pstack 1.21.0, revision `faf512125b11f4a30f55c4eaf8a709a890668406`: `plugins/pstack/skills/benchmark-checklist/SKILL.md` and `principle-explain-the-number/SKILL.md`. This is locally maintained guidance, not a dependency on its orchestration. Attribution and the upstream MIT notice are retained in [sources.md](sources.md) and [open-pstack-license.txt](open-pstack-license.txt).
