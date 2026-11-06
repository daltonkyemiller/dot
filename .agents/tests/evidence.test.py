import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "skills/working-with-evidence/scripts/evidence.py"


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="evidence test ")
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name).resolve()
        self.root = self.base / "repository with spaces"
        self.root.mkdir()
        self.output = self.base / "receipts"
        self.git("init", "-q")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Receipt Test")
        (self.root / "source").mkdir()
        (self.root / "source/tracked file").write_text("original")
        (self.root / "source/deleted").write_text("delete me")
        self.git("add", ".")
        self.git("commit", "-qm", "initial")

    def git(self, *arguments):
        return subprocess.run(["git", "-C", str(self.root), *arguments], check=True,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def cli(self, *arguments):
        return subprocess.run([sys.executable, str(SCRIPT), "--root", str(self.root),
                               "--target", "local-test", *arguments], text=True,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def capture(self, code="print('actual output')", scopes=("source",), artifacts=(), command=None):
        arguments = ["--criterion", "command completes", "--output", str(self.output)]
        for scope in scopes:
            arguments.extend(["--scope", scope])
        for artifact in artifacts:
            arguments.extend(["--artifact", str(artifact)])
        result = self.cli(*arguments, "--", *(command or [sys.executable, "-c", code]))
        receipt_path = Path(result.stdout.strip())
        self.assertTrue(receipt_path.is_file(), result.stderr)
        return result, receipt_path, json.loads(receipt_path.read_text())

    def assert_verified(self, path, expected=True, *arguments):
        result = self.cli("--verify", str(path), *arguments)
        self.assertEqual(result.returncode == 0, expected, result.stdout + result.stderr)
        return result

    def test_stable_dirty_untracked_deleted_candidate_and_unique_runs(self):
        (self.root / "source/tracked file").write_text("dirty")
        (self.root / "source/new file").write_text("untracked")
        (self.root / "source/deleted").unlink()
        result, path, receipt = self.capture("import sys; print('out'); print('err', file=sys.stderr)")
        self.assertEqual((result.returncode, receipt["status"], receipt["command_exit_code"]), (0, "passed", 0))
        log = Path(receipt["command_log"]["path"]).read_bytes()
        self.assertIn(b"out", log)
        self.assertIn(b"err", log)
        self.assertEqual(receipt["command_log"]["sha256"], hashlib.sha256(log).hexdigest())
        self.assertEqual(receipt["cwd"], str(self.root.resolve()))
        self.assertEqual(receipt["root"]["inode"], self.root.stat().st_ino)
        self.assert_verified(path)
        _, second, _ = self.capture()
        self.assertNotEqual(path.parent, second.parent)
        self.assertTrue(path.is_file())

    def test_argv_is_literal_and_tracked_deletion_is_part_of_source(self):
        argument = "with spaces; $(not-a-command)"
        command = [sys.executable, "-c", "import sys; print(sys.argv[1])", argument]
        _, path, receipt = self.capture(command=command)
        self.assertEqual(receipt["command_argv"], command)
        self.assertEqual(Path(receipt["command_log"]["path"]).read_text(), argument + "\n")
        (self.root / "source/deleted").unlink()
        self.assert_verified(path, False)
        self.git("add", "source/deleted")
        _, path, _ = self.capture()
        self.assert_verified(path)
        (self.root / "source/deleted").write_text("restored")
        self.assert_verified(path, False)

    def test_failure_stale_incomplete_and_dispatch_unknown(self):
        cases = [
            ("import sys; sys.exit(7)", (), None, "failed", 7),
            ("from pathlib import Path; Path('source/new').write_text('changed')", (), None, "stale", 0),
            ("pass", ("missing-artifact",), None, "incomplete", 0),
            ("pass", (), [str(self.base / "nonexistent-command")], "unknown", None),
        ]
        for code, artifacts, command, status, exit_code in cases:
            with self.subTest(status=status):
                result, path, receipt = self.capture(code, artifacts=artifacts, command=command)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(receipt["status"], status)
                self.assertEqual(receipt["command_exit_code"], exit_code)
                self.assert_verified(path, False)

    def test_reuse_invalidated_by_dirty_and_new_files(self):
        candidate = self.root / "source/candidate"
        candidate.write_text("one")
        _, path, _ = self.capture()
        candidate.write_text("two")
        self.assert_verified(path, False)
        _, path, _ = self.capture()
        (self.root / "source/another").write_text("new")
        self.assert_verified(path, False)

    def test_ignored_sources_are_captured_and_mutations_invalidate(self):
        (self.root / ".gitignore").write_text("source/cache/\n")
        cache = self.root / "source/cache"
        cache.mkdir()
        candidate = cache / "source.py"
        candidate.write_text("before\n")
        for scope in ("source", "source/cache", "source/cache/source.py"):
            with self.subTest(scope=scope):
                _, path, receipt = self.capture(scopes=(scope,))
                self.assertIn("source/cache/source.py", [file[0] for file in receipt["before"]["files"]])
                self.assert_verified(path)
                candidate.write_text("changed\n")
                self.assert_verified(path, False)
                candidate.write_text("before\n")
        result, path, receipt = self.capture(
            "from pathlib import Path; Path('source/cache/source.py').write_text('during command')",
            scopes=("source/cache/source.py",))
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(receipt["status"], "stale")
        self.assert_verified(path, False)

    def test_log_artifact_tampering_missing_and_wrong_target(self):
        artifact = self.base / "artifact with spaces"
        artifact.write_text("result")
        _, path, receipt = self.capture(artifacts=(artifact,))
        self.assert_verified(path)
        self.assert_verified(path, False, "--target", "other")
        artifact.write_text("tamper")
        self.assert_verified(path, False)
        artifact.write_text("result")
        artifact.unlink()
        self.assert_verified(path, False)
        artifact.write_text("result")
        log = Path(receipt["command_log"]["path"])
        log.write_text("tampered log")
        self.assert_verified(path, False)
        log.unlink()
        self.assert_verified(path, False)

    def test_symlink_is_hashed_without_reading_external_target(self):
        external = self.base / "outside"
        external.write_text("outside data")
        link = self.root / "source/link"
        link.symlink_to(external)
        _, path, _ = self.capture(scopes=("source/link", "source/tracked file"))
        external.write_text("not part of selected source")
        self.assert_verified(path)
        link.unlink()
        link.symlink_to(self.base / "different outside")
        self.assert_verified(path, False)

    def test_scope_escape_magic_absolute_and_symlink_traversal_rejected(self):
        outside = self.base / "outside-directory"
        outside.mkdir()
        (outside / "file").write_text("external")
        (self.root / "escape").symlink_to(outside, target_is_directory=True)
        for scope in ("../outside", str(self.root / "source"), ":(glob)**", "source/*", "escape/file"):
            with self.subTest(scope=scope):
                result = self.cli("--scope", scope, "--criterion", "no escape", "--output",
                                  str(self.output), "--", sys.executable, "-c", "pass")
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("scope", result.stderr)
        self.assertFalse(self.output.exists())

    def test_index_and_executable_changes_invalidate(self):
        tracked = self.root / "source/tracked file"
        tracked.write_text("staged")
        self.git("add", "source/tracked file")
        tracked.write_text("working content")
        _, path, _ = self.capture()
        self.assert_verified(path)
        self.git("add", "source/tracked file")
        self.assert_verified(path, False)
        _, path, _ = self.capture()
        tracked.chmod(0o755)
        self.assert_verified(path, False)

    def test_unborn_repository_and_nonrepository(self):
        self.root = self.base / "unborn"
        self.root.mkdir()
        self.git("init", "-q")
        (self.root / "candidate").write_text("new")
        self.git("add", "candidate")
        _, path, receipt = self.capture(scopes=("candidate",))
        self.assertTrue(receipt["before"]["head"].startswith("unborn:"))
        self.assert_verified(path)
        self.root = self.base
        result = self.cli("--verify", str(path))
        self.assertNotEqual(result.returncode, 0)

    def test_root_identity_and_ignored_output(self):
        (self.root / ".gitignore").write_text("source/receipts/\n")
        self.output = self.root / "source/receipts"
        _, path, _ = self.capture()
        self.assert_verified(path)
        original = self.root
        renamed = self.base / "renamed repository"
        original.rename(renamed)
        self.root = renamed
        result = self.assert_verified(renamed / path.relative_to(original), False)
        self.assertIn("root identity", result.stderr)
        self.output = self.root / "source/not ignored"
        result = self.cli("--scope", "source", "--criterion", "stable", "--output",
                          str(self.output), "--", sys.executable, "-c", "pass")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.output.exists())

    def test_head_change_and_nonregular_artifact_are_rejected(self):
        artifact = self.base / "artifact"
        artifact.write_text("result")
        link = self.base / "artifact-link"
        link.symlink_to(artifact)
        result, _, receipt = self.capture(artifacts=(link,))
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(receipt["status"], "incomplete")
        _, path, _ = self.capture()
        self.git("commit", "--allow-empty", "-qm", "new head")
        self.assert_verified(path, False)

    def test_replacement_root_at_same_path_is_rejected(self):
        _, path, _ = self.capture()
        previous = self.base / "previous-root"
        self.root.rename(previous)
        shutil.copytree(previous, self.root)
        result = self.assert_verified(path, False)
        self.assertIn("root identity", result.stderr)


if __name__ == "__main__":
    unittest.main()
