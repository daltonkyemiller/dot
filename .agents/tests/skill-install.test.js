import { afterEach, expect, test } from "bun:test";
import fs from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const repository = resolve(import.meta.dir, "../..");
const nodeExecutable = spawnSync("node", ["-p", "process.execPath"], { encoding: "utf8" }).stdout.trim();
const fixtures = [];
afterEach(() => {
  for (const directory of fixtures.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function write(file, value) {
  fs.mkdirSync(resolve(file, ".."), { recursive: true });
  fs.writeFileSync(file, value);
}

function fixture() {
  const directory = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), "shared-skills-test-")));
  fixtures.push(directory);
  const root = join(directory, "dotfiles");
  const home = join(directory, "home");
  fs.mkdirSync(home);
  for (const file of [".agents/install-skills", ".agents/install", "omp/install-skills"]) {
    write(join(root, file), fs.readFileSync(join(repository, file)));
    fs.chmodSync(join(root, file), 0o755);
  }
  const catalog = JSON.parse(fs.readFileSync(join(repository, ".agents/skill-catalog.json"), "utf8"));
  catalog.selective = { "landing-page-design": "fixture opt-in" };
  write(join(root, ".agents/skill-catalog.json"), JSON.stringify(catalog));
  write(join(root, "AGENTS.md"), "shared instructions\n");
  write(join(root, ".agents/instructions/evidence.md"), "single editable policy\n");
  const source = join(root, ".agents/skills");
  for (const name of ["local", "external", "landing-page-design"]) write(join(source, name, "SKILL.md"), `${name} bytes\n`);
  write(join(source, "external/UPSTREAM.md"), "Imported from example/skills at a known revision.\n");
  write(join(source, "external/LICENSE"), "upstream license fixture\n");
  write(join(source, "local/helper.sh"), "#!/bin/sh\nprintf 'local works\\n'\n");
  fs.chmodSync(join(source, "local/helper.sh"), 0o755);
  fs.mkdirSync(join(source, "local/reference"));
  fs.symlinkSync("../../../instructions/evidence.md", join(source, "local/reference/evidence.md"));
  const target = join(home, ".agents/skills");
  const run = (...args) => spawnSync(nodeExecutable, [join(root, ".agents/install-skills"), ...args], { env: { ...process.env, HOME: home, PATH: "" }, encoding: "utf8" });
  const instructions = (...args) => spawnSync("bash", [join(root, ".agents/install"), ...args], { env: { ...process.env, HOME: home }, encoding: "utf8" });
  return { root, home, source, target, run, instructions };
}

function backup(home, name) {
  const directory = fs.readdirSync(join(home, ".agents")).find(entry => entry.startsWith(`${name}.before-dotfiles`));
  expect(directory).toBeDefined();
  return join(home, ".agents", directory, name);
}

test("dry-run is non-mutating and skips selective skills without any dependency configuration", () => {
  const { home, run } = fixture();
  const result = run("--dry-run");
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("Would link:");
  expect(result.stdout).toContain("Selective (not installed or removed): landing-page-design");
  expect(fs.readdirSync(home)).toEqual([]);
});

test("authored and vendored skills link to one directory, preserving companions, modes and idempotence", () => {
  const { source, target, home, run } = fixture();
  expect(run().status).toBe(0);
  for (const name of ["local", "external"]) expect(fs.readlinkSync(join(target, name))).toBe(join(source, name));
  expect(fs.readFileSync(join(target, "external/LICENSE"), "utf8")).toBe("upstream license fixture\n");
  expect(fs.readFileSync(join(target, "external/UPSTREAM.md"), "utf8")).toContain("example/skills");
  expect(fs.readFileSync(join(target, "local/reference/evidence.md"), "utf8")).toBe("single editable policy\n");
  expect(fs.statSync(join(target, "local/helper.sh")).mode & 0o777).toBe(0o755);
  const execution = spawnSync(join(target, "local/helper.sh"), [], { encoding: "utf8" });
  expect([execution.status, execution.stdout]).toEqual([0, "local works\n"]);
  expect(fs.existsSync(join(home, ".claude"))).toBe(false);
  expect(fs.existsSync(join(target, "landing-page-design"))).toBe(false);
  const before = fs.lstatSync(join(target, "local")).ino;
  expect(run().status).toBe(0);
  expect(fs.lstatSync(join(target, "local")).ino).toBe(before);
  expect(fs.readdirSync(join(home, ".agents"))).toEqual(["skills"]);
});

test("vendored skills are editable canonical sources rather than immutable cache copies", () => {
  const { source, target, run } = fixture();
  expect(run().status).toBe(0);
  write(join(source, "external/SKILL.md"), "intentional local improvement\n");
  expect(run().status).toBe(0);
  expect(fs.readFileSync(join(target, "external/SKILL.md"), "utf8")).toBe("intentional local improvement\n");
  expect(fs.readFileSync(join(target, "external/UPSTREAM.md"), "utf8")).toContain("known revision");
});

test("auto-discovers a newly added skill without editing catalog", () => {
  const { source, target, run } = fixture();
  write(join(source, "working-with-evidence/SKILL.md"), "new canonical core\n");
  expect(run().status).toBe(0);
  expect(fs.readlinkSync(join(target, "working-with-evidence"))).toBe(join(source, "working-with-evidence"));
});

test("migrates only exact directory copies, retaining a full backup", () => {
  const { source, target, home, run } = fixture();
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(join(source, "local"), join(target, "local"), { recursive: true, verbatimSymlinks: true });
  expect(run().status).toBe(0);
  expect(fs.lstatSync(join(target, "local")).isSymbolicLink()).toBe(true);
  expect(fs.readFileSync(join(backup(home, "local"), "helper.sh"), "utf8")).toContain("printf");
});

test("changed or obsolete directory files refuse before any install; force backs them up", () => {
  const { target, home, run } = fixture();
  write(join(target, "external/SKILL.md"), "custom user change\n");
  write(join(target, "external/obsolete.txt"), "keep this too\n");
  expect(run().stderr).toContain("Conflict:");
  expect(fs.existsSync(join(target, "local"))).toBe(false);
  expect(run("--dry-run", "--force").status).toBe(0);
  expect(fs.readdirSync(join(home, ".agents"))).toEqual(["skills"]);
  expect(run("--force").status).toBe(0);
  const saved = backup(home, "external");
  expect(fs.readFileSync(join(saved, "obsolete.txt"), "utf8")).toBe("keep this too\n");
  expect(fs.existsSync(join(target, "external/obsolete.txt"))).toBe(false);
});

test("never writes through conflicting links, including dangling links", () => {
  const { root, target, home, run } = fixture();
  const foreign = join(root, "foreign");
  write(join(foreign, "SKILL.md"), "foreign bytes\n");
  fs.mkdirSync(target, { recursive: true });
  fs.symlinkSync(foreign, join(target, "local"));
  fs.symlinkSync(join(root, "missing"), join(target, "external"));
  expect(run().stderr).toContain("Conflict:");
  expect(run("--force").status).toBe(0);
  expect(fs.readlinkSync(backup(home, "local"))).toBe(foreign);
  expect(fs.readlinkSync(backup(home, "external"))).toBe(join(root, "missing"));
  expect(fs.readFileSync(join(foreign, "SKILL.md"), "utf8")).toBe("foreign bytes\n");
});

test("unknown, retired, tool-owned and Claude copies remain untouched, with diagnostics", () => {
  const { target, home, run } = fixture();
  for (const name of ["unknown", "dialkit", "nucleo-icons", "landing-page-design"]) write(join(target, name, "SKILL.md"), name);
  fs.symlinkSync("/definitely/not/a/skill", join(target, "broken"));
  const claude = join(home, ".claude/skills/local/SKILL.md");
  write(claude, "old Claude copy");
  const result = run("--force");
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("Broken link (shared, preserved)");
  expect(result.stdout).toContain("Duplicate catalog (unmanaged Claude copy, preserved)");
  for (const name of ["unknown", "dialkit", "nucleo-icons", "landing-page-design"]) expect(fs.readFileSync(join(target, name, "SKILL.md"), "utf8")).toBe(name);
  expect(fs.readlinkSync(join(target, "broken"))).toBe("/definitely/not/a/skill");
  expect(fs.readFileSync(claude, "utf8")).toBe("old Claude copy");
});

test("explicit selective opt-in links the canonical source without changing its contents", () => {
  const { source, target, run } = fixture();
  expect(run("--include", "landing-page-design").status).toBe(0);
  expect(fs.readlinkSync(join(target, "landing-page-design"))).toBe(join(source, "landing-page-design"));
  expect(fs.readFileSync(join(target, "landing-page-design/SKILL.md"), "utf8")).toBe("landing-page-design bytes\n");
});

test("canonical source inside a selected destination is refused before mutation", () => {
  const { root, source, home, target, run } = fixture();
  fs.mkdirSync(target, { recursive: true });
  fs.renameSync(source, join(target, "external"));
  write(join(root, ".agents/skill-catalog.json"), JSON.stringify({ local: { directory: "../home/.agents/skills/external" }, selective: {} }));
  const result = run("--force");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Source and destination overlap:");
  expect(fs.readFileSync(join(target, "external/external/SKILL.md"), "utf8")).toBe("external bytes\n");
  expect(fs.readdirSync(join(home, ".agents"))).toEqual(["skills"]);
});

test("symlink ancestors refuse even under force", () => {
  const { root, home, run, instructions } = fixture();
  const foreign = join(root, "foreign");
  fs.mkdirSync(foreign);
  fs.symlinkSync(foreign, join(home, ".agents"));
  expect(run("--force").stderr).toContain("symlink ancestor");
  expect(instructions("--force").stderr).toContain("symlink ancestor");
  expect(fs.readdirSync(foreign)).toEqual([]);
});

test("shared instructions dry-run/install/idempotence do not own agent endpoints", () => {
  const { root, home, instructions } = fixture();
  expect(instructions("--dry-run").status).toBe(0);
  expect(fs.readdirSync(home)).toEqual([]);
  expect(instructions().status).toBe(0);
  expect(instructions().status).toBe(0);
  expect(fs.readlinkSync(join(home, ".agents/instructions"))).toBe(join(root, ".agents/instructions"));
  expect(fs.readlinkSync(join(home, ".agents/AGENTS.md"))).toBe(join(root, "AGENTS.md"));
  expect(fs.readdirSync(home)).toEqual([".agents"]);
});

test("instruction conflicts preflight both links and force preserves originals", () => {
  const { home, instructions } = fixture();
  write(join(home, ".agents/AGENTS.md"), "custom entry");
  expect(instructions().status).toBe(1);
  expect(fs.existsSync(join(home, ".agents/instructions"))).toBe(false);
  expect(instructions("--force").status).toBe(0);
  expect(fs.readFileSync(backup(home, "AGENTS.md"), "utf8")).toBe("custom entry");
});

test("legacy OMP entry only delegates to the shared public command", () => {
  const { root, home } = fixture();
  const result = spawnSync("bash", [join(root, "omp/install-skills"), "--dry-run"], { env: { ...process.env, HOME: home }, encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(result.stderr).toContain("Legacy compatibility entry");
  expect(result.stdout).toContain("Would link:");
  expect(fs.readdirSync(home)).toEqual([]);
});
