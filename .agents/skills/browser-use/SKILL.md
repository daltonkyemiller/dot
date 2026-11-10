---
name: browser-use
description: "Uses Browser Use for isolated local browser testing, fresh profiles, and multiple concurrent browser sessions, or when explicitly requested. For the user's existing Chrome tabs and sign-ins, use using-browse."
homepage: https://browser-use.com
metadata:
  {
    "openclaw":
      {
        "requires": { "bins": ["browser-use"] },
        "install":
          [
            {
              "id": "uv",
              "kind": "uv",
              "package": "browser-use",
              "bins": ["browser-use"],
              "label": "Install Browser Use CLI (uv)",
            },
          ],
      },
  }
---

# Browser Use

Use Browser Use for isolated local testing and multiple fresh browser sessions; the user does not need to name the tool. Use OpenCode Browse (`using-browse`) when the task calls for the user's existing Chrome, tabs, or sign-ins. A missing Browse connection is not permission to replace a requested personal-browser workflow with a clean session.

Direct browser control via CDP. For task-specific edits, use `agent-workspace/agent_helpers.py`. For setup, install, or connection problems, read https://github.com/browser-use/browser-harness/blob/main/install.md.

The CLI below attaches to running Chrome by default; it is not the isolation route. In the Python SDK 1.x, `Browser()` instead starts a cloud browser. Use `Browser('chromium')` for a fresh local browser; `Browser('chrome')` attaches to the user's running Chrome and is only for an explicitly requested Browser Use personal-browser workflow.

## Isolated local testing

Use the installed `browser_use.Browser('chromium')` SDK with one Browser object per independent session. Each starts a local Chrome/Chromium instance with its own temporary profile; three tabs or three named daemons attached to the same personal Chrome are not three isolated sessions. Do not copy the user's profile, cookies, or sign-ins into test browsers unless requested.

`await browser.start()` returns that browser's harness environment. Pass it to each session's helper subprocess, rather than changing the parent process's shared environment or falling back to the default daemon. Use headless mode for unattended tests unless the task needs visible windows. Stop each browser with `await browser.stop()` in cleanup; leave the user's Chrome and other tasks' browsers alone.

Check the installed SDK and executable availability before starting. A missing local browser is a setup gap, not permission to provision cloud browsers, add credentials, or attach to personal Chrome. Local isolated sessions do not require a cloud account or model call.

## When Not to Use

A basic fetch of public information needs no browser. If a plain HTTP request can read it — a public page, an API, docs — use `curl` or your fetch tool, and leave the browser alone. Use a browser when interaction or rendering is required, choosing personal Chrome versus isolated testing from the task.

Domain skills are off by default. Set `BH_DOMAIN_SKILLS=1` to enable them; see the bottom section.

**If `BH_DOMAIN_SKILLS=1` and the task is site-specific, read every file in the matching `$BH_AGENT_WORKSPACE/domain-skills/<site>/` directory before inventing an approach.**

## Usage

```bash
browser-use <<'PY'
print(page_info())
PY
```

- Invoke as `browser-use`. Use heredocs for multi-line commands.
- Helpers are pre-imported. `run.py` calls `ensure_daemon()` before `exec`.
- First navigation for a task is `new_tab(url)`, not `goto_url(url)`. The daemon
  preserves the attached tab across separate CLI invocations, so do not call
  `new_tab()` again in every script.
- Keep one working tab per task/site. Before opening another, inspect
  `current_tab()` and `list_tabs()` and use `switch_tab()` to reuse a matching
  tab. Do not leave duplicate tabs on the same URL or close tabs you did not
  create.
- At task completion, close tabs created for the task that are no longer needed.
  Keep a tab open if the user needs to see it, it is needed for a known follow-up,
  or closing it could discard unsaved work or other important state.
- `new_tab()` and `switch_tab()` attach and move the horse marker without
  changing Chrome's visible tab. Screenshots and normal CDP input work in the
  background. Never call `activate_tab(target)` automatically: it brings Chrome
  to the foreground. Call it only when the user explicitly asks to see or
  visibly switch to that tab. Do not pair `switch_tab()` with `activate_tab()`.
- A local daemon is a connection to the whole Chrome instance, not to one site,
  task, card, or agent. Omit `BU_NAME` and reuse the default daemon for normal
  sequential local work across websites, tabs, screenshots, and Codex turns.
  Do not invent per-job names such as `gmail1375` or `slack1371`: every new
  local daemon opens another browser-level CDP connection and Chrome may show
  another Allow prompt.
- Set `BH_TAB_MARKER=0` before starting the daemon to leave page titles unchanged.
  The horse marker remains enabled by default.
- A timeout or page that pauses while hidden is not permission to foreground
  Chrome. Keep using background CDP operations. For a focus-gated page,
  temporarily call `cdp("Emulation.setFocusEmulationEnabled", enabled=True)`,
  perform and verify the operation, then disable it in a `finally` block. If
  background control still cannot work, report that limitation instead of
  activating the tab. Do not invent a `Runtime.evaluate` scroll replacement or
  a cross-frame JS walker.
- The normal local flow attaches to the running Chrome/Chromium CDP endpoint. No browser ids or local profile selection.

## Local Chrome

The default daemon can keep many tabs and visit many sites; browser-use has
no per-site, screenshot, or result-count limit that requires a new daemon.
Chrome memory and page complexity are the practical limits. Reuse matching tabs
with `list_tabs()` and `switch_tab()`.

One daemon has one mutable attached/current tab. Many agents can share it when
their browser operations are serialized: treat local Chrome as one shared
browser lane while non-browser work continues in parallel. Sequential tab
switching, input, and screenshot capture are safe. Do not create another local
daemon merely because several agents exist.

Two agents that switch tabs and act simultaneously can race, causing one to act
on or capture the other's tab. For independent local testing, use separate
SDK-owned browsers as described above. A named daemon attached to personal
Chrome creates another controller in the same profile, not another isolated
browser; it is not the multi-session testing route.

If the default daemon becomes stale, use its built-in reattachment/recovery
first. A command timeout, truncated output, site change, closed tab, or new task
is not a reason to create another daemon. Run `browser-use --doctor` and
restart or replace the default daemon only when it is actually dead or cannot
recover.

If the daemon cannot connect, run diagnostics:

```bash
browser-use --doctor
```

If Chrome is not running at all, the harness launches it automatically and retries.

If Chrome is running but remote debugging is not enabled, the harness opens:

```text
chrome://inspect/#remote-debugging
```

On macOS, when local Chrome asks for remote-debugging permission, keep the
original browser command running and call `mac-approve` in another shell/tool
call. Preserve the exact daemon name: if the waiting command used
`BU_NAME=r7k2`, run:

```text
BU_NAME=r7k2 browser-use mac-approve
```

For the default daemon, omit the `BU_NAME` prefix. The original command resumes
when the helper returns `ready`; do not rerun it. If the helper reports
`accessibility-required`, ask the user once to grant the app launching
browser-use (for example Terminal, iTerm, or Codex) access in System
Settings > Privacy & Security > Accessibility, then call `mac-approve` once
again. This is only for local Chrome; do not call it for `BU_CDP_URL`,
`BU_CDP_WS`, or Browser Use Cloud.

When the shell tool can yield a still-running process, use a short 3-5 second
initial yield for the first local command, not a 30-second wait. If the command
yields with the Allow hint, leave that exact process running, immediately call
`browser-use mac-approve` in a second tool call, then resume or poll the
original process. With a named daemon, preserve its exact `BU_NAME` for the
helper. Never start the browser command again. If the user clicks Allow first,
the same handshake completes and the original command returning successfully
is the agent's feedback; `mac-approve` also returns `ready` when the daemon is
already connected.

`mac-approve` is macOS-only. On Linux or Windows, keep the original browser
command running and ask the user to click Allow if Chrome presents the approval
dialog. Their click completes the same handshake, so resume or poll the original
process for success; do not rerun it or create a replacement daemon. If that
Chrome build presents no approval dialog, the original command simply connects.

## Remote Browsers

Use Browser Use Cloud only when the user chooses cloud execution. Headless or parallel testing alone does not justify it; use isolated local browsers instead. Cloud credentials being available does not authorize starting a billed session or transferring personal browser state.

Remote browsers require Browser Use Cloud authentication. Check
`browser-use auth status` before depending on them. `browser-use auth
login` stores authentication for later processes, so an API key does not need to
be passed to every agent process. Missing authentication is a blocker for a
requested cloud workflow, not permission to switch to the user's personal
Chrome or initiate account setup.

Authenticate once:

```bash
browser-use auth login
```

Or import a key safely:

```bash
printf '%s' "$BROWSER_USE_API_KEY" | browser-use auth login --api-key-stdin
```

Pick a short made-up name; `r7k2` below is just a placeholder:

```bash
browser-use <<'PY'
start_remote_daemon("r7k2")
PY

BU_NAME=r7k2 browser-use <<'PY'
new_tab("https://example.com")
print(page_info())
PY
```

When the task is done and a cloud browser is still running, ask directly: "Should I close this browser now?" If yes, run `stop_remote_daemon(name)`. Remote daemons bill until they stop or time out.

Do not start a remote daemon and then keep using the default daemon. Use the same name for `BU_NAME`.

Cloud profile cookie sync reference: https://github.com/browser-use/browser-harness/blob/main/interaction-skills/profile-sync.md.

## Page Workflow

- Prefer to find elements with the accessibility tree, not screenshots: `cdp("Accessibility.getFullAXTree")["nodes"]` has every element's role, name, and `backendDOMNodeId` — filter in Python before printing (it is thousands of nodes). Coordinates: `q = cdp("DOM.getBoxModel", backendNodeId=n)["model"]["content"]; x, y = sum(q[0::2])/4, sum(q[1::2])/4` (viewport px, ready for `click_at_xy`; negative/oversized means scroll first).
- Clicking: AX node -> box center -> `click_at_xy(x, y)` -> verify with a targeted `js(...)`/`page_info()` check.
- Fall back to raw HTML via `js(...)` only when the AX tree lacks the element (canvas, exotic widgets); screenshot when layout or imagery matters.
- After navigation, call `wait_for_load()`.
- If the current tab is stale or internal, call `ensure_real_tab()`.
- Use `js(...)` for DOM inspection or extraction when coordinates are the wrong tool.
- When entering unusually long text, avoid slow per-character typing: find a faster page-appropriate input method, then verify the page kept the exact value.
- Login walls: stop and ask. Exception: use available SSO automatically when Chrome is already signed in; still stop for passwords, MFA, consent, or ambiguous account choice.
- Raw CDP is available with `cdp("Domain.method", ...)`.
  Pass CDP parameters as keywords: `cdp("Input.insertText", text="hello")`.
  The second positional argument is a session ID, not a parameters dictionary.
  When targeting an explicit session, use `session_id="..."` alongside the keywords.

## Recordings and Videos

Fresh installs do not record. Users can enable local background traces:

```bash
browser-use recordings enable
browser-use recordings disable
browser-use recordings
```

`BH_RECORD=1` or `BH_RECORD=0` overrides the preference for one process. Any
natural nudge to “record,” “show,” “demo,” or “make a video” opts in that task;
significant work alone does not.

Before browser work, call `start_recording(name, title=...)`, retain its exact
returned directory, and call `stop_recording()` after verifying the result.
Never replace that path with `recordings --latest`. For a request made after
the task, use:

```bash
browser-use recordings --latest
```

Use it only if timestamps and pages match; otherwise say the work was not
captured. Never reenact a completed task. For a video, follow
[make-video.md](https://github.com/browser-use/browser-harness/blob/main/interaction-skills/make-video.md).
If sub-agents are available, they may handle post-production from the exact
recording path while the main agent returns the task result.

## Interaction Skills

If you get stuck on a browser mechanic, check https://github.com/browser-use/browser-harness/tree/main/interaction-skills.

- connection.md
- cookies.md
- cross-origin-iframes.md
- dialogs.md
- downloads.md
- drag-and-drop.md
- dropdowns.md
- iframes.md
- make-video.md
- network-requests.md
- print-as-pdf.md
- profile-sync.md
- screenshots.md
- scrolling.md
- shadow-dom.md
- tabs.md
- uploads.md
- viewport.md

## Design Constraints

- Coordinate clicks default. CDP mouse events pass through iframes/shadow/cross-origin at the compositor level.
- Keep the connection model simple: use the default daemon, `BU_NAME`, `BU_CDP_URL`, `BU_CDP_WS`, or `start_remote_daemon(...)`.
- Trusted orchestrators can set `BH_OPEN_LIVE_URL=0` while provisioning a Cloud
  daemon to keep its interactive live-view URL from being printed or opened.
  The URL is still created and returned by `start_remote_daemon()`; callers must
  avoid logging or serializing that returned field.
- Trusted orchestrators that already provisioned an exact named daemon can set
  `BH_REQUIRE_EXISTING_DAEMON=1`. Each CLI call then health-checks and reuses
  that daemon or fails closed; it never auto-starts or discovers another Chrome.
- Core helpers stay short. Put task-specific helper additions in `$BH_AGENT_WORKSPACE/agent_helpers.py`.

## Gotchas

- `chrome://inspect/#remote-debugging` must be enabled for local Chrome control.
- On macOS, if local Chrome shows an "Allow remote debugging?" popup, call `mac-approve` once with the same `BU_NAME` while the original browser command waits. Do not poll or rerun the browser command; remote and cloud browsers do not use this helper.
- Omnibox popups are not real work tabs.
- CDP target order is not Chrome's visible tab-strip order.
- `BU_CDP_URL` is an HTTP DevTools endpoint; the daemon resolves it to WebSocket.
- Ask before leaving cloud browsers running; stop them with `stop_remote_daemon(name)` or `PATCH /browsers/{id} {"action":"stop"}`.

## Domain Skills

Only applies when `BH_DOMAIN_SKILLS=1`. Otherwise ignore domain skills.

When enabled, search `$BH_AGENT_WORKSPACE/domain-skills/<host>/` before inventing an approach. `goto_url(...)` returns up to 10 skill filenames for the navigated host.
