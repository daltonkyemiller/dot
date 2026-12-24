# Upstream sources

The existing `SKILL.md` is the locally maintained Animations on the Web course guide. It is not represented as a verbatim import from Emil's public skills repository.

The following construction references are adapted from https://github.com/emilkowalski/skills at revision `715c1807e08c497cfd1dc4feb450a2a3300ef2a9`:

- `skills/animate/SKILL.md` → `references/building-animations.md`
- `skills/animate/RECIPES.md` → `references/RECIPES.md`
- Original `skills/animate` Git tree: `fe46ac61092a8cf086dce6a907fc98295a600d3d`
- License: MIT; upstream root notice retained in `LICENSE` for the imported material.

Local integration keeps one web-motion entrypoint, removes the upstream greeting/frontmatter from the reference, routes audits to `improve-animations`, and replaces the retired library picker with incumbent-component reuse. Shared workflow/design policy, project tokens, accessibility, and runtime evidence govern examples. No independent-review loop or automatic dependency installation is enabled.

Compare upstream against this baseline before updating; preserve the existing course guide, local integration, companion files, modes, and notices. Installation never fetches or updates skills.
