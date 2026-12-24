---
name: improve-animations
description: "Audits existing motion, finds worthwhile animation opportunities, or reviews a motion-focused diff. Produces evidence-backed findings and optional implementation plans without editing application code. Use for animation audits, 'what could animate here?', or an explicitly requested motion review."
---

# Improve animations

One read-only entrypoint for motion judgment. Follow the shared workflow and design policy through `working-with-evidence`; this skill adds specialist checks, not another delegation or review loop. Project identity, platform conventions, accessibility requirements, and deliberate product decisions take precedence over generic recipes.

## Choose the requested scope

- **Audit:** inspect the requested surface's existing motion and prioritize useful fixes.
- **Opportunities:** find state changes that would genuinely benefit from motion; reject decorative or delaying suggestions.
- **Diff review:** inspect the actual requested baseline and candidate, including relevant dirty/untracked work, changed interactions, and callers. Do not expand into a whole-repository audit.
- **Plan:** turn a selected finding into an actionable handoff using [PLAN-TEMPLATE.md](PLAN-TEMPLATE.md). Keep findings in the conversation unless a durable plan is requested or useful under the shared workflow; do not automatically create a plan directory or index.

Start with the user's actual request, not a greeting-only response. Resolve consequential ambiguity after inspecting the project. A request to audit does not authorize implementation, installs, publishing, or environment changes. If implementation is requested later, leave read-only mode explicitly and use the ordinary implementation workflow with the relevant craft skill. Do not dispatch an executor or reviewer automatically.

For a concrete dropped-frame problem, use `animation-performance` as the read-only diagnostic specialist. Route authorized implementation to `web-animation-design`, with `gestures` or `choreograph` only where needed; use `remove-animations` when the user explicitly requests subtraction. These specialists do not change this entrypoint's read-only contract or add review launches.

## Inspect before judging

Identify the stack and installed animation library version, shared motion tokens, representative components, product personality, input methods, interaction frequency, and actual execution target. Trace state and interruption paths rather than searching for isolated CSS strings alone.

Use [STANDARDS.md](STANDARDS.md) selectively for detailed curves, timing examples, gesture mechanics, performance probes, accessibility, and visual inspection. These are diagnostic references, not universal laws: a duration, easing name, fade-only transition, or layout animation is not by itself a blocker. Verify library/version-dependent performance claims. Never invent a measurement or a feel judgment from source alone.

Inspect these dimensions within the agreed scope:

1. Purpose and frequency: feedback, state indication, spatial continuity, explanation, or rare delight; responsiveness beats decoration.
2. Timing and easing: perceived latency, delays, asymmetric phases, and existing tokens.
3. Physicality: origin, continuity, velocity, drag boundaries, and platform behavior.
4. Interruption: rapid toggles, reversal, dismissal during entry, and gesture cancellation.
5. Performance: actual animated properties, layout/paint cost, runtime scheduling, and relevant device load.
6. Accessibility: reduced motion, keyboard/focus behavior, touch/hover differences, and essential information remaining available.
7. Cohesion: consistency with neighboring components and the product's design system.

Read-only specialist delegation, if justified, follows the parent's shared workflow and task budget; do not invent fan-out quotas or spawn reviewers from this skill.

## Gate additive suggestions

For each opportunity, explain:

- **Frequency:** will repeated exposure or keyboard use make this feel slower? Prefer no or negligible motion on frequently used paths.
- **Purpose:** what specific feedback, spatial relationship, state change, or comprehension problem improves?
- **Speed:** can it remain responsive without blocking input or hiding content?
- **Function:** does it help the task, rather than move data the user is reading or acting on?

Useful seams include missing press feedback, teleporting state changes, trigger-connected panels, abrupt list changes, gesture discontinuities, and rare success/first-run moments. Passing the gate does not mean applying every recipe. Keep only high-confidence suggestions and mention meaningful candidates deliberately rejected. Zero opportunities is a valid result; never fill a quota.

## Findings and handoff

Report material findings in leverage order with location, observed behavior/evidence, impact, smallest fix, and verification needed. Distinguish demonstrated regressions, design judgment, and unverified concerns. For a diff, separate introduced regressions from relevant pre-existing behavior; use the shared blocking/nonblocking/concern classification rather than a separate severity authority.

Prefer removing unnecessary motion, then reducing it, fixing timing/origin, making it interruptible, and addressing measured performance problems before decorative polish. Accessibility is a requirement, not a final cosmetic tier. Reuse project tokens; specify exact proposed values only when grounded in the project or clearly labeled as values to tune.

When a runtime is available and observation is authorized, inspect representative normal, interrupted, repeated, keyboard/touch, and reduced-motion states. Slow-motion playback can help reveal timing and continuity problems. Native gestures need the relevant device/platform, not a substituted web mockup. Report unavailable runtime/vision as a gap. A source audit is not proof that an animation feels right.

End with the most useful next decision or plan, not automatic implementation, approval, commits, or another review pass.
