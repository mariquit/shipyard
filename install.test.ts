import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = import.meta.dirname;
const installer = readFileSync(path.join(root, "install.sh"), "utf8");

test("installer copies complete Markdown agents to the global agents directory", () => {
  assert.ok(installer.includes('CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"'));
  assert.ok(installer.includes('for src in "$SOURCE_DIR"/agent/*.md; do\n  install_file "$src" "${CONFIG_DIR}/agents/$(basename "$src")"'));
  assert.doesNotMatch(installer, /--global|--target|\.opencode\/agent/);
});

test("installer does not install or merge JSON configuration", () => {
  assert.doesNotMatch(installer, /opencode\.json|install\.ts|merge_config/);
  assert.equal(existsSync(path.join(root, "opencode.json")), false);
});
