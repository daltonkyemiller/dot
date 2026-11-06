#!/usr/bin/env bash
# Per-monitor numbered workspaces for AeroSpace.
#
# Monitor names discovered via `aerospace list-monitors` (IDs are NOT stable
# across reboots/plug events, so match by name):
#   LC49G95T                  — main physical monitor
#   Sidecar Display (AirPlay) — iPad Sidecar display
#   Sunshine iPad             — Sunshine/Moonlight virtual display
#
# User-facing workspace N maps to:
#   "N"  when the main monitor is focused
#   "iN" when the Sidecar display is focused
#   "sN" when the Sunshine display is focused
#
# Paired with [workspace-to-monitor-force-assignment] in ~/.aerospace.toml,
# which pins each workspace namespace to its corresponding monitor, so
# switching on one monitor never changes the others.
#
# Usage:
#   aerospace-workspace.sh <n>          switch to workspace n (focused monitor)
#   aerospace-workspace.sh <n> --move   move focused window there, follow focus

set -euo pipefail

n="$1"
action="${2:-switch}"

SIDECAR_MONITOR='Sidecar Display (AirPlay)'
SUNSHINE_MONITOR='Sunshine iPad'

focused_monitor="$(aerospace list-monitors --focused --format '%{monitor-name}')"

# Any other monitor (e.g. the built-in display when undocked) uses the plain
# namespace; 1-9 fall back to 'main' in the force-assignment.
case "$focused_monitor" in
    "$SIDECAR_MONITOR") ws="i$n" ;;
    "$SUNSHINE_MONITOR") ws="s$n" ;;
    *) ws="$n" ;;
esac

case "$action" in
    --move) exec aerospace move-node-to-workspace "$ws" --focus-follows-window ;;
    *)      exec aerospace workspace "$ws" ;;
esac
