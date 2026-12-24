# Primary sources and ownership

The user's synthesis lives in dotfiles' shared instructions, bundled here as references. Native Pi/Amp adapters own harness mappings. The references below explain the source ideas; they are not copied installations or a requirement to load every library for each task. Read only what is relevant. Budgets, natural-language MVP deferral, and the combined three-workflow policy are local choices, not empirically proven consensus or upstream defaults.

## Canonical pstack dependency

Public Cursor pstack 0.15.36, pinned to revision `2776ddd2355d6d6c8747d3964600f28daf62f049`.

Source root: https://raw.githubusercontent.com/cursor/plugins/2776ddd2355d6d6c8747d3964600f28daf62f049/pstack/

Append the required relative path to this root and read the result. Resolve referenced sibling skills, playbooks, and resources within the same revision. A local checkout is equivalent only after verifying its Git HEAD against the revision above. This bridge does not vendor, mirror, or modify these files.

| Need | Source path |
| --- | --- |
| Independent adversarial review and its reviewer brief | `skills/interrogate/SKILL.md` |
| Review verification (Phase F) / opt-in competing designs | `skills/arena/SKILL.md` |
| Optional independent coverage | `skills/swarm/SKILL.md` |
| Final verification | `skills/principle-prove-it-works/SKILL.md` |
| A named principle | `skills/principle-<name>/SKILL.md` |

Do not turn a missing source into a silently substituted local rewrite. Update pins deliberately after checking compatibility; do not follow floating branches automatically. The shared policy and bridge define the local overrides. Poteto mode and its task/PR playbooks are not dependencies of the default loop.

## Selected Open Pstack techniques

Open Pstack 1.21.0, pinned to revision `faf512125b11f4a30f55c4eaf8a709a890668406` of `ericlitman/open-pstack`, tracks the same Cursor content baseline above. This is a source for narrowly adapted techniques, not a replacement dependency or installed orchestration package.

Source root: https://github.com/ericlitman/open-pstack/tree/faf512125b11f4a30f55c4eaf8a709a890668406/plugins/pstack/skills/

| Technique | Source path | Local owner |
| --- | --- | --- |
| Reusable user-surface proof and recipe upkeep | `create-verification-skill/SKILL.md`; `maintain-verification-skill/SKILL.md` | `building-verification-skills`; requested authoring/maintenance only |
| Measurement validity and noise | `benchmark-checklist/SKILL.md`; `principle-explain-the-number/SKILL.md` | `references/benchmarking.md`; measurement claims only |
| Structural prevention of recurring mistakes | `correct/SKILL.md`; `principle-encode-lessons-in-structure/SKILL.md` | Canonical workflow's recurring-mistake section |
| Test the safety premise beyond symbol search | `blast-radius/SKILL.md` | Existing bounded review brief; no extra arena/reviewer |

These are locally maintained adaptations, not verbatim subtree imports. The upstream MIT notice is retained in [open-pstack-license.txt](open-pstack-license.txt), and the standalone authoring skill carries its own notice and origin record. Do not inherit automatic issue filing, commits/PRs, per-feature fan-out, provider dispatch, setup, or publication. Fixture execution and resource discovery do not prove future agent behavior; live-agent evals need separately approved cases, routes, and session/cost limits.

## Landmines

Pinned revision: `92084b12872103b0f9245c0325ab571df00a574b` of `interfere-inc/landmines` (MIT), an Oxlint plugin. Its rules are restated as language-neutral guidance so they apply without the linter; no code is vendored.

| Rules | Local owner |
| --- | --- |
| `no-test-doubles`, `strict-msw`, `no-fixed-sleep`, `no-unsignaled-poll`, `no-flake-masking`, allowlist ratchet | `testing-practices` "Honest tests"; evidence policy |
| `colocated-tests`, `test-file-names` | `testing-practices` "Test files" |
| `no-comments` | `code-style/references/comments.md` |
| `package-exports` | `code-style` "Imports & Modules" |
| `no-explicit-return-types` | `code-style/references/typescript.md` |

Projects that run Oxlint can adopt the plugin itself; that is a per-project choice, not a dependency of this harness.

## Matt Pocock's composable skills

Pinned revision: `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` of `mattpocock/skills`.

Source root: https://raw.githubusercontent.com/mattpocock/skills/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/

| Technique | Source path |
| --- | --- |
| Decision-tree grilling | `skills/productivity/grilling/SKILL.md`; `docs/productivity/grill-me.md` |
| Verifiable vertical slices | `skills/engineering/to-tickets/SKILL.md` |
| Behavioral TDD at useful seams | `skills/engineering/tdd/SKILL.md` |
| Independent spec/standards review | `skills/engineering/code-review/SKILL.md` |
| Review skepticism, recursion warning, no convergence guarantee | `docs/engineering/code-review.md` |

The current guide explicitly says not to review in a loop until clean. Its review skill excludes dirty state, so the Amp bridge supplies the working-tree snapshot instead. Grilling is opt-in; exhaustive questioning is not the shared policy's default. Do not inherit issue-tracker setup, automatic commits, or the whole skill chain. The pinned repository is newer than overview articles that describe older names and TDD cadence.

## Superpowers

Pinned revision: `22f0b463e7a5e579904dd6211a520321035526f7` of `obra/superpowers` (v7.0.2).

Source root: https://raw.githubusercontent.com/obra/superpowers/22f0b463e7a5e579904dd6211a520321035526f7/

| Technique | Source path |
| --- | --- |
| Consequential questions, proportionate design, opt-out and spikes | `skills/brainstorming/SKILL.md` |
| One task reviewer, separate spec/quality verdicts | `skills/subagent-driven-development/task-reviewer-prompt.md` |
| Scoped fix re-review, deferred minors, finite budget | `skills/subagent-driven-development/references/fix-loop.md` |
| One final fix wave and one scoped recheck | `skills/subagent-driven-development/references/final-review.md` |
| Evidence-backed pushback on reviewer advice | `skills/receiving-code-review/SKILL.md` |
| Fresh, claim-specific verification | `skills/verification-before-completion/SKILL.md` |
| Hypothesis-driven debugging | `skills/systematic-debugging/SKILL.md` |

Current Superpowers combines task spec/quality review in one reviewer; do not attribute an older two-reviewer design to it. Its five-round task-fix cap is deliberately not adopted. Our earlier evidence-backed rejection of wrong findings and keepable MVP-with-deferred-review lane are local adaptations; its explicit spike exception is for disposable experiments. Do not inherit full SDD orchestration, mandatory per-task reviews, or finishing/cleanup commands.

## Amp API authority

- Installed CLI API: `amp plugins show-docs`.
- [Models and subagents](https://ampcode.com/docs/models-and-subagents).
- [Claude subscription and mode selection](https://ampcode.com/docs/the-dial).
- [Plugins and bundled skills](https://ampcode.com/docs/customize/plugins).
- [Runners](https://ampcode.com/docs/cli/runners).

Existing shared `code-style` and `testing-practices` skills remain their own sources of truth. Neither Pistack's generated wrappers nor a complete upstream orchestration package is required.
