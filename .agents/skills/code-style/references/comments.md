# Comments

The default is no comment. Express meaning in code and rationale in the commit message or PR. If code needs prose to be understood, fix the code first: rename, extract, add a type, or restructure. A comment is the last resort, not the first.

## Keep list

Only these comments earn a place. When unsure whether one applies, leave the comment out.

- License or legal headers.
- Non-obvious behavior forced by something we cannot change: an external dependency, platform, browser, OS, vendor API, or protocol. Name what forces it. A surprise in our own code does not qualify; reshape that code instead.
- Doc comments that define a public API contract (exported library or package API), not internal helpers.
- Issue, RFC, or spec links that explain a constraint the code cannot express.
- Tool directives: formatter ignores such as `prettier-ignore`, `SAFETY:` notes on an unavoidable cast or non-null assertion, and lint suppressions allowed by the rules below.
- A single-line `// WARNING:` for a dangerous footgun that keeps recurring, when no rename, type, or restructure can remove it.
- `TODO`/`FIXME` with a concrete follow-up: an issue link or the specific condition that resolves it. No vague `TODO: clean up`.

## Never write

- Narration that restates the code: `// loop over users`, `// return the result`.
- Step labels, section banners, and divider lines.
- Commented-out code. Version control remembers it; delete it.
- Change history: `// changed from X`, `// removed`, `// new:`, `// fixed bug where`. That belongs in the commit message.
- Notes to the reviewer, user, or agent: `// as requested`, `// per discussion`, `// I added this to`.
- Defensive memos: `IMPORTANT`, `do not remove`, `too risky to change`, `fine for now`, `hack`. Treat them as signals, not facts. Read the surrounding code. If a real foreign constraint is behind the memo, state that constraint as a keep-list comment. Otherwise, the code it apologizes for needs fixing, not explaining.
- Long justifications of surprising code we own. A paragraph defending code means the code should change. Do not shorten it into a smaller excuse.
- JSDoc or docstrings that repeat the name, parameters, or types.

## Suppressions

`eslint-disable`, `biome-ignore`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `# noqa`, and similar comments switch off a check. Before adding one, read what the rule protects.

- If the rule catches real bugs or protects type or runtime safety, fix the code instead of suppressing it.
- Keep a suppression only for a style-only or pedantic rule, or a proven false positive. Scope it to one line and the one rule, and give the reason where the tool supports it.
- Prefer `@ts-expect-error` over `@ts-ignore` so the suppression fails once it is no longer needed.

## Scope

- Follow these rules for every comment you add or edit.
- Leave existing comments in code you did not change, unless your change makes them false or the user asked for a comment cleanup.
- Before finishing, reread every comment line your diff adds and delete any that fail the keep list.

## Comment audit

When asked to audit or clean up comments, work only on the named files or, if none are named, the current diff against the base branch.

- Delete comments that fail the keep list. Do not change non-comment code.
- When a deleted comment was hiding a surprise in our own code or an unjustified suppression, name the exact symbol as a refactor target (rename, extract, type, or restructure) in one line. Do not invent targets outside the scope.
- If the user asked for a report only, edit nothing.
- Report the touched files, the number of comments deleted, the refactor targets, and any comments kept with the keep rule each one meets.
