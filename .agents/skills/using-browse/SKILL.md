---
name: using-browse
description: "Uses OpenCode Browse when a task calls for the user's existing Chrome, tabs, sign-ins, or personal-browser screenshots on their local runner. For isolated feature tests or multiple fresh browser sessions, use browser-use. Not for orb browsers or native apps."
mcpServers:
  browse:
    command: /Users/daltonkyemiller/.local/bin/browse
    args: [mcp]
    includeTools:
      - execute
      - status
      - session_new
      - session_allowlist
      - session_list
      - session_use
      - session_reset
      - session_delete
      - session_adopt
---

# Local Chrome with Browse

Use OpenCode Browse for the user's existing Chrome, tabs, and sign-ins on their local runner. It controls the real profile through a paired extension; a new task tab does not isolate cookies or storage. For isolated testing or multiple fresh browser sessions, load `browser-use` instead. Keep the relay on loopback and use agent-browser by default in Amp-hosted orbs instead of reaching back into the host's Chrome.

## Read the installed driver guide

Before the first browser action, run `browse skill` and follow that installed version's commands, session ownership, allowlists, handoffs, and safety boundaries. This avoids maintaining a second copy of its API guide. Use `browse --help` when a command differs; do not install a different version to fit an old recipe.

Check `browse --version` and `browse status --json`. Use `browse doctor` for a connection problem. An installed binary or reachable relay is not proof of Chrome access: verify the extension is connected and protocol-compatible. If pairing or extension consent is missing, ask the user to finish it in Chrome. Do not approve prompts, weaken security, change relay exposure, or silently fall back to Browser Use or a cloud browser.

## Own the task's session

- In Amp, prefer the Browse MCP tools; their current session is agent-scoped. Outside MCP, use an explicit task-named CLI session and retain its name. Never share a mutable session with another agent accidentally.
- Open task-owned background tabs. To inspect an existing user tab, ask the user to lend it with the Browse toolbar button, then adopt that exact tab. Do not navigate unrelated tabs or bring Chrome to the foreground.
- Set a session origin allowlist before reading untrusted pages or typing secrets. Keep it limited to the task; ask before widening it. Use only local targets for local QA.
- Inspect the current page, act with stable Playwright locators, and verify the expected URL or fresh page state. A successful click is not proof of the intended outcome.
- Leave recording, network capture, and flight recording off unless requested or necessary for agreed evidence. Do not export cookies, credentials, or unrelated user content.
- Reset or delete only the task's own session when finished. Do not run CLI-wide tab cleanup or stop the shared relay.

For an installation smoke test after pairing, use a disposable session on a harmless public page and verify its URL and title:

```bash
browse session new browse-smoke --allow-origin example.com
browse execute --session browse-smoke 'await page.goto("https://example.com"); return { url: page.url(), title: await page.title() }'
browse session delete browse-smoke
```

Report a disconnected extension as blocked, not as a passing browser test. For QA methodology and scoring, load `qa`.
