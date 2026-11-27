import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = import.meta.dirname;

const confirm = "Do not create it until the user confirms.";

const writable: Record<string, readonly string[]> = {
  "infra-builder.md": [
    "platform/terraform/modules/",
    "platform/terraform/environments/",
    "platform/kubernetes/base/",
  ],
  "cicd-engineer.md": [".github/workflows/", "platform/argocd/"],
  "observability-perf.md": ["platform/kubernetes/observability/"],
  "sec-policy.md": ["platform/kubernetes/policies/"],
  "db-ops.md": ["services/<service>/migrations/", "platform/terraform/modules/rds/"],
  "backend-dev.md": ["services/<service>/", "migrations/"],
  "api-architect.md": ["contracts/openapi/", "contracts/proto/"],
  "frontend-dev.md": ["portal/"],
  "data-pipeline.md": ["data/", "data/dbt/", "data/pipelines/"],
  "ai-ml-engineer.md": ["ml/prompts/", "ml/evals/", "ml/serving/"],
  "qa-automation.md": ["tests/", "e2e/", "load/", "contract/"],
  "corp-it-ops.md": ["corp-it/okta/", "corp-it/scim/"],
  "incident-triage.md": ["docs/runbooks/", "docs/postmortems/"],
};

const readonlyAgents = ["platform-architect.md", "code-reviewer.md", "iac-auditor.md"] as const;

test("agent definitions carry V2 frontmatter and copyright metadata", () => {
  for (const name of [...Object.keys(writable), ...readonlyAgents]) {
    const text = readFileSync(path.join(root, "agent", name), "utf8");
    const match = /^---\n([\s\S]+?)\n---\n\n([^\n]+)/.exec(text);
    assert.ok(match, `${name} is missing frontmatter`);
    const [, header, heading] = match;
    assert.equal(heading, `# @${path.basename(name, ".md")}`);
    assert.match(header, /^description: "[^\n]+"$/m, name);
    assert.match(header, /^mode: (primary|subagent)$/m, name);
    assert.match(header, /^metadata:\n  author: "John Anthony Mariquit <john@mariquit\.com>"\n  license: "Apache-2\.0"\n  copyright: "Copyright \(c\) 2026 John Anthony Mariquit <john@mariquit\.com>"$/m, name);
    assert.match(header, /^permissions:\n(?:  - action: (?:shell|read|edit|subagent)\n    resource: "[^\n]+"\n    effect: (?:allow|ask|deny)(?:\n|$))+$(?![\s\S])/m, name);
  }
});

const rulebooks: Record<string, string> = {
  "infra-builder.md": "platform",
  "backend-dev.md": "services",
  "data-pipeline.md": "data",
  "ai-ml-engineer.md": "ml",
};

test("installer does not own a skeleton", () => {
  const install = readFileSync(path.join(root, "install.sh"), "utf8");
  assert.equal(install.includes("--with-skeleton"), false);
  assert.equal(install.includes("templates/skeleton"), false);
  assert.equal(existsSync(path.join(root, "templates", "skeleton")), false);
  for (const name of ["platform", "services", "data", "ml"]) {
    assert.equal(existsSync(path.join(root, "templates", name, "AGENTS.md")), true);
  }
});

test("agent prompts check a path before creating it", () => {
  const dir = path.join(root, "agent");
  const agents = readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort();
  assert.equal(agents.length, 16);
  const expected = [...Object.keys(writable), ...readonlyAgents].sort();
  assert.deepEqual(agents, expected);
  for (const name of Object.keys(writable)) {
    const text = readFileSync(path.join(dir, name), "utf8");
    assert.match(text, /^## Workspace layout$/m, name);
    assert.ok(text.includes(confirm), name);
    for (const needle of writable[name] ?? []) {
      assert.ok(text.includes(needle), `${name} missing ${needle}`);
    }
  }
  for (const name of readonlyAgents) {
    const text = readFileSync(path.join(dir, name), "utf8");
    assert.match(text, /^## Workspace layout$/m, name);
    assert.match(text, /You do not create directories\./, name);
  }
});

test("rulebook owners carry the rulebook body", () => {
  for (const [agent, tree] of Object.entries(rulebooks)) {
    const body = readFileSync(path.join(root, "templates", tree, "AGENTS.md"), "utf8").trim();
    const text = readFileSync(path.join(root, "agent", agent), "utf8");
    assert.ok(text.includes(body), agent);
  }
});
