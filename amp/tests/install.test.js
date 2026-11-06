import { afterEach, expect, test } from "bun:test";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const repository = resolve(import.meta.dir, "../..");
const fixtures = [];
afterEach(() => {
  for (const directory of fixtures.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function fixture() {
  const directory = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), "amp-install-test-")));
  fixtures.push(directory);
  const root = join(directory, "dotfiles");
  const home = join(directory, "home");
  const config = join(home, "custom-config");
  for (const path of ["amp/plugins", ".agents"]) fs.mkdirSync(join(root, path), { recursive: true });
  for (const path of ["amp/install", "amp/settings.json"]) fs.copyFileSync(join(repository, path), join(root, path));
  fs.writeFileSync(join(root, "AGENTS.md"), "fixture guidance\n");
  fs.writeFileSync(join(root, ".agents/install"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  fs.writeFileSync(join(root, ".agents/build-release.py"), "print('Fixture plugin build')\n");
  fs.mkdirSync(join(config, "amp"), { recursive: true });
  const settings = join(config, "amp/settings.json");
  const run = () => spawnSync("bash", [join(root, "amp/install")], {
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: config }, encoding: "utf8",
  });
  return { root, home, config, settings, run };
}

test("links canonical settings at the XDG endpoint and is idempotent", () => {
  const { root, config, settings, run } = fixture();
  expect(run().status).toBe(0);
  expect(fs.readlinkSync(settings)).toBe(join(root, "amp/settings.json"));
  expect(fs.readlinkSync(join(config, "amp/plugins"))).toBe(join(root, "amp/plugins"));
  const inode = fs.lstatSync(settings).ino;
  expect(run().status).toBe(0);
  expect(fs.lstatSync(settings).ino).toBe(inode);
});

test.each(["file", "dangling link"])("preserves conflicting settings (%s) before other installation", kind => {
  const { config, settings, run } = fixture();
  if (kind === "file") fs.writeFileSync(settings, '{"unrelated":true}\n');
  else fs.symlinkSync("missing-settings.json", settings);
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Refusing to replace existing Amp settings");
  expect(result.stdout).not.toContain("Fixture plugin build");
  expect(fs.existsSync(join(config, "amp/plugins"))).toBe(false);
  if (kind === "file") expect(fs.readFileSync(settings, "utf8")).toBe('{"unrelated":true}\n');
  else expect(fs.readlinkSync(settings)).toBe("missing-settings.json");
});
