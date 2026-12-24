# dot

Personal dotfiles for macOS and Linux machines.

## Bootstrap a new machine

```sh
git clone --recurse-submodules git@github.com:daltonkyemiller/dot.git ~/dev/dot
cd ~/dev/dot
./bootstrap --packages --force
```

The bootstrap script:

- installs the shell, editor, GitHub CLI, and Neovim prerequisites;
- installs Oh My Zsh plus the tracked Zsh plugins and links `~/.zshrc`;
- links the tracked Nushell and Starship configurations and enables the Starship prompt;
- preserves credentials, sessions, unknown skills, and tool-owned integrations;
- initializes the `nvim` submodule and links it to `~/.config/nvim`;
- installs or updates [Bob](https://github.com/MordechaiHadad/bob), installs
  the Tree-sitter CLI, and selects stable Neovim while preserving a working
  existing Neovim if the update fails;
- installs LazyGit and Lazydocker;
- links the tracked LazyGit and Lazydocker themes into the XDG config directory;
- links Herdr, Sesh, and the Switchboard agent-command configuration into the XDG config directory;
- installs Herdr and Gum, then clones and links the tracked Sesh and Switchboard Herdr plugins;
- offers GitHub CLI authentication when needed;
- clones `~/dev/mdx-preview.nvim`, required by the Neovim MDX preview plugin;
- clones `~/dev/switchboard`, installs its Linux CLI release, and loads its
  Neovim companion plugin;
- restores the locked Lazy.nvim plugin set headlessly.

Use `--auth` to require the GitHub CLI login flow rather than being prompted.
The script never changes your login shell; run `chsh -s "$(command -v nu)"`
separately if desired.

Existing shell and Neovim config files are protected by default. Pass
`--force` to create timestamped backups and replace them with dotfile symlinks.

Machine-specific shell settings stay in `~/.zshrc.local` or Nushell's
platform-specific `autoload` directory. Keep Zsh variables that must exist in
non-interactive shells in `~/.zshenv`.

## macOS window-manager keymaps

`.aerospace.toml` follows `dinky/dinky.toml`: `Option+H/J/K/L` focuses windows,
`Option+Shift+H/J/K/L` moves them, and `Option+Ctrl+H/J/K/L` resizes by 50 points.
`Option+1–9` selects a workspace; adding Shift moves the window there.
`Ctrl+Left/Right` selects the previous/next workspace.
`Option+F` or `Option+Return` toggles fullscreen, `Option+Shift+F` toggles floating,
and `Option+M` toggles tiles/accordion. `Option+Ctrl+1–3` focuses a monitor;
`Option+Shift+N` moves the window to the next monitor.

Enter service mode with `Option+Shift+;`: `B` balances sizes, `R` resets the
layout, `F` toggles floating, and `Option+Shift+H/J/K/L` joins containers.
Escape reloads the config and returns to main mode.

AeroSpace retains its monitor-local numbered workspace helper (including
following windows moved to numbered workspaces) and the T3 prompt-editor
shortcut. It does not change Dinky's native Space setup.
With AeroSpace running, apply changes using `aerospace reload-config`.

### OmniWM

`omniwm/settings.toml` uses the same Option-based focus, move, workspace,
fullscreen (`Option+F`), and floating shortcuts. `Ctrl+Left/Right` steps through
workspaces. `Option+Ctrl+H/J/K/L` uses OmniWM's native Dwindle grow/shrink
actions, not Dinky's fixed 50-point increments. `Option+Minus/Equal` uses
Dwindle's focused-window shrink/grow actions, also proportional rather than
50-point steps; Niri retains its size-cycle and secondary-span shortcuts.

Workspaces 1–5 use Dwindle with equal splits. Workspaces 6–10 and their
monitor assignments stay intact for the multi-display setup. Inner gaps are
10 points; outer gaps are 20 points at the sides and bottom. The outer top gap
is 35 points from the screen edge, matching Dinky's 5-point gap below the
current 30-point main-display menu bar. Niri starts columns at 49% width and
does not add inner gaps at the screen edges.

The focused border matches Dinky's 2-point `#e1e3e4` border. OmniWM has no
inactive-window border color. System Settings and Nightstation QA/dev builds
float explicitly; OmniWM also floats windows without an enabled fullscreen
button through its built-in window heuristics.

`Option+Shift+H/J/K/L` uses Move Container: in Dwindle it moves/swaps the
whole tile in that direction, rather than joining a neighbor as a tab or
extracting one. Existing tabbed groups move together. These actions stop at
workspace edges instead of moving to another monitor. In Niri, H/L moves
whole columns; the Up/Down container actions are Dwindle-only.

`Option+M` switches Dwindle/Niri rather than tiles/accordion. `Option+Slash`
toggles a Dwindle split; `Option+Comma/Period` cycles sizes. Column tabbing is
`Option+T`, avoiding the old duplicate `Option+Comma` assignment.
`Option+Shift+B` still balances sizes.

OmniWM has one shortcut per action, so fullscreen uses `Option+F` rather than
the additional `Option+Return` alias. Its native hotkeys have no Dinky service
mode, accordion layout, numbered-monitor focus, or next-monitor window move.
Existing `Ctrl+Option+1–9` column selection and `Ctrl+Cmd+Tab` / `Ctrl+Cmd+Grave`
monitor navigation remain unchanged.

OmniWM's virtual workspaces cannot reproduce Dinky's native Spaces or its
per-workspace untiled Sill/Sunshine iPad overrides. Its fullscreen behavior
also differs from Dinky's `fullscreen-width = 0.5`; lone-window `fill` uses
OmniWM's fullscreen frame and skips outer gaps. Animations remain enabled at
OmniWM's default speed, not an exact copy of Dinky's 150 ms duration.

This config targets stable OmniWM 0.7.6 (schema 4), not unreleased schema 5
settings shown in the website docs. Preparing the config does not launch
OmniWM or enable it at login. Settings
[live-reload on save](https://omniwm.app/config/configuration/) when it is running.

## Rex pane navigation

`rex/init.lua` binds `Cmd+H/J/K/L` to focus the left, lower, upper, or right
pane, respectively. Reassign Rex's Hide menu shortcut in macOS App Shortcuts
to free `Cmd+H` for navigation. `Ctrl+A` followed by `v` splits right;
followed by `s` splits down. Apply configuration changes with `rex config reload`.

### Save and restore workspaces

On macOS, bootstrap installs `rex-save` and `rex-restore` into `~/.local/bin`.
They are executable Python 3 commands, so zsh needs no functions or plugins.
To install them separately from this checkout:

```sh
ln -s "$PWD/rex/session-snapshot.py" ~/.local/bin/rex-save
ln -s "$PWD/rex/session-snapshot.py" ~/.local/bin/rex-restore
```

Run `rex-save` before restarting the Rex server. After starting the server again,
run `rex-restore`. The snapshot lives at
`${XDG_STATE_HOME:-$HOME/.local/state}/rex/sessions.json`, outside the checkout
and temporary directories. Each successful save replaces the previous snapshot
atomically; a failed save leaves it intact. Saves are manual, not automatic.

The commands always target this Mac's local Rex server, regardless of inherited
`REX_SERVER`. They save session, tab, and pane names, nested splits and ratios,
floating-pane bounds, and terminal working directories. Restore opens fresh
login shells; it does not restore programs, agent conversations, scrollback,
shell variables, or focus/zoom state. Non-terminal panes fail the save rather
than silently disappearing from the snapshot. Missing directories fail restore
before any sessions are created.

Restore is additive: existing sessions are never replaced or closed. Running
it twice creates two copies. If creation fails, it removes only the incomplete
sessions created by that restore. The commands do not restart the server.

Use `--file /path/to/snapshot.json` on either command for a separate backup.
Use `rex-save --session SESSION_ID` to save just one session rather than all
local sessions. Both commands support `--help`.

### Agent conversation forks

`Ctrl+A` followed by `Shift+V` forks the focused agent's conversation into a
right split; `Ctrl+A` followed by `Shift+S` forks into a split below.
The parent continues running. Both panes share the working directory and files;
this does not create a Git worktree. A fork includes saved conversation history,
not necessarily the parent's in-flight output.

The macOS resolver in `rex/fork-agent.py` requires Python 3 and `lsof`. Keep the
whole `rex/` directory linked at `~/.config/rex`, not just `init.lua`.
It identifies omp through its terminal breadcrumb and an open transcript or
session ownership lock, Claude through its PID-linked session record, and Codex
through a SessionStart record plus its owned conversation lock.
Missing, stale, or ambiguous identities fail
without choosing the newest conversation in the project.

Codex needs this additional command hook under `hooks.SessionStart[].hooks[]`
in `~/.codex/hooks.json`, alongside any existing hooks:

```json
{
  "type": "command",
  "command": "python3 \"${XDG_CONFIG_HOME:-$HOME/.config}/rex/fork-agent.py\" --record-codex",
  "timeout": 5
}
```

Review and trust it in Codex's `/hooks` screen. Codex runs SessionStart when the
first prompt is submitted, so a newly opened or resumed conversation may need
one prompt before it can be forked. Identity records live in
`~/.cache/rex-agent-forks/` and are checked against the process's start time,
Rex pane, and conversation lock. Remote agent-server connections are not
supported by these shortcuts.

Run the session-identity regression checks with
`PYTHONDONTWRITEBYTECODE=1 python3 rex/test-fork-agent.py`.

### MCP shell wrappers on macOS

Interactive zsh wrappers used by background MCP servers must disable job
control at invocation by adding `+m` before the existing shell arguments:

```json
["+m", "-lic", "<existing server command>"]
```

The `visor-test-logs` and `visor-prod-logs` MCP entries use this form. It preserves login/interactive startup
and token environment setup while preventing the shell from taking omp's
terminal foreground process group. Without it, fork/resume startup can fail
with a stdin `EIO` and SIGHUP.
