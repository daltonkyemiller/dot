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
- installs the shared Pi/Amp skill catalog and agent instructions;
- links the personal Amp harness and the tracked Pi configuration when Pi is installed;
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

## Personal agent harness: Pi + Amp

Dotfiles is the editable source. Native Pi and Amp adapters consume the same
workflow, evidence, design, and Designer playbooks. OMP, standalone Codex,
OpenCode, and Claude configuration remains legacy/inactive in bootstrap;
their sessions, credentials, and tool-owned caches are not removed.

| Responsibility | Canonical source |
| --- | --- |
| Global entrypoint | `AGENTS.md` and `.agents/instructions/always.md` |
| MVP / Standard / Rigorous | `.agents/instructions/review-workflow.md` |
| Evidence and target boundaries | `.agents/instructions/evidence.md` |
| UI/UX precedence | `.agents/instructions/design.md` |
| Working procedure | `.agents/skills/working-with-evidence` |
| Designer standing instructions | `.agents/skills/designing-interfaces` |
| Role model preferences | `pi/settings.json` |
| Skill ownership and profiles | `.agents/skill-catalog.json` |
| All personally managed skill contents | `.agents/skills/<name>/` |
| Vendored skill origins and imported revisions | Each adopted skill's `UPSTREAM.md` |

### Install locally

```sh
./.agents/install --dry-run
./.agents/install-skills --dry-run
./.agents/install
./.agents/install-skills
./amp/install
./pi/install --skip-update
```

Pi must already be installed. Omit `--skip-update` to run its existing package
update step deliberately. The shared skill installer is local-only: it never
fetches, updates, or modifies sources. Dry runs never write.

Instructions link into `~/.agents`; the native installers link `AGENTS.md`
into `~/.pi/agent` and `~/.config/amp`. Pi reads the explicit fallback instructions
rather than relying on nested `@` imports. Both agents discover shared skills in
`~/.agents/skills`. Authored and vendored skills both link directly to
`.agents/skills/<name>/`; there is no separate upstream cache or generated
per-agent catalog. Identical old copies are backed up before
migration; changed conflicts refuse unless `--force` backs them up. Unknown and
tool-owned skills and old Claude catalogs are reported and preserved, not pruned.

### Manage skills in one directory

Create or edit `.agents/skills/<name>/SKILL.md` and keep its scripts, references,
assets, and notices alongside it. New skill directories are discovered without
adding a second selection list. File modes live in the source tree, not overlays.

Adopted upstream skills are editable vendored contents, not immutable caches.
Their `UPSTREAM.md` records the repository, imported revision and original import
integrity. That identifies a baseline, not a promise that later local edits match
upstream. Updates are deliberate: compare the baseline and requested upstream
revision, preserve intentional local changes, companion files, modes and notices,
validate, and update the origin record. Git records the actual skill contents.
There is no Rulesync dependency or automatic update service. Keep license files
intact and consult upstream licensing before redistribution.

Run `./.agents/install-skills` after adding a skill, then refresh agent discovery.
Existing links already expose edits to their canonical source. The design audit
retired `landing-page-design`; Impeccable owns general design and `refero-design`
is a focused reference-research specialist, not another implementation workflow.
Fleet remains owned by its installer, verified against its receipt; do not create
an independently edited copy in dotfiles. Ghosthand's manually imported guidance
and the personal domain-deployment skill now live here with provenance and
installed aliases. Both are host-only, excluded from portable releases.

`find-docs` is the single documentation-lookup entrypoint, with the former
Context7 helper bundled inside it. The shared workflow owns ordinary reviews;
`code-review` remains the Hunk-specific specialist. Standalone `review`,
`find-skills`, and `estimate` skills are retired, not application uninstalls.
`improve-codebase-architecture` investigates and proposes before refactoring;
it does not maintain another workflow or automatically write decision records.

The local Browser Use harness and `browser-use` skill are retained. The unused
`remote-browser`, `cloud`, `open-source`, `x402`, and `electron` skill packs were
archived outside discovery; their removal does not uninstall tools or apps.
`qa` now uses that local harness directly, without cloud agents or public tunnels,
and keeps the shared browser/session intact while reporting evidence and gaps.

The worksheet cleanup retired the unused Composio, Cua host/Spaces/sandbox/volume,
Firefox, GUI automation, Herdr, Here Now, Nucleo, TAB, and TanStack Start skills,
not their applications, accounts, existing sites, or stored data. Originals and
aliases are archived outside discovery. Shared instructions no longer mandate
Composio or default publication to Here Now. Site creation/building stays local;
publishing requires an explicit request and a known destination/access policy.
Ghosthand activates for actual physical-device work and requires task-scoped
permission consent; Fleet's assigned guest control never implies host access.

`improve-animations` is the single read-only motion-audit, opportunity-finding,
and motion-diff-review entrypoint. The two former specialist entrypoints are
archived; detailed standards remain an on-demand reference. Shared workflow
policy still owns delegation, planning intensity, and review budgets.

Figma and Medusa plugins are disabled in Claude; their caches and account
connections remain untouched. `amp/settings.json` disables automatic Claude
skill imports and explicitly includes the user/project Claude skill directories
plus the tool-owned frontend-design provider root. This keeps document/native
skills without importing the Figma/Medusa plugin caches. No copied catalog or
version-specific cache path is needed. Other plugin-cache skills require an
explicit provider root if wanted later; they are not imported automatically.

Start a new session for changed global instructions. Reload native extensions
after adapter changes. Rerun `./amp/install` after shared policy/skill/model edits
to refresh Amp's owned, ignored bundle. Generated outputs are not editing sources.

### Daily workflow and Designer

Talk normally: “MVP first, review later,” “be rigorous,” “grill me,” or “review
the deferred work now.” Pi also has `/workflow mvp|standard|rigorous|review`;
Amp has Harness palette commands. Review intensity follows the shared task-wide
policy, not a second Pistack loop. MVP defers independent review, never focused
validation. Pi's old pstack package is no longer selected, and its packaged
fixed-loop prompt is excluded in favor of the personal bounded-review prompt.

Delegate UI/UX implementation to **Designer**, always **Claude Opus 5.5/high**.
The single shared skill supplies standing instructions; the Pi role and Amp
adapter supply native launches. Project identity wins, Impeccable owns design
process/quality, and craft/motion skills are selected narrowly. Marketing surfaces
use Impeccable too, not the retired landing-page skill. Other role models follow
the existing Pi preferences; Amp's corresponding table is generated from them.

Verification must identify the actual candidate and target. The shared skill's
optional `scripts/evidence.py` captures a command receipt with source hashes,
exit/log/artifact records and stale-result checks. It does not attest a target
label or prove an assertion correct. Mac/iOS, Fleet Linux, and orbs need their
own runtime evidence. A screenshot, successful transfer, and independent review
are not interchangeable with a passing user journey.

### Build an Amp release

```sh
python3 .agents/build-release.py --dry-run
python3 .agents/build-release.py --output /tmp/personal-harness-release
```

This creates separate `plugins/`, `skills/`, a size-limited Global AGENTS
entrypoint referencing the full bundled policies, and a hashed manifest.
It never pushes or changes Amp settings. Publish the reviewed trees
to the personal Amp repositories only with approval; account Global AGENTS is
a separate setting. Hosted resources are dereferenced, not linked to this Mac.
Host-only/tool-owned skills are not treated as portable dependencies. See the
[Amp adapter guide](amp/plugins/harness/README.md) for publication boundaries.

[Impeccable](https://github.com/pbakaus/impeccable) remains vendored as one skill,
v4.7.1, upstream `936867543ac2576920d663cc9803597f6044f3ac`, with its license and
notice. Do not reintroduce retired standalone Impeccable or ui.sh aliases.
Licensed Nucleo and external host tools remain owned by their installers.

[Jakub Krehel's skills](https://github.com/jakubkrehel/skills) (`npx skills add
jakubkrehel/skills`) are vendored as 17 skills: the `better-*` domain skills,
`interface-review`, `explain-interface`, `break`, `build-design`, `state-machine`,
`variant`, `viewport-audit`, `afk` and `upskill`. Each carries its MIT license and
an `UPSTREAM.md` pinning the imported revision.

## Legacy OMP restore (not run by bootstrap)

Install only OMP and its configuration on a new macOS or Linux machine:

```sh
git clone https://github.com/daltonkyemiller/dot.git ~/dev/dot
cd ~/dev/dot
./omp/install
```

Prerequisites: Node.js 22 or newer with npm/npx, Python 3, curl, and git.
On macOS, `brew install node python git` supplies the non-system prerequisites.
The supported bootstrap no longer runs this installer.
GitHub authentication is optional for public skill downloads; an existing
`gh` login or `GITHUB_TOKEN`/`GH_TOKEN` avoids anonymous API rate limits.

The installer pins OMP to 18.12.6, downloads the official checksum-verified
binary when needed, and installs `agent-estimate` 0.8.0 through uv.
Change the version constants in `omp/install` when deliberately upgrading.
It links individual configuration files, not the entire runtime directory:

| Installed path | Source |
| --- | --- |
| `~/.omp/agent/config.yml` | `omp/config.yml` |
| `~/.omp/agent/themes/miasma.json` | `omp/themes/miasma.json` |
| `~/.omp/agent/extensions/rex.ts` | `omp/extensions/rex.ts` |
| `~/.omp/agent/agents/ui-ux-implementer.md` | `omp/agents/ui-ux-implementer.md` |
| `~/.omp/agent/AGENTS.md` | root `AGENTS.md` |
| `~/.omp/agent/mcp.json` | materialized from `omp/mcp.json` |

Existing conflicting configuration is protected. Use `./omp/install --force`
to back it up before replacement. Repeated installs preserve unrelated skills,
extensions, MCP servers, and same-endpoint OAuth bindings. OMP preserves the
config symlink when `/settings` saves preferences, so those edits update
`omp/config.yml`; commit and push them to carry them to another machine.

This installs the default profile. Named profiles and `PI_CODING_AGENT_DIR`
overrides have separate configuration roots and need their own links.

### Global UI/UX implementation agent

`ui-ux-implementer` is a **user-scope** OMP agent, available outside this
checkout. `./omp/install` links its individual definition into
`~/.omp/agent/agents/` without replacing unrelated agents. There is no
project-local copy shadowing it in this repository. OMP intentionally lets a
project supply its own same-named override.

Ask OMP to delegate frontend work to it, for example:

```text
Use ui-ux-implementer to implement this settings flow.
Preserve our design system and verify the keyboard and mobile experience.
```

It selects `anthropic/claude-opus-5-5` (Opus 5.5, the latest Opus in the
refreshed catalog when configured), with high thinking and no prewalk handoff.
The existing `task.agentModelOverrides.ui-ux-implementer` in `omp/config.yml`
takes precedence over its frontmatter model. When upgrading, verify the
selector with `omp models refresh` / `omp models find opus`, then update both
the override and agent definition. This is an explicit model selection, not
an unverified floating “latest” alias.

The agent autoloads `code-style` and `impeccable`, then routes to focused
UI/UX, motion, framework, icon, and testing skills as appropriate. Its authority
order makes the approved host design system stronger than generic aesthetic
rules or external influences. It must implement complete reachable flows,
preserve accessibility and recovery, and report actual rendered verification.

Its craft guidance is grounded in public work by Kyle Anthony Miller / Brass
Hands, John Phamous / Vercel, James McDonald / Wireframe, and Emil Kowalski.
The [agent's source section](omp/agents/ui-ux-implementer.md#public-source-grounding)
links the research and distinguishes implementation interpretations from
quotations or endorsements. It borrows their methods, not a compulsory palette,
font, icon set, layout, or animation style.

The agent also has an explicit [Screenrove workflow](https://screenrove.com/agents)
through Composio: discover the connected tool aliases and schemas, search by
task/pattern/state, inspect actual screenshots and capture context, and use the
picker only when a user choice is needed. With an existing design system,
handoffs set `includeDesign:false` and recipes omit the external `style`.
Reference prompts cannot authorize mock services, rebranding, or sending
private project/customer data.

If Composio reports an output-schema/structured-content mismatch, the agent
reports that transport failure rather than inventing results or reauthorizing
unnecessarily. Screenrove's [documented public REST API](https://screenrove.com/llms.txt)
provides a disclosed read-only fallback for search, screen/image inspection,
and design-preserving handoffs. No second MCP connection or extra skill is
installed by this guidance.

### Accounts and optional integrations

Credentials, authentication databases, sessions, caches, browser profiles, and
licensed icon catalogs are deliberately not copied. Run `/login` in OMP and
`/mcp reauth krea`, `/mcp reauth composeio`, or `/mcp reauth superlogical` as
needed on the new machine. Keep API keys in environment variables or OMP auth
storage, never the linked `config.yml`. Private one-shot settings can use
`omp --config ~/dev/dot/omp/config.local.yml`; `omp/*.local.*` is ignored.

`./omp/install-mcp` detects local prerequisites and reports unavailable servers.
Install the relevant app or supply its tokens, then rerun it:

- Grafana: `uvx` and `GRAFANA_TEST_TOKEN` / `GRAFANA_PROD_TOKEN` in `zsh -lic`.
- ChatGPT Node REPL: the ChatGPT app and Codex computer-use assets.
- DaVinci Resolve and Resolume: their app-provided MCP executables.
- Nucleo: its separately installed MCP assets and icon license.

Nonstandard app locations can use `CHATGPT_APP`, `CODEX_HOME`,
`NUCLEO_SKILLS_ROOT`, `DAVINCI_RESOLVE_MCP`, and `RESOLUME_MCP`.
The installer reads ChatGPT's version and materializes home paths per machine.
It never connects MCP services during installation.

Nucleo's two skill entrypoints were retired by the skills audit; their
`UNLICENSED` package is not redistributed here. Existing licensed assets,
applications, and legacy MCP configuration are unchanged. Do not rerun a skill
setup command as part of the shared installation. Retained apps and CLIs such
as Ardia and Rex still need their own installations and account setup; restoring
a skill does not install the product it controls.


## omp theme

`omp/themes/miasma.json` matches the charcoal, parchment, olive, and rust palette
in Neovim and OpenCode. Bootstrap links it to `~/.omp/agent/themes/miasma.json`.
To install just the theme:

```sh
mkdir -p ~/.omp/agent/themes
ln -s "$PWD/omp/themes/miasma.json" ~/.omp/agent/themes/miasma.json
omp config set theme.dark miasma
```

Run these commands from this checkout. The light theme is left unchanged.
New omp sessions use Miasma for dark terminals; select it in `/settings` to
switch an existing session. omp does not recolor the terminal's base background,
so keep the terminal itself on Miasma too.

Message bubbles, tool results, and the status line use the terminal's default
background instead of solid fills. Selection highlights remain visible, and
success/error text keeps its Miasma colors. HTML exports retain explicit dark
surfaces.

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

### omp agent integration

`omp/extensions/rex.ts` supplies the same startup context as Rex's Claude
SessionStart hook: Rex server, session, and pane IDs plus the session-naming
guidance. It runs only in interactive omp sessions inside Rex. Failed startup
hooks are logged without preventing omp from starting.

Bootstrap links the extension into `~/.omp/agent/extensions/rex.ts`. To install
it separately, run from this checkout:

```sh
mkdir -p ~/.omp/agent/extensions
ln -s "$PWD/omp/extensions/rex.ts" ~/.omp/agent/extensions/rex.ts
```

Start a new omp session in Rex to load it. The shared Rex skill is installed
by `rex skill setup`; the extension uses the installed Rex CLI's context so
upgrading Rex also updates the instructions.

The extension also gives Rex a plain terminal title: the omp session name,
or the directory name before a session is named. It removes omp's hard-coded
`π:` prefix without changing the session name or native status reports.
Titles resync within one second after `/rename` and session switches; the
refresh stops on shutdown.

Rex's per-program icons come from its bundled icon catalogue. The installed
Rex version exposes no per-program icon override in its config or CLI, so
this extension leaves the icon unchanged.

Status reporting needs no custom hooks. omp's `terminal.programStatus` setting
is enabled by default and reports `idle`, `working`, `blocked`, `done`, and
`error` using [OSC 7501](https://www.superlogical.com/rex/docs/build/program-status).
Questions and permission requests include their blocked reason. Rex consumes
these reports for session-picker indicators and unfocused tab status.
Do not add a second status reporter on top of it.

Inspect the records for the current terminal with:

```sh
rex block call -s "$REX_SESSION" -b "$REX_BLOCK" program_status
```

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

The `visor-test-logs` and `visor-prod-logs` entries in
`~/.omp/agent/mcp.json` use this form. It preserves login/interactive startup
and token environment setup while preventing the shell from taking omp's
terminal foreground process group. Without it, fork/resume startup can fail
with a stdin `EIO` and SIGHUP.
