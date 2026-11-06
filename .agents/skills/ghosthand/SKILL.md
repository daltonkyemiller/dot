---
name: ghosthand
description: >
  Operates a physical iPhone connected to the Mac with the installed Ghosthand CLI,
  including screenshots, input, and authorized file/photo transfer. Use when asked to
  control the actual device or explicitly use Ghosthand, not for general iPhone advice,
  app development, simulator work, or a mere mention of a phone or phone app.
---

# ghosthand

Confirm the intended physical device and authorized action. A host phone is not a simulator, web preview, or Fleet guest; never substitute targets silently. Capture and transfer only task-relevant data, keeping private messages, contacts, photos, passcodes, and screenshots out of logs and shared artifacts.

Before the first ghosthand command in a session, run:

```bash
ghosthand --help # NEVER pipe to head/tail, read the full output
```

The help output is the full agent manual: leases, coordinates, the screenshot feedback loop, and what to do on each error. Read `ghosthand <command> --help` before using a command for the first time.

If `ghosthand` is not on PATH, check the already-installed `~/Applications/Ghosthand.app/Contents/MacOS/ghosthand`. If neither is available, report the missing capability. Do not download a floating package, install software, upgrade, or start account/subscription setup as a workaround.

## Phone tips

- **Least access, explicit consent.** Do not grant or expand camera, microphone, photos, contacts, notifications, location, tracking, or other app/system permissions without explicit authorization for that permission and scope. Explain a blocking prompt and ask; prefer limited/selected or one-time access when sufficient. A task request or existing device connection is not blanket permission. Do not change permissions unrelated to the task.
- Permission approval does not authorize purchases, unrelated account linking, publishing, follows, messages, or disabling security.
- Open apps with `key` cmd+space, `type` the app name, `key` enter (works from any app). Faster than swiping Home Screen pages. If the app did not open, tap its icon in the results.
- If a button appears to ignore a tap, inspect fresh state before deciding whether it is safe to retry. Never repeat a potentially completed send, purchase, delete, or other non-idempotent action based only on a missing visual response.
- Never repeat an input after a timeout or an error that says it was sent. Look at the screen first.

## CLI rules

- Always `acquire` a lease with `--reason "<task>"` first, pass `-l <id>` to every command, and `release` it when done.
- Never retry a passcode or repeat input after a verification timeout. Take a screenshot first.
- Screen dimmed but no dialog in the screenshot: run `screenshot -l <id> --native -o real.png` (a real iOS screenshot that shows hidden system dialogs, deleted from Photos after reading) and tap at the coordinates in it. A button that ignores `tap` may also take `hold x y --duration 400`.
- Long press (context menus): `hold x y`. Move an item after a long press: `hold-drag` (read its `--help`).
- Photos, files and apps go over USB without the screen: `photo pull`, `file pull`, `file push`, `app list`, `info`, `logs`. Read each `--help` first.
- If a dialog does not respond or is invisible to capture, inspect the supported native screenshot first, then report the blocker. Do not lock/unlock as a permission bypass. Lock/unlock recovery requires explicit authorization; prefer the user unlocking the device themselves. If an authorized secure passcode channel exists, follow the installed command help, never expose the value in arguments/logs/chat, and never retry a failed passcode.
- Preserve the user's requested lock state; do not leave an otherwise locked phone unlocked by default. Never lock the device merely for cleanup or ask for a passcode in chat.
- Ghosthand's Mac setup window is user-only.
- `login-required` or `subscription-required` from acquire: report the blocker and let the user decide whether to complete setup. Open `ghosthand setup` only when requested. All Ghosthand window actions are user-only; never complete setup, login, or a subscription for the user, and never retry in a loop.
