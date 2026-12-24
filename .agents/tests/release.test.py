import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[2]


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="harness-release-tests-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name) / "dotfiles"
        self.root.mkdir()
        for name in [".agents/build-release.py", ".agents/install-skills"]:
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(SOURCE / name, target)
        self.write(".agents/skill-catalog.json", json.dumps({
            "local": {"directory": ".agents/skills"}, "selective": {"landing-page-design": "opt-in"},
            "portableRequired": ["working-with-evidence"], "portableExclude": ["host-only"],
        }))
        self.write("pi/settings.json", json.dumps({"subagents": {"agentOverrides": {
            "designer": {"model": "claude-bridge/claude-opus-5-5", "thinking": "high"},
            "worker": {"model": "openai/gpt-6.1-sol", "thinking": "high"},
        }}}))
        self.write(".agents/instructions/always.md", "@~/.agents/instructions/review-workflow.md\nRead ~/.agents/instructions/design.md.\n")
        for name in ["review-workflow", "evidence", "design"]:
            self.write(f".agents/instructions/{name}.md", f"# Shared {name}\n")
        for name in ["working-with-evidence", "host-only", "another", "landing-page-design"]:
            self.write(f".agents/skills/{name}/SKILL.md", f"---\nname: {name}\n---\n{name}\n")
        reference = self.root / ".agents/skills/working-with-evidence/references/design.md"
        reference.parent.mkdir()
        reference.symlink_to("../../../instructions/design.md")
        self.write("amp/plugins/harness/index.ts", "export default function() {}\n")
        self.write("amp/plugins/harness/role-briefs.json", json.dumps({"designer": "Design assigned UI.", "worker": "Implement assigned task."}))
        self.write("amp/plugins/harness/model-overrides.json", "{}")
        self.write("amp/plugins/harness/skills/using-amp-harness/SKILL.md", "---\nname: using-amp-harness\n---\n")

    def write(self, name, text):
        file = self.root / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text)

    def run_cli(self, *args):
        return subprocess.run([sys.executable, str(self.root / ".agents/build-release.py"), *map(str, args)],
                              cwd=self.root, capture_output=True, text=True)

    def test_dry_run_is_deterministic_and_never_creates_requested_output(self):
        output = self.root / "new release"
        first = self.run_cli("--dry-run", "--output", output)
        second = self.run_cli("--dry-run")
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertEqual(first.stdout, second.stdout)
        self.assertFalse(output.exists())
        release = json.loads(first.stdout)
        self.assertFalse(release["published"])
        self.assertNotIn("host-only", release["skills"])
        self.assertIn("host-only", release["excluded"])
        self.assertNotIn("landing-page-design", release["skills"])
        self.assertIn("landing-page-design", release["excluded"])

    def test_release_materializes_shared_resources_and_model_preferences(self):
        output = self.root / "new release"
        result = self.run_cli("--output", output)
        self.assertEqual(result.returncode, 0, result.stderr)
        policy = output / "plugins/harness/skills/working-with-evidence/references/design.md"
        self.assertFalse(policy.is_symlink())
        self.assertEqual(policy.read_text(), "# Shared design\n")
        routes = (output / "plugins/harness/skills/working-with-evidence/references/model-routes.md").read_text()
        self.assertIn("model:claude-opus-5-5, effort:high", routes)
        self.assertIn("openai/gpt-6.1-sol", routes)
        catalog = (output / "plugins/harness/skills/working-with-evidence/references/role-catalog.ts").read_text()
        definitions = json.loads(catalog.split("export const roleCatalog = ")[1].removesuffix(" as const\n"))
        self.assertEqual(definitions, [
            {"name": "designer", "execution": "native", "model": "external-agent:claude-code",
             "features": ["model:claude-opus-5-5", "effort:high"], "instructions": "Design assigned UI."},
            {"name": "worker", "execution": "custom", "model": "openai/gpt-6.1-sol", "reasoningEffort": "high",
             "features": [], "instructions": "Implement assigned task."},
        ])
        self.assertNotIn("~/.agents", (output / "AGENTS.md").read_text())
        self.assertEqual(json.loads(result.stdout), json.loads((output / "manifest.json").read_text()))

    def test_global_guidance_fits_account_limit_without_truncating_bundled_policies(self):
        self.write(".agents/instructions/always.md", (SOURCE / ".agents/instructions/always.md").read_text())
        policy = "A complete shared policy.\n" * 400
        self.write(".agents/instructions/review-workflow.md", policy)
        reference = self.root / ".agents/skills/working-with-evidence/references/workflow.md"
        reference.symlink_to("../../../instructions/review-workflow.md")
        output = self.root / "release"
        result = self.run_cli("--output", output)
        self.assertEqual(result.returncode, 0, result.stderr)
        guidance = (output / "AGENTS.md").read_text()
        self.assertLessEqual(len(guidance), 8000)
        self.assertNotIn("~/.agents", guidance)
        self.assertIn("harness:working-with-evidence", guidance)
        self.assertEqual((output / "plugins/harness/skills/working-with-evidence/references/workflow.md").read_text(), policy)
        self.write(".agents/instructions/always.md", "x" * 8000)
        oversized = self.run_cli("--dry-run")
        self.assertNotEqual(oversized.returncode, 0)
        self.assertIn("8,000-character limit", oversized.stderr)

    def test_existing_release_is_never_overwritten(self):
        output = self.root / "existing"
        output.mkdir()
        (output / "keep").write_text("mine")
        result = self.run_cli("--output", output)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual((output / "keep").read_text(), "mine")
        self.assertEqual(list(output.iterdir()), [output / "keep"])

    def test_release_preserves_vendored_contents_provenance_and_executable_modes(self):
        contents = {"SKILL.md": "---\nname: context7\n---\nhelper\n",
                    "scripts/context7.sh": "#!/bin/sh\nprintf 'helper works\\n'\n",
                    "UPSTREAM.md": "Imported baseline; intentional local changes allowed.\n",
                    "LICENSE": "upstream license fixture\n"}
        for relative, value in contents.items():
            self.write(".agents/skills/context7/" + relative, value)
        source = self.root / ".agents/skills/context7/scripts/context7.sh"
        source.chmod(0o755)
        output = self.root / "release"
        result = self.run_cli("--output", output)
        self.assertEqual(result.returncode, 0, result.stderr)
        exported = output / "skills/context7/scripts/context7.sh"
        self.assertEqual(exported.stat().st_mode & 0o777, 0o755)
        self.assertEqual(source.stat().st_mode & 0o777, 0o755)
        self.assertEqual(source.read_bytes(), exported.read_bytes())
        execution = subprocess.run([str(exported)], capture_output=True, text=True)
        self.assertEqual((execution.returncode, execution.stdout), (0, "helper works\n"))
        release = json.loads(result.stdout)
        self.assertEqual(release["files"]["skills/context7/scripts/context7.sh"]["mode"], 0o755)
        self.assertEqual((output / "skills/context7/UPSTREAM.md").read_text(), contents["UPSTREAM.md"])
        self.assertEqual((output / "skills/context7/LICENSE").read_text(), contents["LICENSE"])
        self.assertEqual(release["skills"]["context7"], "vendored dotfiles; see UPSTREAM.md")

    def test_local_bundle_is_refreshable_but_refuses_unowned_edits(self):
        self.assertEqual(self.run_cli("--local-plugin").returncode, 0)
        self.assertEqual(self.run_cli("--local-plugin").returncode, 0)
        self.write(".agents/instructions/design.md", "# Updated shared design\n")
        self.assertEqual(self.run_cli("--local-plugin").returncode, 0)
        bundle = self.root / "amp/plugins/harness/skills/working-with-evidence"
        self.assertEqual((bundle / "references/design.md").read_text(), "# Updated shared design\n")
        (bundle / "SKILL.md").write_text("do not destroy my edit")
        result = self.run_cli("--local-plugin")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("modified", result.stderr)
        self.assertEqual((bundle / "SKILL.md").read_text(), "do not destroy my edit")

    def test_wrong_designer_model_is_a_release_error(self):
        self.write("amp/plugins/harness/role-briefs.json", json.dumps({"designer": "Design assigned UI."}))
        self.write("pi/settings.json", json.dumps({"subagents": {"agentOverrides": {
            "designer": {"model": "claude-bridge/claude-sonnet-5-5", "thinking": "high"},
        }}}))
        result = self.run_cli("--dry-run")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Designer must remain Claude Opus 5.5/high", result.stderr)

    def test_amp_overrides_change_catalog_without_changing_pi_or_claude_subscription_routes(self):
        pi_settings = (self.root / "pi/settings.json").read_bytes()
        self.write("amp/plugins/harness/model-overrides.json", json.dumps({
            "worker": {"model": "claude-bridge/claude-opus-5-5", "thinking": "high"},
        }))
        self.assertEqual(self.run_cli("--local-plugin").returncode, 0)
        catalog = (self.root / "amp/plugins/harness/skills/working-with-evidence/references/role-catalog.ts").read_text()
        definitions = json.loads(catalog.split("export const roleCatalog = ")[1].removesuffix(" as const\n"))
        self.assertEqual(definitions[1], {"name": "worker", "execution": "native", "model": "external-agent:claude-code",
                                          "features": ["model:claude-opus-5-5", "effort:high"],
                                          "instructions": "Implement assigned task."})
        self.assertEqual((self.root / "pi/settings.json").read_bytes(), pi_settings)
        routes = (self.root / "amp/plugins/harness/skills/working-with-evidence/references/model-routes.md").read_text()
        self.assertIn("| worker | openai/gpt-6.1-sol | high | external-agent:claude-code | model:claude-opus-5-5, effort:high |", routes)
        self.write("amp/plugins/harness/model-overrides.json", json.dumps({
            "unknown": {"model": "openai/gpt-6.1-sol", "thinking": "high"},
        }))
        result = self.run_cli("--dry-run")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Unknown Amp role override", result.stderr)
        self.write("amp/plugins/harness/model-overrides.json", json.dumps({
            "designer": {"model": "deepseek/deepseek-v4.1-flash", "thinking": "high"},
        }))
        result = self.run_cli("--dry-run")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Designer must remain Claude Opus 5.5/high", result.stderr)

    def test_role_catalog_tracks_canonical_route_changes_and_refuses_missing_briefs(self):
        self.write("pi/settings.json", json.dumps({"subagents": {"agentOverrides": {
            "designer": {"model": "claude-bridge/claude-opus-5-5", "thinking": "high"},
            "worker": {"model": "openai/gpt-6-astra", "thinking": "medium"},
        }}}))
        self.assertEqual(self.run_cli("--local-plugin").returncode, 0)
        catalog = (self.root / "amp/plugins/harness/skills/working-with-evidence/references/role-catalog.ts").read_text()
        definitions = json.loads(catalog.split("export const roleCatalog = ")[1].removesuffix(" as const\n"))
        self.assertEqual(definitions[1]["model"], "openai/gpt-6-astra")
        self.assertEqual(definitions[1]["reasoningEffort"], "medium")
        self.write("amp/plugins/harness/role-briefs.json", json.dumps({"designer": "Design assigned UI."}))
        result = self.run_cli("--dry-run")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("exactly one Amp role brief", result.stderr)

    def test_required_binary_and_external_symlink_cannot_be_published(self):
        binary = self.root / ".agents/skills/working-with-evidence/image.png"
        binary.write_bytes(b"\x89PNG\0binary")
        self.assertNotEqual(self.run_cli("--dry-run").returncode, 0)
        binary.unlink()
        external = Path(self.temporary.name) / "private.md"
        external.write_text("not a public source")
        (binary.parent / "external.md").symlink_to(external)
        result = self.run_cli("--dry-run")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("escapes dotfiles", result.stderr)

    def test_optional_binary_skill_is_explicitly_excluded_not_silently_served(self):
        (self.root / ".agents/skills/another/image.png").write_bytes(b"\x89PNG\0binary")
        result = self.run_cli("--dry-run")
        self.assertEqual(result.returncode, 0, result.stderr)
        release = json.loads(result.stdout)
        self.assertNotIn("another", release["skills"])
        self.assertIn("Binary file", release["excluded"]["another"])


if __name__ == "__main__":
    unittest.main()
