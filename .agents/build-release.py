#!/usr/bin/env python3
"""Build local Amp resources or a reviewable, never-pushed personal release."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / ".agents/skills/working-with-evidence"
PLUGIN = ROOT / "amp/plugins/harness"
MARKER = ".source-manifest.json"
GLOBAL_GUIDANCE_LIMIT = 8000


def digest(data):
    return hashlib.sha256(data).hexdigest()


def files(source):
    result = {}
    for file in sorted(source.rglob("*")):
        if file.name == "__pycache__" or "__pycache__" in file.parts:
            continue
        resolved = file.resolve(strict=True)
        if not resolved.is_relative_to(ROOT):
            raise ValueError(f"Source escapes dotfiles: {file}")
        if resolved.is_dir():
            if file.is_symlink():
                raise ValueError(f"Directory symlink is not a publishable source: {file}")
            continue
        if not resolved.is_file():
            raise ValueError(f"Not a regular source file: {file}")
        data = resolved.read_bytes()
        if b"\0" in data:
            raise ValueError(f"Binary file cannot be served as an Amp global skill: {file}")
        data.decode("utf-8")
        if file.name.startswith(".env") or file.name in {"auth.json", "credentials.json"}:
            raise ValueError(f"Sensitive filename in release source: {file}")
        result[file.relative_to(source).as_posix()] = (data, resolved.stat().st_mode & 0o777)
    return result


def manifest(entries):
    return {name: {"sha256": digest(data), "mode": mode} for name, (data, mode) in sorted(entries.items())}


def write_entries(destination, entries):
    destination.mkdir(parents=True, exist_ok=False)
    for relative, (data, mode) in entries.items():
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        target.chmod(mode)


def core_entries():
    entries = files(CORE)
    settings = json.loads((ROOT / "pi/settings.json").read_text())
    routes = settings["subagents"]["agentOverrides"]
    briefs = json.loads((PLUGIN / "role-briefs.json").read_text())
    overrides = json.loads((PLUGIN / "model-overrides.json").read_text())
    if set(routes) != set(briefs):
        raise ValueError("Every canonical role must have exactly one Amp role brief.")
    if set(overrides) - set(routes):
        raise ValueError(f"Unknown Amp role override: {sorted(set(overrides) - set(routes))}")
    agents = []
    designer = overrides.get("designer", routes["designer"])
    if designer != {"model": "claude-bridge/claude-opus-5-5", "thinking": "high"}:
        raise ValueError("Designer must remain Claude Opus 5.5/high in the effective Amp routes.")
    lines = ["# Personal model routes", "", "Generated from `pi/settings.json` plus `amp/plugins/harness/model-overrides.json`; do not edit this packaged view.", "",
             "| Role | Pi model | Pi thinking | Amp model/mode | Amp features |",
             "| --- | --- | --- | --- | --- |"]
    for name, route in routes.items():
        amp_route = overrides.get(name, route)
        model = amp_route["model"]
        thinking = amp_route.get("thinking", "medium")
        if model.startswith("claude-bridge/") or name.startswith("claude-code"):
            mode = "external-agent:claude-code"
            features = f"model:{model.split('/')[-1]}, effort:{thinking}"
        elif model.startswith(("openai/", "deepseek/")):
            mode = model
            features = "[]"
        else:
            raise ValueError(f"No verified Amp model mapping for {name}: {model}")
        if thinking not in {"low", "medium", "high"}:
            raise ValueError(f"Unsupported Amp role effort for {name}: {thinking}")
        if not isinstance(briefs[name], str) or not briefs[name].strip():
            raise ValueError(f"Missing Amp role brief for {name}")
        if mode == "external-agent:claude-code":
            if not model.split('/')[-1].startswith("claude-"):
                raise ValueError(f"No verified Claude subscription mapping for {name}: {model}")
            agents.append({"name": name, "execution": "native", "model": mode,
                           "features": [f"model:{model.split('/')[-1]}", f"effort:{thinking}"],
                           "instructions": briefs[name]})
        else:
            agents.append({"name": name, "execution": "custom", "model": mode,
                           "reasoningEffort": thinking, "features": [], "instructions": briefs[name]})
        lines.append(f"| {name} | {route['model']} | {route.get('thinking', 'medium')} | {mode} | {features} |")
    lines += ["", "Use these routes only when delegation is justified, within the shared review budget. "
              "Native Amp Task inherits its parent; use a correctly scoped native child thread for an explicit model. "
              "Amp overrides do not change Pi settings. Custom agents set effort from the effective route; native model launches do not assert effort parity. "
              "Verify actual model availability and resolved receipts; never silently fall back or change billing.", ""]
    entries["references/model-routes.md"] = ("\n".join(lines).encode(), 0o644)
    entries["references/role-catalog.ts"] = (
        ("// Generated by .agents/build-release.py from Pi routes, Amp overrides, and role briefs.\n"
         "export const roleCatalog = " + json.dumps(agents, indent=2) + " as const\n").encode(), 0o644)
    return entries


def local_plugin():
    destination = PLUGIN / "skills/working-with-evidence"
    entries = core_entries()
    identity = {"generator": ".agents/build-release.py", "files": manifest(entries)}
    if destination.is_symlink():
        raise ValueError(f"Refusing symlink bundle: {destination}")
    if destination.exists():
        marker = destination / MARKER
        if not marker.is_file() or marker.is_symlink():
            raise ValueError(f"Unowned generated bundle: {destination}")
        previous = json.loads(marker.read_text())
        actual = {name: value for name, value in files(destination).items() if name != MARKER}
        if previous.get("generator") != identity["generator"] or previous.get("files") != manifest(actual):
            raise ValueError("Generated Amp bundle was modified; preserve those edits before rebuilding.")
        if previous == identity:
            print("Amp core bundle is current.")
            return
    with tempfile.TemporaryDirectory(prefix="harness-build-", dir=PLUGIN / "skills") as stage:
        prepared = Path(stage) / "working-with-evidence"
        write_entries(prepared, entries)
        (prepared / MARKER).write_text(json.dumps(identity, indent=2) + "\n")
        if destination.exists():
            shutil.rmtree(destination)
        prepared.rename(destination)
    print(f"Built Amp core bundle from shared source: {digest(json.dumps(identity, sort_keys=True).encode())}")


def global_guidance():
    instructions = ROOT / ".agents/instructions"
    always = (instructions / "always.md").read_text()
    always = always.replace("@~/.agents/instructions/review-workflow.md", "")
    for name, label in [("review-workflow", "workflow"), ("evidence", "evidence"), ("design", "design"),
                        ("pull-requests", "pull-requests")]:
        reference = f"the bundled `references/{label}.md` in `harness:working-with-evidence`"
        always = always.replace(f"`~/.agents/instructions/{name}.md`", reference)
        always = always.replace(f"~/.agents/instructions/{name}.md",
                                reference)
    always = always.replace("`~/.agents/skills/code-style/SKILL.md`", "the installed `code-style` skill")
    always = always.replace("~/.agents/skills/code-style/SKILL.md", "the installed code-style skill")
    guidance = ("<!-- Generated from dotfiles; edit the source, not this release. -->\n\n"
                "Load `harness:working-with-evidence` before reading its bundled policy references. "
                "They are the full shared policies; this entrypoint does not replace them.\n\n" + always)
    if len(guidance) > GLOBAL_GUIDANCE_LIMIT:
        raise ValueError("Generated Global AGENTS exceeds Amp's 8,000-character limit.")
    return guidance.encode()


def release_entries():
    catalog = json.loads((ROOT / ".agents/skill-catalog.json").read_text())
    with tempfile.TemporaryDirectory(prefix="harness-release-check-") as home:
        check = subprocess.run(["node", str(ROOT / ".agents/install-skills"), "--dry-run"],
                               cwd=ROOT, env={**os.environ, "HOME": home}, capture_output=True, text=True)
    if check.returncode:
        raise ValueError(f"Catalog validation failed:\n{check.stdout}{check.stderr}")
    entries = {}
    provenance = {}
    excluded = {}
    sources = {directory.name: directory for directory in sorted((ROOT / catalog["local"]["directory"]).iterdir())
               if directory.is_dir() and (directory / "SKILL.md").is_file()}
    required = set(catalog["portableRequired"])
    for name, source in sorted(sources.items()):
        provenance[name] = "canonical dotfiles"
        if (source / "UPSTREAM.md").is_file():
            provenance[name] = "vendored dotfiles; see UPSTREAM.md"
        if name in catalog["selective"]:
            excluded[name] = "selective / explicit opt-in only"
            continue
        if name in catalog["portableExclude"]:
            excluded[name] = "host capability profile only"
            continue
        try:
            contents = files(source)
        except (UnicodeError, ValueError) as error:
            if name in required:
                raise
            excluded[name] = str(error)
            continue
        metadata = contents["SKILL.md"][0].decode()
        if f"\nname: {name}\n" not in metadata:
            raise ValueError(f"Skill name does not match directory: {name}")
        for relative, value in contents.items():
            entries[f"skills/{name}/{relative}"] = value
    for relative, value in core_entries().items():
        entries[f"skills/working-with-evidence/{relative}"] = value
    served = {name.split("/")[1] for name in entries}
    if required - served:
        raise ValueError(f"Missing required portable skills: {sorted(required - served)}")
    for relative, value in files(PLUGIN / "skills/using-amp-harness").items():
        entries[f"plugins/harness/skills/using-amp-harness/{relative}"] = value
    for relative, value in core_entries().items():
        entries[f"plugins/harness/skills/working-with-evidence/{relative}"] = value
    entries["plugins/harness/index.ts"] = ((PLUGIN / "index.ts").read_bytes(), 0o644)
    entries["AGENTS.md"] = (global_guidance(), 0o644)
    return entries, {name: provenance[name] for name in sorted(served)}, excluded


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local-plugin", action="store_true", help="Refresh only the owned local Amp core bundle")
    parser.add_argument("--dry-run", action="store_true", help="Validate and print release manifest; never writes or publishes")
    parser.add_argument("--output", type=Path, help="Create a new release directory; refuses existing paths")
    args = parser.parse_args()
    if args.local_plugin:
        if args.output or args.dry_run:
            parser.error("--local-plugin cannot be combined with release options")
        return local_plugin()
    if not args.dry_run and args.output is None:
        parser.error("use --dry-run or --output NEW_DIRECTORY")
    if args.output and (args.output.exists() or args.output.is_symlink()):
        parser.error("release output already exists; refusing to overwrite")
    entries, provenance, excluded = release_entries()
    identity = manifest(entries)
    receipt = {"schema": 1, "releaseSha256": digest(json.dumps(identity, sort_keys=True).encode()),
               "files": identity, "skills": provenance, "excluded": excluded, "published": False}
    if args.output and not args.dry_run:
        write_entries(args.output, entries)
        (args.output / "manifest.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        print(f"Release build failed: {error}", file=sys.stderr)
        sys.exit(1)
