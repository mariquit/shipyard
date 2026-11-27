// Merges the suite opencode.json into an existing OpenCode config.
//
// OpenCode loads opencode.json, then opencode.jsonc, from the same directory.
// When both exist, this edits opencode.jsonc so the suite agents and permission
// rules are the later copy. Comments and unrelated keys stay. Suite agent ids
// are replaced. A model pin already set on one of those agents is kept.

import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { applyEdits, modify, parse } from "./third_party/jsonc-parser/lib/esm/main.js";

type Effect = "allow" | "ask" | "deny";

interface Rule {
  action: string;
  resource: string;
  effect: Effect;
}

interface AgentSource {
  description: string;
  mode: string;
  prompt: string;
  permission: Record<string, unknown>;
}

interface Suite {
  schema?: string;
  watcherIgnore: string[];
  permission: Record<string, unknown>;
  agents: Record<string, AgentSource>;
}

interface Parts {
  agents: boolean;
  permissions: boolean;
  watcher: boolean;
  schema: boolean;
}

interface IntegrateResult {
  text: string;
  changes: string[];
}

interface Options {
  source: string;
  destDir: string;
  promptPrefix: string;
  dryRun: boolean;
  backup: boolean;
  help: boolean;
}

interface Choice {
  name: "opencode.json" | "opencode.jsonc";
  note?: string;
  watcherOnJson: boolean;
}

const FILE_TOKEN = "{file:.opencode/agent/";
const ALL_PARTS: Parts = { agents: true, permissions: true, watcher: true, schema: true };
const USAGE = `Usage: install.ts --source <opencode.json> --dest-dir <dir> [--prompt-prefix <prefix>] [--dry-run] [--backup|--no-backup]`;

class InstallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InstallError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function same(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((item, index) => same(item, right[index]));
  }
  if (isRecord(left) || isRecord(right)) {
    if (!isRecord(left) || !isRecord(right)) return false;
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length || leftKeys.some((key, index) => key !== rightKeys[index])) return false;
    return leftKeys.every((key) => same(left[key], right[key]));
  }
  return false;
}

function asEffect(value: string, label: string): Effect {
  if (value === "allow" || value === "ask" || value === "deny") return value;
  throw new InstallError(`${label} effect is ${value}`);
}

function parseConfig(text: string, label: string): Record<string, unknown> {
  const errors: { error: number }[] = [];
  const value: unknown = parse(text, errors, { allowTrailingComma: true });
  if (errors.length > 0) throw new InstallError(`cannot parse ${label}`);
  if (value === undefined) return {};
  if (!isRecord(value)) throw new InstallError(`${label}: root is not an object`);
  return value;
}

function loadSuite(text: string): Suite {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new InstallError("source opencode.json: invalid JSON");
  }
  if (!isRecord(value)) throw new InstallError("source opencode.json: root is not an object");
  if (!isRecord(value.agent)) throw new InstallError("source opencode.json: agent is not an object");
  if (!isRecord(value.permission)) throw new InstallError("source opencode.json: permission is not an object");
  if (!isRecord(value.watcher) || !Array.isArray(value.watcher.ignore)) {
    throw new InstallError("source opencode.json: watcher.ignore is not an array");
  }
  const watcherIgnore = value.watcher.ignore.map((item, index) => {
    if (typeof item !== "string") throw new InstallError(`source opencode.json: watcher.ignore[${index}] is not a string`);
    return item;
  });
  const agents: Record<string, AgentSource> = {};
  for (const [name, raw] of Object.entries(value.agent)) {
    if (!isRecord(raw)) throw new InstallError(`source agent ${name} is not an object`);
    if (typeof raw.description !== "string" || typeof raw.mode !== "string" || typeof raw.prompt !== "string") {
      throw new InstallError(`source agent ${name}: missing description, mode, or prompt`);
    }
    if (!isRecord(raw.permission)) throw new InstallError(`source agent ${name}: permission is not an object`);
    agents[name] = {
      description: raw.description,
      mode: raw.mode,
      prompt: raw.prompt,
      permission: raw.permission,
    };
  }
  const schema = typeof value.$schema === "string" ? value.$schema : undefined;
  return { schema, watcherIgnore, permission: value.permission, agents };
}

function rewritePrompt(prompt: string, prefix: string): string {
  if (!prefix || !prompt.includes(FILE_TOKEN)) return prompt;
  return prompt.replaceAll(FILE_TOKEN, `{file:${prefix}`);
}

function normalizeAction(action: string): string {
  if (action === "bash") return "shell";
  if (action === "task") return "subagent";
  return action;
}

function rulesFromPermission(permission: Record<string, unknown>, v2: boolean): Rule[] {
  const rules: Rule[] = [];
  for (const [action, raw] of Object.entries(permission)) {
    const name = v2 ? normalizeAction(action) : action;
    if (typeof raw === "string") {
      rules.push({ action: name, resource: "*", effect: asEffect(raw, `permission.${action}`) });
      continue;
    }
    if (!isRecord(raw)) throw new InstallError(`permission.${action} is not a string or object`);
    for (const [resource, effect] of Object.entries(raw)) {
      if (typeof effect !== "string") throw new InstallError(`permission.${action}.${resource} is not a string`);
      rules.push({ action: name, resource, effect: asEffect(effect, `permission.${action}.${resource}`) });
    }
  }
  return rules;
}

function isRule(value: unknown): value is Rule {
  return isRecord(value) && typeof value.action === "string" && typeof value.resource === "string" && typeof value.effect === "string";
}

function needsAppend(rules: unknown[], rule: Rule): boolean {
  let last = -1;
  for (let index = 0; index < rules.length; index += 1) {
    const item = rules[index];
    if (isRule(item) && item.action === rule.action && item.resource === rule.resource) last = index;
  }
  if (last === -1 || !same(rules[last], rule)) return true;
  for (let index = last + 1; index < rules.length; index += 1) {
    const item = rules[index];
    if (!isRule(item)) continue;
    const actionHits = item.action === rule.action || item.action === "*";
    const resourceHits = item.resource === rule.resource || item.resource === "*";
    if (actionHits && resourceHits && item.effect !== rule.effect) return true;
  }
  return false;
}

function mergeEffectMap(existing: unknown, suite: Record<string, string>, label: string): Record<string, string> | string {
  if (existing === "deny") return "deny";
  const base: Record<string, string> = {};
  if (existing === undefined) {
    // Suite patterns are the whole map.
  } else if (typeof existing === "string") {
    base["*"] = existing;
  } else if (isRecord(existing)) {
    for (const [key, value] of Object.entries(existing)) {
      if (typeof value !== "string") throw new InstallError(`${label}.${key} is not a string`);
      if (Object.hasOwn(suite, key)) continue;
      base[key] = value;
    }
  } else {
    throw new InstallError(`${label} is not a string or object`);
  }
  for (const [key, value] of Object.entries(suite)) base[key] = value;
  return base;
}

function stringMap(value: unknown, label: string): Record<string, string> | undefined {
  if (typeof value === "string") return undefined;
  if (!isRecord(value)) throw new InstallError(`${label} is not a string or object`);
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item !== "string") throw new InstallError(`${label}.${key} is not a string`);
    out[key] = item;
  }
  return out;
}

function overlay(existing: unknown, owned: Record<string, unknown>, drop: Set<string>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (isRecord(existing)) {
    for (const [key, value] of Object.entries(existing)) {
      if (drop.has(key) || Object.hasOwn(owned, key)) continue;
      result[key] = value;
    }
  }
  for (const [key, value] of Object.entries(owned)) result[key] = value;
  return result;
}

function formatOf(text: string): { formattingOptions: { insertSpaces: boolean; tabSize: number; eol: string } } {
  const indent = text.match(/\n([ \t]+)\S/);
  const insertSpaces = !indent || !indent[1].includes("\t");
  const tabSize = insertSpaces ? (indent ? indent[1].length : 2) : 1;
  return {
    formattingOptions: {
      insertSpaces,
      tabSize,
      eol: text.includes("\r\n") ? "\r\n" : "\n",
    },
  };
}

function edit(text: string, jsonPath: (string | number)[], value: unknown, options: ReturnType<typeof formatOf> & { isArrayInsertion?: boolean }): string {
  return applyEdits(text, modify(text, jsonPath, value, options));
}

function hasWatcherIgnore(doc: Record<string, unknown>): boolean {
  return isRecord(doc.watcher) && Array.isArray(doc.watcher.ignore);
}

function freshText(suite: Suite, promptPrefix: string): string {
  const agents: Record<string, unknown> = {};
  for (const [name, agent] of Object.entries(suite.agents)) {
    agents[name] = {
      description: agent.description,
      mode: agent.mode,
      prompt: rewritePrompt(agent.prompt, promptPrefix),
      permission: structuredClone(agent.permission),
    };
  }
  const body: Record<string, unknown> = {};
  if (suite.schema) body.$schema = suite.schema;
  body.watcher = { ignore: suite.watcherIgnore.slice() };
  body.permission = structuredClone(suite.permission);
  body.agent = agents;
  return `${JSON.stringify(body, null, 2)}\n`;
}

export function integrate(existingText: string | null, sourceText: string, promptPrefix: string, parts: Parts = ALL_PARTS): IntegrateResult {
  const suite = loadSuite(sourceText);
  if (existingText === null || existingText.trim() === "") {
    const changes = [
      `agents: added ${Object.keys(suite.agents).length}, replaced 0`,
      "permission: added bash, edit, read",
      `watcher: added ${suite.watcherIgnore.length}`,
    ];
    if (suite.schema) changes.push("schema: added");
    return { text: freshText(suite, promptPrefix), changes };
  }

  const doc = parseConfig(existingText, "config");
  const fmt = formatOf(existingText);
  let text = existingText;
  const changes: string[] = [];

  if (parts.schema && suite.schema && !Object.hasOwn(doc, "$schema")) {
    text = edit(text, ["$schema"], suite.schema, fmt);
    changes.push("schema: added");
  }

  if (parts.agents) {
    const hasV2 = Object.hasOwn(doc, "agents") || Object.hasOwn(doc, "permissions");
    const hasV1 = Object.hasOwn(doc, "agent");
    if (hasV2 && !isRecord(doc.agents) && Object.hasOwn(doc, "agents")) throw new InstallError("agents is not an object");
    if (hasV1 && !isRecord(doc.agent)) throw new InstallError("agent is not an object");
    // A file that already uses `agent` stays on that shape. Anything else,
    // including a config that has not declared agents yet, gets the V2 shape.
    const writeV2 = hasV2 || !hasV1;
    const mapKey = writeV2 ? "agents" : "agent";
    const current = isRecord(doc[mapKey]) ? doc[mapKey] : {};
    let added = 0;
    let replaced = 0;
    for (const [name, agent] of Object.entries(suite.agents)) {
      const owned = writeV2
        ? {
            description: agent.description,
            mode: agent.mode,
            system: rewritePrompt(agent.prompt, promptPrefix),
            permissions: rulesFromPermission(agent.permission, true),
          }
        : {
            description: agent.description,
            mode: agent.mode,
            prompt: rewritePrompt(agent.prompt, promptPrefix),
            permission: structuredClone(agent.permission),
          };
      const drop = writeV2 ? new Set(["prompt", "permission"]) : new Set(["system", "permissions"]);
      const desired = overlay(current[name], owned, drop);
      if (!Object.hasOwn(current, name)) added += 1;
      else if (!same(current[name], desired)) replaced += 1;
      else continue;
      text = edit(text, [mapKey, name], desired, fmt);
      if (writeV2 && isRecord(doc.agent) && Object.hasOwn(doc.agent, name)) {
        text = edit(text, ["agent", name], undefined, fmt);
      }
    }
    if (added || replaced) changes.push(`agents: added ${added}, replaced ${replaced}`);
  }

  if (parts.permissions) {
    const hasV2 = Object.hasOwn(doc, "agents") || Object.hasOwn(doc, "permissions");
    const hasV1 = Object.hasOwn(doc, "agent");
    // An existing `agent` map stays V1. Anything else gets the V2 `permissions` array.
    const useV2 = hasV2 || !hasV1;
    if (useV2) {
      if (Object.hasOwn(doc, "permissions") && !Array.isArray(doc.permissions)) throw new InstallError("permissions is not an array");
      const incoming = rulesFromPermission(suite.permission, true);
      const current = Array.isArray(doc.permissions) ? doc.permissions : [];
      const added: Rule[] = [];
      const simulated = current.slice();
      for (const rule of incoming) {
        if (!needsAppend(simulated, rule)) continue;
        simulated.push(rule);
        added.push(rule);
      }
      if (!Object.hasOwn(doc, "permissions")) {
        text = edit(text, ["permissions"], added, fmt);
      } else {
        for (const rule of added) text = edit(text, ["permissions", -1], rule, { ...fmt, isArrayInsertion: true });
      }
      if (added.length) changes.push(`permissions: added ${added.length}`);
    } else if (Object.hasOwn(doc, "permission") && !isRecord(doc.permission)) {
      throw new InstallError("permission is not an object");
    } else {
      const updated: string[] = [];
      for (const [action, raw] of Object.entries(suite.permission)) {
        const suiteMap = stringMap(raw, `permission.${action}`);
        const existing = isRecord(doc.permission) ? doc.permission[action] : undefined;
        if (suiteMap === undefined) {
          if (existing === undefined) {
            text = edit(text, ["permission", action], raw, fmt);
            updated.push(action);
          }
          continue;
        }
        const desired = mergeEffectMap(existing, suiteMap, `permission.${action}`);
        if (same(existing, desired)) continue;
        text = edit(text, ["permission", action], desired, fmt);
        updated.push(action);
      }
      if (updated.length) changes.push(`permission: updated ${updated.join(", ")}`);
    }
  }

  if (parts.watcher) {
    if (!Object.hasOwn(doc, "watcher")) {
      text = edit(text, ["watcher"], { ignore: suite.watcherIgnore.slice() }, fmt);
      changes.push(`watcher: added ${suite.watcherIgnore.length}`);
    } else if (!isRecord(doc.watcher)) {
      throw new InstallError("watcher is not an object");
    } else if (!Object.hasOwn(doc.watcher, "ignore")) {
      text = edit(text, ["watcher", "ignore"], suite.watcherIgnore.slice(), fmt);
      changes.push(`watcher: added ${suite.watcherIgnore.length}`);
    } else if (!Array.isArray(doc.watcher.ignore)) {
      throw new InstallError("watcher.ignore is not an array");
    } else {
      const have = new Set(doc.watcher.ignore.filter((item): item is string => typeof item === "string"));
      const missing = suite.watcherIgnore.filter((item) => !have.has(item));
      for (const item of missing) text = edit(text, ["watcher", "ignore", -1], item, { ...fmt, isArrayInsertion: true });
      if (missing.length) changes.push(`watcher: added ${missing.length}`);
    }
  }

  if (!text.endsWith("\n")) text += "\n";
  return { text, changes };
}

export function chooseConfig(exists: { json: boolean; jsonc: boolean }, jsonHasWatcher: boolean, jsoncHasWatcher: boolean): Choice {
  if (exists.json && exists.jsonc) {
    return {
      name: "opencode.jsonc",
      note: "both opencode.json and opencode.jsonc exist; editing opencode.jsonc",
      watcherOnJson: !jsoncHasWatcher && jsonHasWatcher,
    };
  }
  if (exists.jsonc) return { name: "opencode.jsonc", watcherOnJson: false };
  return { name: "opencode.json", watcherOnJson: false };
}

function stamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function backupPath(file: string): string {
  let dest = `${file}.bak.${stamp()}`;
  let n = 0;
  while (existsSync(dest)) {
    n += 1;
    dest = `${file}.bak.${stamp()}.${n}`;
  }
  return dest;
}

function parseArgs(argv: string[]): Options {
  const opts: Options = { source: "", destDir: "", promptPrefix: "", dryRun: false, backup: true, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--backup") opts.backup = true;
    else if (arg === "--no-backup") opts.backup = false;
    else if (arg === "--source" || arg === "--dest-dir" || arg === "--prompt-prefix") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new InstallError(`${arg} requires a value`);
      index += 1;
      if (arg === "--source") opts.source = value;
      else if (arg === "--dest-dir") opts.destDir = value;
      else opts.promptPrefix = value;
    } else {
      throw new InstallError(`unknown flag: ${arg}`);
    }
  }
  if (!opts.help) {
    if (!opts.source) throw new InstallError("--source requires a value");
    if (!opts.destDir) throw new InstallError("--dest-dir requires a value");
  }
  return opts;
}

function commit(file: string, previous: string | null, result: IntegrateResult, opts: Options): void {
  if (previous !== null && result.changes.length === 0 && result.text === previous) {
    console.log(`unchanged: ${file}`);
    return;
  }
  console.log(previous === null ? `create: ${file}` : `merge: ${file}`);
  for (const line of result.changes) console.log(line);
  if (previous !== null && opts.backup) {
    if (opts.dryRun) console.log(`backup: ${file} -> ${file}.bak.YYYYMMDDHHMMSS`);
    else {
      const bak = backupPath(file);
      console.log(`backup: ${file} -> ${bak}`);
      copyFileSync(file, bak);
    }
  }
  if (opts.dryRun) return;
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp.${process.pid}`;
  try {
    writeFileSync(tmp, result.text);
    renameSync(tmp, file);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

export function main(argv: string[]): number {
  try {
    const opts = parseArgs(argv);
    if (opts.help) {
      console.log(USAGE);
      return 0;
    }
    const sourceText = readFileSync(opts.source, "utf8");
    const dir = opts.destDir;
    const jsonPath = path.join(dir, "opencode.json");
    const jsoncPath = path.join(dir, "opencode.jsonc");
    const exists = { json: existsSync(jsonPath), jsonc: existsSync(jsoncPath) };
    const jsonText = exists.json ? readFileSync(jsonPath, "utf8") : null;
    const jsoncText = exists.jsonc ? readFileSync(jsoncPath, "utf8") : null;
    if (jsonText !== null) parseConfig(jsonText, jsonPath);
    if (jsoncText !== null) parseConfig(jsoncText, jsoncPath);
    const jsonDoc = jsonText === null ? null : parseConfig(jsonText, jsonPath);
    const jsoncDoc = jsoncText === null ? null : parseConfig(jsoncText, jsoncPath);
    const choice = chooseConfig(
      exists,
      jsonDoc !== null && hasWatcherIgnore(jsonDoc),
      jsoncDoc !== null && hasWatcherIgnore(jsoncDoc),
    );
    if (choice.note) console.log(`note: ${choice.note}`);
    const targetPath = path.join(dir, choice.name);
    const targetText = choice.name === "opencode.jsonc" ? jsoncText : jsonText;
    const targetResult = integrate(targetText, sourceText, opts.promptPrefix, {
      ...ALL_PARTS,
      watcher: !choice.watcherOnJson,
    });
    commit(targetPath, targetText, targetResult, opts);
    if (choice.watcherOnJson && jsonText !== null) {
      const watcherResult = integrate(jsonText, sourceText, opts.promptPrefix, {
        agents: false,
        permissions: false,
        watcher: true,
        schema: false,
      });
      commit(jsonPath, jsonText, watcherResult, opts);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`install.ts: ${message}`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) process.exit(main(process.argv.slice(2)));