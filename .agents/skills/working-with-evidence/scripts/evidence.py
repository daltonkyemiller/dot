#!/usr/bin/env python3
"""Cooperative command receipts; not signed attestation or assertion validation."""

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import platform
import stat
import subprocess
import sys
import tempfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git(root, *arguments, check=True):
    environment = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    options = [] if arguments[0] == "check-ignore" else ["--literal-pathspecs"]
    return subprocess.run(
        ["git", *options, "-C", str(root), *arguments],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=environment, check=check,
    )


def identity(root):
    metadata = root.stat()
    return {"path": str(root), "device": metadata.st_dev, "inode": metadata.st_ino}


def repository(path):
    root = Path(path).resolve(strict=True)
    top = Path(os.fsdecode(git(root, "rev-parse", "--show-toplevel").stdout).strip()).resolve()
    if top != root:
        raise ValueError("--root must be the Git repository root")
    return root


def scopes_for(root, values):
    scopes = []
    for value in values:
        path = Path(value)
        if not value or path.is_absolute() or ".." in path.parts or value.startswith(":"):
            raise ValueError(f"scope must be a literal repository-relative path: {value}")
        if ".git" in path.parts or any(character in value for character in "*?["):
            raise ValueError(f"unsupported scope: {value}")
        for parent in path.parents:
            if (root / parent).is_symlink():
                raise ValueError(f"scope traverses a symlink: {value}")
        scopes.append(path.as_posix())
    return sorted(set(scopes))


def file_record(path):
    metadata = path.lstat()
    if not stat.S_ISREG(metadata.st_mode):
        raise ValueError(f"not a regular file: {path}")
    hasher = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return {"path": str(path), "size": metadata.st_size, "sha256": hasher.hexdigest()}


def snapshot(root, scopes, output):
    head = git(root, "rev-parse", "--verify", "HEAD", check=False)
    if head.returncode:
        symbolic = git(root, "symbolic-ref", "-q", "HEAD", check=False)
        if symbolic.returncode:
            raise ValueError("cannot determine HEAD")
        head_value = "unborn:" + os.fsdecode(symbolic.stdout).strip()
    else:
        head_value = head.stdout.decode().strip()
    index = git(root, "ls-files", "--stage", "-z", "--", *scopes).stdout
    staged = git(root, "diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv",
                 "--no-renames", "--", *scopes).stdout
    names = git(root, "ls-files", "--cached", "--others", "-z",
                "--", *scopes).stdout.split(b"\0")
    files = []
    for name in sorted(set(names) - {b""}):
        relative = Path(os.fsdecode(name))
        path = root / relative
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError("Git returned a path outside the repository")
        if path.is_relative_to(output):
            continue
        if any((root / parent).is_symlink() for parent in relative.parents):
            raise ValueError(f"source traverses a symlink: {relative}")
        try:
            mode = path.lstat().st_mode
        except FileNotFoundError:
            files.append([os.fsdecode(name), "absent"])
            continue
        if stat.S_ISLNK(mode):
            value = digest(os.fsencode(os.readlink(path)))
        elif stat.S_ISREG(mode):
            value = file_record(path)["sha256"]
        else:
            raise ValueError(f"unsupported source type (including submodules): {relative}")
        files.append([os.fsdecode(name), stat.S_IFMT(mode), stat.S_IMODE(mode), value])
    state = {"head": head_value, "index_sha256": digest(index), "staged_sha256": digest(staged),
             "files": files}
    return {"sha256": digest(json.dumps(state, sort_keys=True).encode()), **state}


def now():
    return datetime.now(timezone.utc).isoformat()


def run(args, root):
    scopes = scopes_for(root, args.scope)
    output = Path(args.output).resolve()
    if output.is_relative_to(root):
        relative = output.relative_to(root).as_posix()
        ignored = git(root, "check-ignore", "-q", "--", relative + "/", check=False)
        tracked = git(root, "ls-files", "--cached", "-z", "--", relative).stdout
        if ignored.returncode or tracked:
            raise ValueError("output inside the repository must be ignored and contain no tracked files")
    before = snapshot(root, scopes, output)
    root_identity = identity(root)
    output.mkdir(parents=True, exist_ok=True)
    directory = Path(tempfile.mkdtemp(prefix="run-", dir=output))
    log = directory / "command.log"
    receipt = {"version": 2, "notice": "Cooperative evidence, not signed attestation",
               "root": root_identity, "host_platform": platform.platform(),
               "target": args.target, "criterion": args.criterion, "scopes": scopes,
               "excluded_output": str(output),
               "command_argv": args.command, "cwd": str(root), "started_at": now(),
               "before": before, "command_exit_code": None, "errors": []}
    with log.open("wb") as stream:
        try:
            completed = subprocess.run(args.command, cwd=root, stdout=stream, stderr=subprocess.STDOUT)
            receipt["command_exit_code"] = completed.returncode
        except OSError as error:
            receipt["errors"].append(f"command dispatch: {error}")
    receipt["finished_at"] = now()
    receipt["command_log"] = file_record(log)
    try:
        receipt["after"] = snapshot(root, scopes, output)
        if identity(root) != root_identity:
            raise ValueError("repository root identity changed during command")
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        receipt["after"] = None
        receipt["errors"].append(f"source capture: {error}")
    receipt["artifacts"] = []
    for value in args.artifact:
        path = Path(os.path.abspath(root / value))
        try:
            receipt["artifacts"].append(file_record(path))
        except (OSError, ValueError) as error:
            receipt["artifacts"].append({"path": str(path), "error": str(error)})
    if receipt["errors"]:
        status = "unknown"
    elif receipt["before"] != receipt["after"]:
        status = "stale"
    elif receipt["command_exit_code"] != 0:
        status = "failed"
    elif any("error" in artifact for artifact in receipt["artifacts"]):
        status = "incomplete"
    else:
        status = "passed"
    receipt["status"] = status
    destination = directory / "receipt.json"
    destination.write_text(json.dumps(receipt, indent=2, ensure_ascii=True) + "\n")
    print(destination)
    return 0 if status == "passed" else 1


def verify(args, root):
    receipt = json.loads(Path(args.verify).read_text())
    if receipt["version"] != 2 or receipt["status"] != "passed" or receipt["command_exit_code"] != 0:
        raise ValueError("receipt is not a passed command receipt")
    if receipt["target"] != args.target:
        raise ValueError("target label differs")
    if receipt["root"] != identity(root):
        raise ValueError("repository root identity differs")
    scopes = scopes_for(root, receipt["scopes"])
    output = Path(receipt["excluded_output"])
    if not scopes or receipt["before"] != receipt["after"] or snapshot(root, scopes, output) != receipt["after"]:
        raise ValueError("scoped source changed")
    for record in [receipt["command_log"], *receipt["artifacts"]]:
        if file_record(Path(record["path"])) != record:
            raise ValueError(f"file changed: {record['path']}")
    print("verified: passed receipt matches current scoped source, log, artifacts and target label")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True)
    parser.add_argument("--target", required=True)
    parser.add_argument("--verify")
    parser.add_argument("--scope", action="append", default=[])
    parser.add_argument("--criterion")
    parser.add_argument("--output")
    parser.add_argument("--artifact", action="append", default=[])
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if args.command[:1] == ["--"]:
        args.command = args.command[1:]
    if not args.verify and not (args.scope and args.criterion and args.output and args.command):
        parser.error("capture requires --scope, --criterion, --output and -- COMMAND ARG...")
    try:
        root = repository(args.root)
        return verify(args, root) if args.verify else run(args, root)
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as error:
        print(f"evidence: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
