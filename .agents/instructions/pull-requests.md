# Pull request descriptions

Use this structure whenever you write or rewrite a pull request description. Read the current description first and keep other people's edits.

1. **Summary.** No heading. Open with one or two short paragraphs: what changed at a high level, why, and what a reviewer must know, such as a behavior change, risk, migration, or follow-up. Lead with the outcome, not the process.
2. **Verification.** A `## Verification` section showing that the change works the way it was described and requested: screenshots, recordings, and visualizations from the evidence you already produced, each labeled with the state or scenario it shows. For nonvisual work, show the executed checks and their results instead. Never imply proof you do not have; name checks that did not run.
3. **Details.** Everything else goes in one collapsed block: the full breakdown of changes, design decisions, tradeoffs, test coverage, and remaining work. Leave a blank line after `<summary>` so the Markdown inside renders:

```markdown
<details>
<summary>Details</summary>

...full writeup...

</details>
```

Embed media at URLs every reviewer can open, such as files attached through GitHub or committed to the repository. Never use local paths, Amp thread or artifact URLs, or private links. When media cannot be hosted that way, say so in Verification and describe what was checked.
