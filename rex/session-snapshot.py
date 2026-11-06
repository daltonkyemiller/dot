#!/usr/bin/env python3

import argparse
from datetime import datetime, timezone
import fcntl
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.parse import quote


STATE = Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state")) / "rex"
SNAPSHOT = STATE / "sessions.json"
SERVER = "unix://" + quote(str(Path.home() / "Library/Application Support/rex/server.sock"))
SHELL_FLAVOR = "com.superlogical.terminal.shell"


class SnapshotError(Exception):
    pass


def require(condition, message):
    if not condition:
        raise SnapshotError(message)


def api(method, **arguments):
    result = subprocess.run(
        ["rex", "--server", SERVER, "--autostart=false", "api", "call", method, "-"],
        input=json.dumps(arguments), capture_output=True, text=True, timeout=30,
    )
    if result.returncode:
        raise SnapshotError(f"{method}: {result.stderr.strip()}")
    return json.loads(result.stdout)


def sessions():
    return api("session.list").get("sessions") or []


def save_layout(node, blocks, session_id):
    if node.get("split"):
        split = node["split"]
        return {"split": {
            "direction": split["direction"], "ratio": split["ratio"],
            "before": save_layout(split["before"], blocks, session_id),
            "after": save_layout(split["after"], blocks, session_id),
        }}
    block = blocks[node["block_id"]]
    require(block.get("creator_name") == "com.superlogical.terminal",
            f"Cannot save non-terminal pane {block.get('label')!r}; previous snapshot retained")
    process = api("com.superlogical.terminal.process", session_id=session_id,
                  block_id=block["block_id"], args={})
    candidates = [process.get("foreground"), process.get("child"),
                  *(process.get("ancestors") or [])]
    cwd = next((candidate["cwd"] for candidate in candidates
                if candidate and candidate.get("cwd")), None)
    require(cwd, f"Cannot read directory for pane {block.get('label')!r}")
    return {"pane": {"name": block.get("label", "shell"), "cwd": cwd}}


def save(path, selected_session):
    initial = sessions()
    selected = [session for session in initial
                if selected_session is None or session["session_id"] == selected_session]
    require(selected, "No matching local Rex sessions; previous snapshot retained")
    saved = []
    for session in selected:
        session_id = session["session_id"]
        view = api("session.view", session_id=session_id)
        windows = []
        for window in view.get("windows") or []:
            layers = []
            for layer in window["layers"] or []:
                require(layer["layout"] is not None, "Cannot save an empty layer")
                blocks = {block["block_id"]: block for block in layer["blocks"]}
                layers.append({
                    "kind": layer["kind"], "bounds": layer["bounds"],
                    "layout": save_layout(layer["layout"], blocks, session_id),
                })
            windows.append({"name": window.get("label", ""), "layers": layers})
        require(api("session.view", session_id=session_id)["revision"] == view["revision"],
                "Layout changed while saving; run rex-save again")
        saved.append({"name": view.get("label", ""), "windows": windows})
    require([session["session_id"] for session in sessions()] ==
            [session["session_id"] for session in initial],
            "Sessions changed while saving; run rex-save again")
    snapshot = {"version": 1, "saved_at": datetime.now(timezone.utc).isoformat(),
                "sessions": saved}
    restore_requests(snapshot)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    descriptor, temporary = tempfile.mkstemp(prefix=".sessions-", dir=path.parent)
    try:
        with os.fdopen(descriptor, "w") as stream:
            json.dump(snapshot, stream, ensure_ascii=False, indent=2, allow_nan=False)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    print(f"Saved {len(saved)} sessions to {path}")
    print("Layout and directories only; programs and scrollback are not saved.")


def valid_name(value):
    require(isinstance(value, str) and "\0" not in value, "Invalid saved name")
    return value


def layout_request(node):
    require(isinstance(node, dict), "Invalid saved layout")
    if set(node) == {"pane"}:
        pane = node["pane"]
        cwd = pane["cwd"]
        require(isinstance(cwd, str) and "\0" not in cwd and os.path.isabs(cwd)
                and os.path.isdir(cwd), f"Saved directory does not exist: {cwd!r}")
        return {"block": {"flavor": SHELL_FLAVOR, "label": valid_name(pane["name"]),
                          "options": {"cwd": cwd}}}
    require(set(node) == {"split"}, "Invalid saved layout node")
    split = node["split"]
    require(split["direction"] in ("horizontal", "vertical"), "Invalid split direction")
    ratio = split["ratio"]
    require(type(ratio) in (int, float) and math.isfinite(ratio) and 0 < ratio < 1,
            "Invalid split ratio")
    return {"split": {
        "direction": split["direction"], "ratio": ratio,
        "before": layout_request(split["before"]),
        "after": layout_request(split["after"]),
    }}


def restore_requests(snapshot):
    require(type(snapshot["version"]) is int and snapshot["version"] == 1,
            "Unsupported snapshot version")
    require(isinstance(snapshot["sessions"], list) and snapshot["sessions"],
            "Snapshot contains no sessions")
    requests = []
    for session in snapshot["sessions"]:
        windows = session["windows"]
        require(isinstance(windows, list) and windows, "Saved session has no tabs")
        initial_windows = []
        floating_layers = []
        for window in windows:
            layers = window["layers"]
            require(isinstance(layers, list) and layers, "Saved tab has no layers")
            floating = []
            for index, layer in enumerate(layers):
                require(layer["kind"] == ("tiled" if index == 0 else "floating"),
                        "Unsupported layer kind")
                bounds = layer["bounds"]
                require(isinstance(bounds, list) and len(bounds) == 4 and
                        all(type(value) in (int, float) and math.isfinite(value)
                            for value in bounds), "Invalid layer bounds")
                x, y, width, height = bounds
                require(x >= 0 and y >= 0 and width > 0 and height > 0 and
                        x + width <= 1.000001 and y + height <= 1.000001,
                        "Layer bounds fall outside the window")
                layout = layout_request(layer["layout"])
                if index == 0:
                    initial_windows.append({"window_label": valid_name(window["name"]),
                                            "layout": layout})
                else:
                    floating.append({"bounds": bounds, "layout": layout, "focus": False})
            floating_layers.append(floating)
        requests.append(({"label": valid_name(session["name"]),
                          "initial_windows": initial_windows}, floating_layers))
    return requests


def restore(path):
    with path.open() as stream:
        requests = restore_requests(json.load(stream))
    created = []
    try:
        for request, floating_windows in requests:
            result = api("session.create", **request)
            created.append(result["session_id"])
            windows = result.get("initial_windows") or []
            require(len(windows) == len(floating_windows), "Rex did not create all saved tabs")
            for window, layers in zip(windows, floating_windows):
                for layer in layers:
                    api("session.new_layer", session_id=result["session_id"],
                        window_id=window["window_id"], **layer)
    except (SnapshotError, OSError, ValueError, KeyError, TypeError,
            subprocess.SubprocessError, KeyboardInterrupt):
        for session_id in reversed(created):
            try:
                api("session.destroy", session_id=session_id)
            except (SnapshotError, OSError, ValueError, subprocess.SubprocessError) as error:
                print(f"Could not remove incomplete restore {session_id}: {error}", file=sys.stderr)
        raise
    print(f"Restored {len(created)} sessions from {path} with fresh shells.")
    print("Existing sessions were left open. Repeating rex-restore creates another copy.")
    for session_id in created:
        print(f"  {session_id}")


def main():
    command = Path(sys.argv[0]).name
    require(command in ("rex-save", "rex-restore"),
            "Run this script through the rex-save or rex-restore commands")
    parser = argparse.ArgumentParser(
        prog=command,
        description="Save local Rex layouts and directories." if command == "rex-save" else
                    "Recreate saved local Rex sessions with fresh shells; existing sessions stay open.",
    )
    parser.add_argument("--file", type=Path, default=SNAPSHOT,
                        help=f"snapshot file (default: {SNAPSHOT})")
    if command == "rex-save":
        parser.add_argument("--session", metavar="SESSION_ID",
                            help="save only this session ID instead of all local sessions")
    arguments = parser.parse_args()
    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (STATE / "snapshot.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SnapshotError("Another Rex save/restore is running") from None
        if command == "rex-save":
            save(arguments.file.expanduser().absolute(), arguments.session)
        else:
            restore(arguments.file.expanduser().absolute())


if __name__ == "__main__":
    try:
        main()
    except (SnapshotError, OSError, ValueError, KeyError, TypeError,
            RecursionError, subprocess.SubprocessError) as error:
        print(f"{Path(sys.argv[0]).name}: {error}", file=sys.stderr)
        sys.exit(1)
