import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";
import register from "../extensions/engineering-harness.ts";

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function harness(child = undefined) {
  const handlers = new Map();
  const commands = new Map();
  const messages = [];
  const notifications = [];
  const previousChild = process.env.PI_SUBAGENT_CHILD;
  try {
    if (child === undefined) delete process.env.PI_SUBAGENT_CHILD;
    else process.env.PI_SUBAGENT_CHILD = child;
    register({
      on: (name, handler) => handlers.set(name, handler),
      registerCommand: (name, command) => commands.set(name, command),
      sendUserMessage: (content, options) => messages.push({ content, options }),
    });
  } finally {
    if (previousChild === undefined) delete process.env.PI_SUBAGENT_CHILD;
    else process.env.PI_SUBAGENT_CHILD = previousChild;
  }
  return {
    handlers, commands, messages, notifications,
    context: { ui: { notify: (...args) => notifications.push(args) } },
  };
}

test("native reminder references the core without classifying ordinary language or scheduling review", () => {
  const fixture = harness();
  assert.deepEqual([...fixture.handlers.keys()], ["before_agent_start"]);
  const beforeStart = fixture.handlers.get("before_agent_start");
  const first = beforeStart({ messageType: "user", prompt: "just get it working; review later" });
  const second = beforeStart({ messageType: "user", prompt: "production-ready, rigorous" });
  assert.deepEqual(first, second);
  assert.equal(first.message.display, false);
  for (const path of ["review-workflow.md", "evidence.md", "design.md", "working-with-evidence/SKILL.md"]) {
    assert.ok(first.message.content.includes(path));
  }
  assert.ok(first.message.content.length < 600);
  assert.equal(beforeStart({ messageType: "custom" }), undefined);
  assert.deepEqual(fixture.messages, []);
});

test("documented pi-subagents child marker skips reminders and command registration", () => {
  const child = harness("1");
  assert.equal(child.handlers.size, 0);
  assert.equal(child.commands.size, 0);
  assert.equal(harness("0").handlers.size, 1);
});

for (const [choice, expected] of [
  ["mvp", "MVP engineering workflow"],
  ["standard", "Standard engineering workflow"],
  ["rigorous", "Rigorous engineering workflow"],
  ["review", "deferred artifact now"],
]) {
  test(`/workflow ${choice} sends task-scoped intent into native user context`, async () => {
    const fixture = harness();
    await fixture.commands.get("workflow").handler(` ${choice.toUpperCase()} `, fixture.context);
    assert.equal(fixture.messages.length, 1);
    const message = fixture.messages[0];
    assert.ok(message.content.includes(expected));
    assert.ok(message.content.includes("~/.agents/instructions/review-workflow.md"));
    assert.ok(message.content.includes("session summaries"));
    assert.ok(message.content.includes("do not reset the budget"));
    assert.deepEqual(message.options, { deliverAs: "followUp" });
    assert.deepEqual(fixture.notifications, []);
  });
}

test("invalid command arguments do not launch a turn or interpret prose as a mode", async () => {
  const fixture = harness();
  for (const input of ["", "mvp implement everything", "be rigorous", "unknown"]) {
    await fixture.commands.get("workflow").handler(input, fixture.context);
  }
  assert.equal(fixture.notifications.length, 4);
  assert.deepEqual(fixture.messages, []);
});

function installationFixture(run) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "pi-engineering-install-")));
  try {
    const checkout = join(directory, "dot");
    const home = join(directory, "home");
    mkdirSync(join(checkout, ".agents/skills/working-with-evidence"), { recursive: true });
    mkdirSync(join(checkout, ".agents/agents"));
    writeFileSync(join(checkout, ".agents/agents/designer.md"), "Designer fixture\n");
    mkdirSync(join(home, ".local/bin"), { recursive: true });
    mkdirSync(join(home, ".agents"));
    symlinkSync(join(checkout, ".agents/skills"), join(home, ".agents/skills"));
    cpSync(join(repository, "pi"), join(checkout, "pi"), { recursive: true });
    cpSync(join(repository, "AGENTS.md"), join(checkout, "AGENTS.md"));
    cpSync(join(repository, ".agents/install"), join(checkout, ".agents/install"));
    mkdirSync(join(checkout, ".agents/instructions"));
    writeFileSync(join(checkout, ".agents/skills/working-with-evidence/SKILL.md"), "---\nname: working-with-evidence\ndescription: Test discovery\n---\n");
    writeFileSync(join(home, ".local/bin/pi"), '#!/bin/sh\nprintf "%s\\n" "$*" >> "$HOME/pi-calls"\n', { mode: 0o755 });
    const install = (...args) => spawnSync("bash", [join(checkout, "pi/install"), ...args], {
      env: { ...process.env, HOME: home }, encoding: "utf8",
    });
    run({ checkout, home, install });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("installer invokes shared setup, links native resources, is idempotent, and preserves private state", () => {
  installationFixture(({ checkout, home, install }) => {
    const agent = join(home, ".pi/agent");
    const preserved = ["auth.json", "sessions/keep.jsonl", "cache/keep", "extensions/unrelated.ts", "agents/unrelated.md", "models-store.json"];
    for (const path of preserved) {
      mkdirSync(dirname(join(agent, path)), { recursive: true });
      writeFileSync(join(agent, path), path);
    }
    for (let iteration = 0; iteration < 2; iteration++) {
      const result = install();
      assert.equal(result.status, 0, result.stderr);
    }
    for (const [target, source] of [
      [".pi/agent/AGENTS.md", "AGENTS.md"],
      [".agents/instructions", ".agents/instructions"],
      [".pi/agent/agents/designer.md", ".agents/agents/designer.md"],
      [".pi/agent/extensions/engineering-harness.ts", "pi/extensions/engineering-harness.ts"],
      [".pi/agent/prompts/review-loop.md", "pi/prompts/review-loop.md"],
      [".pi/agent/extensions/image-lightbox.ts", "pi/extensions/image-lightbox.ts"],
    ]) {
      assert.equal(readlinkSync(join(home, target)), join(checkout, source));
    }
    for (const path of preserved) assert.equal(readFileSync(join(agent, path), "utf8"), path);
    assert.equal(existsSync(join(agent, "skills/working-with-evidence")), false);
    assert.equal(readFileSync(join(home, "pi-calls"), "utf8"), "update --extensions\nupdate --extensions\n");
  });
});

test("--skip-update links local configuration without invoking Pi", () => {
  installationFixture(({ home, install }) => {
    const result = install("--skip-update");
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(home, "pi-calls")), false);
    assert.ok(existsSync(join(home, ".pi/agent/extensions/engineering-harness.ts")));
    assert.ok(existsSync(join(home, ".pi/agent/agents/designer.md")));
  });
});

test("installer refuses conflicts, then --force backs them up and forwards force to shared setup", () => {
  installationFixture(({ home, install }) => {
    const shared = join(home, ".agents/instructions");
    const target = join(home, ".pi/agent/AGENTS.md");
    mkdirSync(shared, { recursive: true });
    writeFileSync(join(shared, "keep"), "shared-original");
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, "pi-original");
    assert.equal(install().status, 1);
    assert.equal(existsSync(join(home, "pi-calls")), false);
    const result = install("--force");
    assert.equal(result.status, 0, result.stderr);
    const backup = readdirSync(dirname(target)).find((name) => name.startsWith("AGENTS.md.before-dotfiles."));
    assert.equal(readFileSync(join(dirname(target), backup, "AGENTS.md"), "utf8"), "pi-original");
    const sharedBackup = readdirSync(dirname(shared)).find((name) => name.startsWith("instructions.before-dotfiles."));
    assert.equal(readFileSync(join(dirname(shared), sharedBackup, "instructions/keep"), "utf8"), "shared-original");
  });
});

const installRoot = join(homedir(), ".pi/agent/install");
const versionFile = join(installRoot, "current-version");
const hasInstalledPi = existsSync(versionFile);

test("installed Pi applies the package prompt filter while discovering the personal replacement", { skip: !hasInstalledPi }, async () => {
  const version = readFileSync(versionFile, "utf8").trim();
  const core = join(installRoot, "releases", version, "node_modules/@earendil-works/pi-coding-agent/dist/core");
  const { DefaultPackageManager } = await import(pathToFileURL(join(core, "package-manager.js")));
  const { loadPromptTemplates } = await import(pathToFileURL(join(core, "prompt-templates.js")));
  const settings = JSON.parse(readFileSync(join(repository, "pi/settings.json"), "utf8"));
  const entry = settings.packages.find((item) => typeof item === "object" && item.source === "npm:pi-subagents");
  assert.ok(entry, "pi-subagents needs an explicit prompt filter");
  const packageRoot = join(homedir(), ".pi/agent/npm/node_modules/pi-subagents");
  assert.ok(existsSync(packageRoot), "installed pi-subagents is required for this compatibility check");
  const manager = new DefaultPackageManager({ cwd: repository, agentDir: join(homedir(), ".pi/agent"), settingsManager: {} });
  const prompts = new Map();
  manager.applyPackageFilter(packageRoot, entry.prompts, "prompts", prompts, { source: entry.source, scope: "user", origin: "package" });
  const bundledReview = join(packageRoot, "prompts/review-loop.md");
  assert.equal(prompts.get(bundledReview).enabled, false);
  assert.ok([...prompts].some(([path, resource]) => path !== bundledReview && resource.enabled), "other packaged prompts remain enabled");
  const loaded = loadPromptTemplates({ cwd: repository, agentDir: join(repository, "pi"), promptPaths: [], includeDefaults: true });
  const replacement = loaded.templates.find((prompt) => prompt.name === "review-loop");
  assert.ok(replacement.content.includes("~/.agents/instructions/review-workflow.md"));
  assert.ok(replacement.content.includes("does not reset prior launches"));
  assert.ok(!replacement.content.includes("3 review rounds"));
});

test("installed Pi loads the adapter and discovers native context, shared skill, and prompt", { skip: !hasInstalledPi }, async () => {
  const version = readFileSync(versionFile, "utf8").trim();
  const core = join(installRoot, "releases", version, "node_modules/@earendil-works/pi-coding-agent/dist/core");
  const { loadExtensions } = await import(pathToFileURL(join(core, "extensions/loader.js")));
  const { loadProjectContextFiles } = await import(pathToFileURL(join(core, "resource-loader.js")));
  const { loadSkills } = await import(pathToFileURL(join(core, "skills.js")));
  const { loadPromptTemplates } = await import(pathToFileURL(join(core, "prompt-templates.js")));
  const loaded = await loadExtensions([join(repository, "pi/extensions/engineering-harness.ts")], repository);
  assert.deepEqual(loaded.errors, []);
  assert.equal(loaded.extensions.length, 1);
  assert.ok(loaded.extensions[0].commands.has("workflow"));
  assert.equal(loaded.extensions[0].tools.size, 0);
  installationFixture(({ home, install }) => {
    const result = install();
    assert.equal(result.status, 0, result.stderr);
    const agentDir = join(home, ".pi/agent");
    const context = loadProjectContextFiles({ cwd: home, agentDir });
    assert.ok(context.some((file) => file.path === join(agentDir, "AGENTS.md")));
    const sharedSkills = join(home, ".agents/skills");
    const duplicate = join(home, "same-skills");
    symlinkSync(sharedSkills, duplicate);
    const skills = loadSkills({ cwd: home, agentDir, skillPaths: [sharedSkills, duplicate], includeDefaults: true });
    assert.equal(skills.skills.filter((skill) => skill.name === "working-with-evidence").length, 1);
    assert.ok(!skills.diagnostics.some((diagnostic) => diagnostic.type === "collision"));
    const prompts = loadPromptTemplates({ cwd: home, agentDir, promptPaths: [], includeDefaults: true });
    assert.ok(prompts.templates.some((prompt) => prompt.name === "review-loop"));
  });
});
