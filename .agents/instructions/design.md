# One design standard across agents and targets

The explicit brief, approved project design system, and platform conventions govern identity. Preserve them. Impeccable is the shared design process and quality authority, not permission to restyle an incumbent product. Pi, Amp, and T3 use the same selected skill sources and policy.

## Required reading

Before UI/UX design, implementation, polish, or review, read this policy and the target project's applicable instructions, existing PRODUCT.md, DESIGN.md, surface briefs, and canonical components/tokens. Read what exists; inspect the implementation when documentation is missing. Small edits still follow the relevant design guidance without requiring a new design process.

Read `references/source-and-defaults.md` from the installed `designing-interfaces` skill for my craft influences and scoped preferences. Its public-work grounding applies across design work; its new-marketing-page defaults apply only within their stated scope. The historical OMP `ui-ux-implementer.md` is provenance; the shared Designer skill is the maintained playbook. Read the actual bodies of the applicable skills below, not just their names or catalog descriptions.

For delegated design work, the parent must include explicit reading instructions and accessible locations for this policy, `designing-interfaces/SKILL.md`, its `references/source-and-defaults.md`, `impeccable/SKILL.md`, and relevant project design sources. Include the applicable craft/motion skills. If files are unavailable on the child's target, supply their contents or scoped copies in the handoff. A role name, skill list, or inherited conversation is not proof the child received or read them. The child reads the required sources before acting and names the design sources used and material constraints in its handoff.

When delegating design/UI/UX, use **Designer** and load `designing-interfaces`, the single shared standing playbook. Designer must run on **Claude Opus 5.5 with high effort**, using Pi's configured bridge route, Amp's native Claude Code child route, or T3's Claude provider through `delegate_task`. Verify the resolved route where observable; report an unavailable/mismatched route instead of silently using the parent model or another Opus version. Do not force delegation for a small UI change merely to use this role. The implementing child does not launch its own review panel; the parent owns the shared task budget.

## Route narrowly

- Use `impeccable` for frontend design and implementation. Select relevant subcommands: `layout`, `typeset`, `adapt`, `animate`, and `polish` rather than loading every design/motion skill. Finish UI work with its relevant polish checks.
- Use `emil-design-eng` for interaction/component craft; `apple-design` for physical, gesture-driven interfaces, springs, momentum, and Apple-style interaction. Respect native Apple conventions for Mac/iOS work instead of translating web recipes mechanically.
- Use `tactile-design` only when the brief asks for its tactile, layered, quiet look or the project already uses that system. It is an opt-in visual system, not a default restyle; project tokens, typeface, and identity still win.
- Use `web-animation-design` when implementing web motion. Use `animate-text` for an exact text effect; `animation-vocabulary` only to identify an effect's name.
- Use `improve-animations` as the single read-only entrypoint for motion audits, opportunity finding, and explicitly requested motion-diff reviews. Its detailed standards are references, not another orchestration or universal visual policy. Do not turn an audit into implementation without permission.
- Select Emil's additional specialists only for the matching task: `gestures` for web drag/swipe/sheets; `choreograph` for relationships between several animations; `animation-performance` for read-only frame-cost diagnosis; `remove-animations` for explicitly authorized motion subtraction. A complaint about slowness or a request for advice starts with diagnosis, not deletion. These skills do not add review lanes or override motion tokens, accessibility, or deliberate product behavior.
- Use `mobile-native` for mobile-web touch/browser behavior; `pwa` remains authoritative for installed iOS app shells, fixed bars, safe areas, manifests, and service workers. Use `animate-expo` for React Native/Expo motion, not web recipes. Use `write-swift` for Swift implementation with the project's actual compiler, flags, SDK, and deployment target; native UI still follows platform conventions.
- Use `ask-sonner` only when working with Sonner, preserving the project's toast wrapper and tokens. Use `break-ui` for requested worst-case-data stress tests through existing fixtures/previews, not a mandatory dev toggle or general redesign. Inspection does not authorize application edits, production-data writes, or permanent test scaffolding.
- Use `refero-design` only for requested reference research or a concrete unresolved design question. It returns observed patterns and tradeoffs, not another design/implementation workflow. No mandatory screen counts; if the integration is unavailable, disclose the gap and proceed with available project evidence.
- `landing-page-design` is retired. Use Impeccable for marketing surfaces as well as product UI; preserve the brief and project identity rather than imposing fixed fonts, gradients, or a styling framework.
- Host browser/desktop/phone skills are capability-specific. Discover the actual tool/session before loading or promising them; do not install Mac integrations inside Linux simply to make catalogs look identical.

When instructions conflict, state and follow this precedence: explicit brief and project/platform contracts, this routing policy, Impeccable quality guidance, then selected specialist advice. Update adopted upstream skills only as deliberate, provenance-preserving changes within the authorized scope.

## Validate the result, not just the source

Inspect actual renders of affected states on the appropriate platform. Exercise relevant responsive, focus/keyboard, reduced-motion and interaction states where affected. Use native accessibility/preview/test tools for native UI. Compare with the project's identity and the user's goal, not a generic template. Follow the evidence policy for directly reviewable captures and honest limitations. Taste and intent may still require human judgment.
