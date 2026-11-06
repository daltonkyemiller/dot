#!/usr/bin/env bash
# Edit the focused T3 Code composer prompt in nvim, like ctrl+g in CLI agents.
# Triggered by AeroSpace on ctrl-alt-cmd-shift-g, which kanata sends for ctrl+g
# while T3 Code is frontmost. Quit with :q! (no write) to leave the prompt as-is.
set -euo pipefail

nvim=/Users/daltonkyemiller/.local/share/bob/nvim-bin/nvim
dir=$(mktemp -d)
file="$dir/prompt.md"
trap 'rm -rf "$dir"' EXIT

keystroke() {
  osascript -e "tell application \"System Events\" to keystroke \"$1\" using command down"
}

saved_clipboard=$(pbpaste)

# Clear first so an empty composer doesn't leave the old clipboard behind.
pbcopy </dev/null
keystroke a
keystroke c
sleep 0.15
pbpaste >"$file"
before=$(shasum "$file")

# initial-command instead of -e: Ghostty asks to confirm -e commands passed via `open`.
open -n -W -a Ghostty --args \
  --title=t3-prompt \
  --quit-after-last-window-closed=true \
  "--initial-command=direct:$nvim $file"

open -b com.t3tools.t3code

if [[ $(shasum "$file") != "$before" ]]; then
  # Drop the trailing newline nvim writes so the prompt doesn't end in a blank line.
  printf '%s' "$(cat "$file")" | pbcopy
  sleep 0.2
  keystroke a
  keystroke v
  sleep 0.2
fi

printf '%s' "$saved_clipboard" | pbcopy
