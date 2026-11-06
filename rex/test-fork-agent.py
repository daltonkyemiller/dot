import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location("fork_agent", Path(__file__).with_name("fork-agent.py"))
fork_agent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fork_agent)


class OmpSessionTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.agent_directory = Path(self.temporary.name) / "agent"
        self.breadcrumbs = self.agent_directory / "terminal-sessions"
        self.breadcrumbs.mkdir(parents=True)
        self.transcript = self.agent_directory / "sessions" / "project" / "parent.jsonl"
        self.transcript.parent.mkdir(parents=True)
        self.transcript.write_text('{"type":"session","id":"parent"}\n')
        self.files = {self.agent_directory / "agent.db", Path("/dev/ttys003"), self.transcript}
        self.breadcrumb = self.breadcrumbs / "ttys003"
        self.breadcrumb.write_text(f"/project\n{self.transcript}\n")

    def test_forks_terminal_session_not_another_session_or_subagent(self):
        other = self.transcript.with_name("newer.jsonl")
        other.write_text('{"type":"session","id":"newer"}\n')
        child = self.transcript.with_suffix("") / "worker.jsonl"
        child.parent.mkdir()
        child.write_text('{"type":"session","id":"worker"}\n')
        session, _ = fork_agent.omp_session(self.files | {other, child})
        self.assertEqual(session, str(self.transcript))

    def test_rejects_stale_breadcrumb_not_owned_by_process(self):
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.omp_session(self.files - {self.transcript})

    def test_resolves_idle_session_with_owned_lock_and_closed_transcript(self):
        owner = self.agent_directory.parent / "run" / "session-owners" / "parent.lock"
        session, _ = fork_agent.omp_session((self.files - {self.transcript}) | {owner})
        self.assertEqual(session, str(self.transcript))

    def test_rejects_conflicting_terminal_breadcrumbs(self):
        other = self.transcript.with_name("other.jsonl")
        other.write_text('{"type":"session","id":"other"}\n')
        (self.breadcrumbs / "ttys004").write_text(f"/project\n{other}\n")
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.omp_session(self.files | {other, Path("/dev/ttys004")})


class PiSessionTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.pid = os.getpid()
        self.transcript = self.root / "conversation.jsonl"
        self.transcript.write_text('{"type":"session","id":"pi-session"}\n')
        self.record_path = self.root / ".cache" / "rex-agent-forks" / f"pi-{self.pid}.json"
        self.record_path.parent.mkdir(parents=True)
        self.record = {
            "pid": self.pid,
            "process_start": fork_agent.process_start(self.pid),
            "session": str(self.transcript),
            "session_id": "pi-session",
            "rex_block": "pane",
            "rex_session": "rex-session",
            "executable": ["/node", "/pi/cli.js"],
            "arguments": ["--session-dir", str(self.root), "--resume"],
        }
        self.processes = {
            "foreground": {"pid": self.pid, "name": "node", "argv0": "pi", "path": "/node", "cwd": str(self.root)},
            "rex_block": "pane", "rex_session": "rex-session",
        }
        self.home = patch.object(fork_agent.Path, "home", return_value=self.root)
        self.home.start()
        self.addCleanup(self.home.stop)
        self.save_record()

    def save_record(self):
        self.record_path.write_text(json.dumps(self.record))

    def test_resolves_exact_session_and_preserves_session_directory(self):
        with patch.object(fork_agent, "process_arguments", return_value=(["pi", ""], {})):
            result = fork_agent.resolve(self.processes)
        self.assertEqual(result["agent"], "pi")
        self.assertEqual(result["command"], ["/node", "/pi/cli.js", "--session-dir", str(self.root), "--fork", str(self.transcript)])
        self.assertEqual(result["cwd"], str(self.root))
        self.assertEqual(fork_agent.shlex.split(result["initial_input"]), result["command"])
        self.assertTrue(result["initial_input"].endswith("\n"))

    def test_shell_input_quotes_paths_and_does_not_exec_the_agent(self):
        self.record["executable"] = ["/node with spaces", "/pi's folder/cli.js"]
        self.save_record()
        with patch.object(fork_agent, "process_arguments", return_value=(["pi", ""], {})):
            result = fork_agent.resolve(self.processes)
        self.assertEqual(fork_agent.shlex.split(result["initial_input"]), result["command"])
        self.assertNotIn("exec ", result["initial_input"])

    def test_tracks_session_replacement_in_same_process(self):
        replacement = self.root / "replacement.jsonl"
        replacement.write_text('{"type":"session","id":"replacement"}\n')
        self.record.update(session=str(replacement), session_id="replacement")
        self.save_record()
        self.assertEqual(fork_agent.pi_session(self.pid, self.processes)["session"], str(replacement))

    def test_rejects_record_from_another_pane(self):
        self.record["rex_block"] = "other-pane"
        self.save_record()
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.pi_session(self.pid, self.processes)

    def test_rejects_record_from_expired_process(self):
        self.record["process_start"] = "expired"
        self.save_record()
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.pi_session(self.pid, self.processes)

    def test_rejects_missing_or_mismatched_transcript(self):
        self.transcript.write_text('{"type":"session","id":"different"}\n')
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.pi_session(self.pid, self.processes)
        self.transcript.unlink()
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.pi_session(self.pid, self.processes)

    def test_missing_extension_has_actionable_error(self):
        self.record_path.unlink()
        with self.assertRaisesRegex(fork_agent.ForkError, "/reload"):
            fork_agent.pi_session(self.pid, self.processes)

    def test_does_not_select_unrelated_node_process(self):
        self.assertIsNone(fork_agent.identify_agent({"name": "node", "path": "/node"}))


class AgentRecordTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.pid = os.getpid()
        self.session = "11111111-1111-4111-8111-111111111111"
        self.start = fork_agent.process_start(self.pid)

    def claude_record(self, **changes):
        record = {
            "pid": self.pid, "sessionId": self.session,
            "kind": "interactive", "procStart": self.start,
        }
        record.update(changes)
        directory = self.root / "sessions"
        directory.mkdir(exist_ok=True)
        (directory / f"{self.pid}.json").write_text(json.dumps(record))
        return {"CLAUDE_CONFIG_DIR": str(self.root)}

    def test_uses_claudes_updated_session_id(self):
        environment = self.claude_record()
        replacement = "22222222-2222-4222-8222-222222222222"
        self.claude_record(sessionId=replacement)
        self.assertEqual(fork_agent.claude_session(self.pid, environment), replacement)

    def test_rejects_claude_record_from_previous_process_lifetime(self):
        environment = self.claude_record(procStart="expired process")
        with self.assertRaises(fork_agent.ForkError):
            fork_agent.claude_session(self.pid, environment)

    def test_rejects_codex_record_from_another_pane(self):
        path = self.root / "codex.json"
        path.write_text(json.dumps({
            "pid": self.pid, "process_start": self.start, "session": self.session,
            "rex_block": "another-pane", "rex_session": "same-session",
        }))
        with patch.object(fork_agent, "registry_path", return_value=path):
            with self.assertRaises(fork_agent.ForkError):
                fork_agent.codex_session(self.pid, {
                    "rex_block": "focused-pane", "rex_session": "same-session",
                })

    def test_rejects_codex_record_from_previous_process_lifetime(self):
        path = self.root / "codex.json"
        path.write_text(json.dumps({
            "pid": self.pid, "process_start": "expired process", "session": self.session,
            "rex_block": "pane", "rex_session": "session",
        }))
        with patch.object(fork_agent, "registry_path", return_value=path):
            with self.assertRaises(fork_agent.ForkError):
                fork_agent.codex_session(self.pid, {
                    "rex_block": "pane", "rex_session": "session",
                })

    def test_rejects_codex_identity_after_conversation_switch(self):
        path = self.root / "codex.json"
        path.write_text(json.dumps({
            "pid": self.pid, "process_start": self.start, "session": self.session,
            "rex_block": "pane", "rex_session": "session",
        }))
        different_session = self.root / "thread-writer-locks" / "22222222-2222-4222-8222-222222222222.lock"
        with (
            patch.object(fork_agent, "registry_path", return_value=path),
            patch.object(fork_agent, "open_files", return_value={different_session}),
        ):
            with self.assertRaises(fork_agent.ForkError):
                fork_agent.codex_session(self.pid, {
                    "rex_block": "pane", "rex_session": "session",
                })

    def test_rejects_ambiguous_codex_conversation_ownership(self):
        path = self.root / "codex.json"
        path.write_text(json.dumps({
            "pid": self.pid, "process_start": self.start, "session": self.session,
            "rex_block": "pane", "rex_session": "session",
        }))
        locks = {
            self.root / "thread-writer-locks" / f"{self.session}.lock",
            self.root / "thread-writer-locks" / "22222222-2222-4222-8222-222222222222.lock",
        }
        with (
            patch.object(fork_agent, "registry_path", return_value=path),
            patch.object(fork_agent, "open_files", return_value=locks),
        ):
            with self.assertRaises(fork_agent.ForkError):
                fork_agent.codex_session(self.pid, {
                    "rex_block": "pane", "rex_session": "session",
                })


if __name__ == "__main__":
    unittest.main()
