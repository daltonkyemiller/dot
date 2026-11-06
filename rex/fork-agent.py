#!/usr/bin/env python3

import ctypes
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys
import uuid


class ForkError(Exception):
    pass


def run_command(command):
    result = subprocess.run(command, capture_output=True, text=True, timeout=5)
    if result.returncode != 0:
        raise ForkError(result.stderr.strip() or f"{command[0]} failed")
    return result.stdout


def open_files(pid):
    output = run_command(["/usr/sbin/lsof", "-a", "-p", str(pid), "-Fn"])
    return {Path(line[1:]) for line in output.splitlines() if line.startswith("n/")}


def read_json(path):
    with path.open() as source:
        return json.load(source)


def process_start(pid):
    result = subprocess.run(
        ["/bin/ps", "-p", str(pid), "-o", "lstart="],
        capture_output=True, text=True, timeout=5,
        env={**os.environ, "LC_ALL": "C", "TZ": "UTC"},
    )
    if result.returncode != 0 or not result.stdout.strip():
        raise ForkError("The source agent is no longer running.")
    return result.stdout.strip()


def process_arguments(pid):
    library = ctypes.CDLL(None, use_errno=True)
    query = (ctypes.c_int * 3)(1, 49, pid)  # CTL_KERN, KERN_PROCARGS2
    size = ctypes.c_size_t()
    if library.sysctl(query, 3, None, ctypes.byref(size), None, 0) != 0:
        raise ForkError("Cannot read the source agent's launch configuration.")
    buffer = ctypes.create_string_buffer(size.value)
    if library.sysctl(query, 3, buffer, ctypes.byref(size), None, 0) != 0:
        raise ForkError("Cannot read the source agent's launch configuration.")
    data = buffer.raw[:size.value]
    argument_count = int.from_bytes(data[:4], sys.byteorder)
    position = data.index(b"\0", 4) + 1
    while position < len(data) and data[position] == 0:
        position += 1
    arguments = []
    for _ in range(argument_count):
        end = data.index(b"\0", position)
        arguments.append(os.fsdecode(data[position:end]))
        position = end + 1
    environment = {}
    for item in data[position:].split(b"\0"):
        key, separator, value = item.partition(b"=")
        if separator:
            environment[os.fsdecode(key)] = os.fsdecode(value)
    return arguments, environment


def selected_options(arguments, names):
    options = []
    for index, argument in enumerate(arguments):
        name = argument.split("=", 1)[0]
        if name not in names:
            continue
        if "=" in argument:
            options.append(argument)
        elif index + 1 < len(arguments):
            options.extend((argument, arguments[index + 1]))
    return options


def session_id(value):
    try:
        return str(uuid.UUID(value))
    except (ValueError, TypeError, AttributeError):
        raise ForkError("The source agent did not report a valid conversation ID.") from None


def registry_path(pid):
    return Path.home() / ".cache" / "rex-agent-forks" / f"codex-{pid}.json"


def record_codex_session(event):
    if not os.environ.get("REX_BLOCK") or not os.environ.get("REX_SESSION"):
        return
    if event.get("hook_event_name") != "SessionStart" or event.get("agent_id"):
        return
    pid = os.getppid()
    while pid > 1:
        arguments, environment = process_arguments(pid)
        if arguments and Path(arguments[0]).name == "codex":
            if environment.get("REX_BLOCK") != os.environ["REX_BLOCK"]:
                raise ForkError("The Codex hook does not belong to this Rex pane.")
            record = {
                "pid": pid,
                "process_start": process_start(pid),
                "session": session_id(event.get("session_id")),
                "rex_block": os.environ["REX_BLOCK"],
                "rex_session": os.environ["REX_SESSION"],
            }
            path = registry_path(pid)
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            temporary = path.with_suffix(f".{os.getpid()}.tmp")
            temporary.write_text(json.dumps(record))
            temporary.chmod(0o600)
            temporary.replace(path)
            return
        parent = run_command(["/bin/ps", "-p", str(pid), "-o", "ppid="]).strip()
        pid = int(parent)
    raise ForkError("Cannot associate the Codex hook with a local Codex process.")


def claude_session(pid, environment):
    directory = Path(environment.get("CLAUDE_CONFIG_DIR", str(Path.home() / ".claude")))
    path = directory / "sessions" / f"{pid}.json"
    if not path.is_file():
        raise ForkError("Claude has not published a live session record; wait for startup to finish.")
    record = read_json(path)
    if record.get("pid") != pid or record.get("kind") != "interactive":
        raise ForkError("Claude's session record does not identify an interactive source process.")
    if not record.get("procStart") or record["procStart"] != process_start(pid):
        raise ForkError("Claude's session record belongs to an expired process.")
    return session_id(record.get("sessionId"))


def codex_session(pid, processes):
    path = registry_path(pid)
    if not path.is_file():
        raise ForkError("Codex has not reported this session yet. Trust the Rex fork SessionStart hook in /hooks, submit a prompt, and retry.")
    record = read_json(path)
    if (
        record.get("pid") != pid
        or record.get("process_start") != process_start(pid)
        or record.get("rex_block") != processes.get("rex_block")
        or record.get("rex_session") != processes.get("rex_session")
    ):
        raise ForkError("The Codex session record does not belong to this live Rex pane.")
    session = session_id(record.get("session"))
    owned_sessions = {
        path.stem for path in open_files(pid)
        if path.parent.name == "thread-writer-locks" and path.suffix == ".lock"
        and not path.name.startswith(".")
    }
    if owned_sessions != {session}:
        raise ForkError("Codex's current conversation changed or is ambiguous. Submit a prompt in the intended conversation and retry.")
    return session


def pi_session(pid, processes):
    path = Path.home() / ".cache" / "rex-agent-forks" / f"pi-{pid}.json"
    if not path.is_file():
        raise ForkError("Pi has not reported its session. Load the Rex fork extension with /reload and retry.")
    record = read_json(path)
    if (
        record.get("pid") != pid
        or record.get("process_start") != process_start(pid)
        or record.get("rex_block") != processes.get("rex_block")
        or record.get("rex_session") != processes.get("rex_session")
    ):
        raise ForkError("The Pi session record does not belong to this live Rex pane.")
    transcript = Path(record["session"])
    if not transcript.is_file():
        raise ForkError("Pi's session is not persisted yet. Submit a prompt and retry.")
    with transcript.open() as source:
        header = json.loads(source.readline())
    if header.get("type") != "session" or header.get("id") != record.get("session_id"):
        raise ForkError("Pi's session record does not match its conversation file.")
    return record


def identify_agent(process):
    for field in ("script", "invoked_path", "path", "name", "argv0"):
        name = Path(process.get(field, "")).name
        if name in ("pi", "omp", "codex", "claude"):
            return name
    return None


def source_process(processes):
    candidates = [processes.get("foreground"), *processes.get("ancestors", [])]
    for process in candidates:
        if process and identify_agent(process):
            return process
    raise ForkError("Focus a pane running Pi, omp, Codex, or Claude before forking.")


def omp_session(files):
    terminal_names = {path.name for path in files if str(path).startswith("/dev/tty")}
    candidates = set()
    for database in files:
        if database.name != "agent.db":
            continue
        for terminal in terminal_names:
            breadcrumb = database.parent / "terminal-sessions" / terminal
            if not breadcrumb.is_file():
                continue
            lines = breadcrumb.read_text().splitlines()
            if len(lines) < 2:
                continue
            transcript = Path(lines[1])
            if not transcript.is_file():
                continue
            if transcript not in files:
                with transcript.open() as source:
                    header = json.loads(source.readline())
                    if header.get("type") == "title":
                        header = json.loads(source.readline())
                owns_session = any(
                    path.parent.name == "session-owners"
                    and path.name == f"{header.get('id')}.lock"
                    for path in files
                )
                if header.get("type") != "session" or not owns_session:
                    continue
            candidates.add((transcript, database.parent))
    if len(candidates) != 1:
        raise ForkError("Cannot identify one persisted omp session for this terminal.")
    transcript, agent_directory = candidates.pop()
    return str(transcript), agent_directory


def resolve(processes):
    if sys.platform != "darwin":
        raise ForkError("Agent fork discovery currently requires macOS.")
    process = source_process(processes)
    agent = identify_agent(process)
    pid = process["pid"]
    start = process_start(pid)
    arguments, environment = process_arguments(pid)
    if "--remote" in arguments or any(argument.startswith("--remote=") for argument in arguments):
        raise ForkError("Fork shortcuts require a local agent, not a remote agent connection.")
    executable = [process.get("invoked_path") or process.get("path") or agent]
    if process.get("script"):
        executable = [process["path"], process["script"]]
    scoped_environment = {
        key: environment[key] for key in (
            "OMP_PROFILE", "PI_PROFILE", "PI_CODING_AGENT_DIR", "PI_PACKAGE_DIR",
            "PI_CODING_AGENT_SESSION_DIR", "PI_MANAGED_INSTALL_ROOT",
            "XDG_CONFIG_HOME", "CODEX_HOME", "CLAUDE_CONFIG_DIR", "PATH",
        ) if key in environment
    }
    if agent == "pi":
        record = pi_session(pid, processes)
        session = record["session"]
        command = [*record["executable"], *selected_options(record["arguments"], {"--session-dir"}), "--fork", session]
    elif agent == "omp":
        session, agent_directory = omp_session(open_files(pid))
        if not environment.get("OMP_PROFILE") and not environment.get("PI_PROFILE"):
            scoped_environment["PI_CODING_AGENT_DIR"] = str(agent_directory)
        command = [*executable, *selected_options(arguments, {"--profile", "--config", "--session-dir"}), "--fork", session]
    elif agent == "claude":
        session = claude_session(pid, environment)
        command = [*executable, *selected_options(arguments, {"--settings", "--setting-sources", "--agent"}), "--resume", session, "--fork-session"]
    else:
        session = codex_session(pid, processes)
        command = [*executable, "fork", session, *selected_options(arguments, {"--profile", "-p"}), "--cd", process.get("cwd", "")]
    if scoped_environment:
        command = ["/usr/bin/env", *(f"{key}={value}" for key, value in scoped_environment.items()), *command]
    if process_start(pid) != start:
        raise ForkError("The source agent changed while resolving its session.")
    cwd = process.get("cwd")
    if not cwd or not Path(cwd).is_dir():
        raise ForkError("The source agent's working directory is unavailable.")
    return {"agent": agent, "session": session, "command": command, "initial_input": shlex.join(command) + "\n", "cwd": cwd, "pid": process["pid"]}


def main():
    try:
        event = json.load(sys.stdin)
        if sys.argv[1:] == ["--record-codex"]:
            record_codex_session(event)
        else:
            print(json.dumps(resolve(event)))
    except (ForkError, OSError, ValueError, subprocess.TimeoutExpired) as error:
        print(f"Cannot fork agent: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
