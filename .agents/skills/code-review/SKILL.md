---
name: code-review
description: Review local or recent GitHub changes with Hunk's live session protocol and optionally generate a component-backed MDX report. Use when the user invokes /code-review, asks for an interactive review, asks to review an organization or account over a time range, or wants a visual review artifact.
---

# Code Review with Hunk

Use Hunk as the review surface. Let the user own the interactive TUI; inspect and annotate an already-open review with `hunk session *` commands.

## Live review workflow

1. Verify Hunk and load its version-matched machine guidance completely:

   ```bash
   hunk --version
   hunk skill path
   ```

   Read the file returned by `hunk skill path` before using the session API. Treat it as authoritative when its commands differ from this skill.

2. Find the user's live review:

   ```bash
   hunk session list --json
   hunk session get --repo . --json
   ```

   Do not launch `hunk diff`, `hunk show`, or another interactive command yourself. If no matching session exists, ask the user to run the appropriate command in their terminal and keep it open:

   ```bash
   hunk diff --watch
   hunk show <ref>
   gh pr diff <number> --repo <owner/repo> | hunk pager
   ```

3. Inspect structure before requesting patch text:

   ```bash
   hunk session review --repo . --json
   hunk session review --repo . --include-patch --json
   ```

   Use `--include-patch` only for files that need close inspection. Also inspect relevant source, tests, and repository guidance directly when the diff lacks enough context.

4. Review for correctness first: regressions, unsafe state transitions, missing validation, security boundaries, concurrency, data loss, compatibility, and missing tests. Report concrete findings with file and line references. Avoid style-only findings unless they hide a defect.

5. Put confirmed findings into Hunk. Navigate to the affected code before adding notes; batch multiple notes when possible:

   ```bash
   hunk session navigate --repo . --file <path> --new-line <line>
   hunk session comment add --repo . --file <path> --new-line <line> --summary <text> --rationale <text>
   hunk session comment apply --repo . --stdin
   ```

   Keep each comment focused on one actionable issue. Use `--focus` sparingly. Never clear user comments unless explicitly asked.

6. Finish with findings ordered by severity, then open questions and a short summary. Say explicitly when no findings remain and mention any testing gaps.

## GitHub period report

When the user requests an owner/account and time range, generate the MDX inventory first:

```bash
.agents/skills/code-review/scripts/github-code-review.sh [scope] [period...]
mdx-preview components list <report-directory>
```

Use `gh` as the source of truth. If `gh auth status` fails, stop and ask the user to authenticate. The generator defaults to `past week` and writes a timestamped `index.mdx` under `${CODE_REVIEW_DIR:-$HOME/Documents/code-reviews}`.

Replace every `_Agent:` placeholder. Lead with the most important conclusion; group work by repository and theme; include authored PRs, commits, direct branch work, important risks, and coverage caveats. Inspect significant changes with:

```bash
gh pr view <number> --repo <owner/repo> --json title,url,author,mergedAt,changedFiles,additions,deletions,files,reviews
gh pr diff <number> --repo <owner/repo>
```

Use normal GitHub URLs in the artifact. Provide Hunk commands as review targets: `hunk show <sha>` in a local checkout for commits, and `gh pr diff <number> --repo <owner/repo> | hunk pager` for pull requests. Do not invent Hunk URL schemes.

Use only components returned by `mdx-preview components list`. Retain `TableOfContents` for five or more main sections. Use `Callout` for consequential risks and at most one focused relationship visualization when multiple repositories or trust boundaries genuinely benefit from it.

Build without publishing private material:

```bash
mdx-preview build <report-directory> --out <output-directory>/dist/<report-slug>
```

Publish only when explicitly requested. Finish by returning the exact `index.mdx` path and static build directory.
