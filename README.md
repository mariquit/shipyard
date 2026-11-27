# Shipyard

A CTO’s engineering team in OpenCode. Specialist agents that design, build, secure, and run systems together.

Shipyard provides 16 OpenCode V2 agents, slash commands, and `AGENTS.md` rulebooks. The installer copies the agents, commands, and runtime rulebook into the user’s OpenCode config directory without editing OpenCode’s JSON configuration.

Generating or cloning this repository does not run the installer and does not write to `~/.config/opencode/`.

## Layout

```text
./
├── install.sh
├── README.md
├── AGENTS.md
├── agent/
├── command/
└── templates/
    ├── global-AGENTS.md
    ├── platform/AGENTS.md
    ├── services/AGENTS.md
    ├── data/AGENTS.md
    └── ml/AGENTS.md
```

`agent/*.md` files are native OpenCode V2 agent definitions. Their YAML frontmatter holds the description, mode, permissions, and copyright metadata. OpenCode uses the Markdown body as the system prompt.

`templates/global-AGENTS.md` is the source for the installed runtime rulebook. The other templates contain the rulebook text that `@infra-builder`, `@backend-dev`, `@data-pipeline`, and `@ai-ml-engineer` write into a project as `platform/AGENTS.md`, `services/AGENTS.md`, `data/AGENTS.md`, and `ml/AGENTS.md`. An agent creates a missing directory it owns only after you confirm that path. It does not create the rest of the tree.

## Agent roster

The tables group agents by OpenCode mode. See the [CTO org chart](#cto-org-chart) for their teams and human roles.

### Primary agents

| Agent | Responsibility | Coordination |
| --- | --- | --- |
| `@platform-architect` | Designs systems, records architecture decisions (ADRs), defines golden paths, and assesses blast radius. Read-only. | Hands ADRs to `@infra-builder`, `@api-architect`, and `@data-pipeline`. |
| `@infra-builder` | Provisions cloud infrastructure with Terraform, Helm, and Kubernetes. | Implements `@platform-architect` ADRs; works with `@iac-auditor` and `@sec-policy`. |
| `@incident-triage` | Correlates outage evidence and drafts root-cause analyses. Writes only to `docs/runbooks/` and `docs/postmortems/`. | Uses alerts and dashboards from `@observability-perf`. |
| `@backend-dev` | Builds services and operators and writes unit and integration tests. | Uses contracts from `@api-architect` and migrations from `@db-ops`; sends changes to `@code-reviewer`. |
| `@frontend-dev` | Builds the developer portal, self-service UIs, and SDK bindings. | Uses types and SDKs from `@api-architect`; sends changes to `@code-reviewer`. |

### Subagents

| Agent | Responsibility | Coordination |
| --- | --- | --- |
| `@cicd-engineer` | Builds CI/CD pipelines, GitOps workflows, and container builds. | Wires pipelines for `@backend-dev`, `@frontend-dev`, and `@ai-ml-engineer`. |
| `@observability-perf` | Defines alert rules, SLOs, OpenTelemetry collectors, and Grafana dashboards. | Instruments services from `@backend-dev` and infrastructure from `@infra-builder`. |
| `@db-ops` | Handles schema migrations, connection pooling, and query tuning. | Coordinates schema changes with `@backend-dev` and `@data-pipeline`. |
| `@code-reviewer` | Reviews diffs for correctness, missing tests, and contract drift. Read-only. | Reviews changes from `@backend-dev`, `@frontend-dev`, `@data-pipeline`, and `@ai-ml-engineer`. |
| `@api-architect` | Designs OpenAPI, gRPC, and GraphQL contracts and checks compatibility. | Aligns with `@platform-architect`; hands contracts to `@backend-dev`, `@frontend-dev`, and `@qa-automation`. |
| `@iac-auditor` | Runs static security scans and audits IAM and CVE findings. Read-only. | Audits infrastructure and application changes alongside `@code-reviewer` before human merge. |
| `@sec-policy` | Writes admission policies, network policies, and Vault and RBAC configuration. | Hardens clusters and manifests from `@infra-builder` and `@backend-dev`. |
| `@data-pipeline` | Builds ETL and ELT pipelines, warehouse models, and data lineage. | Reads schemas and contracts from `@db-ops` and `@api-architect`; sends changes to `@code-reviewer`. |
| `@ai-ml-engineer` | Builds RAG pipelines, model evaluations, prompt registries, and inference serving. | Uses datasets from `@data-pipeline` and GPU or cluster resources from `@infra-builder`. |
| `@qa-automation` | Builds end-to-end, load, and API contract tests. | Verifies `@api-architect` contracts against builds from `@backend-dev` and `@frontend-dev`. |
| `@corp-it-ops` | Manages zero-trust access, Okta and SCIM, and internal SaaS operations. | Coordinates IAM and SSO boundaries with `@sec-policy` and `@infra-builder`. |

## CTO org chart

Each subgraph represents a team. A human role can map to more than one Shipyard agent.

```mermaid
flowchart TD
    CTO["Chief Technology Officer"]

    subgraph Architecture["Office of the CTO"]
        Architect["<b>Architect</b><br/>@platform-architect"]
    end

    subgraph Platform["Platform Engineering"]
        direction LR
        Infra["<b>DevOps Engineer</b><br/>@infra-builder<br/>@cicd-engineer"]
        SRE["<b>Site Reliability Engineer</b><br/>@incident-triage<br/>@observability-perf"]
        DBA["<b>Database Engineer</b><br/>@db-ops"]
    end

    subgraph Application["Application Engineering"]
        direction LR
        Backend["<b>Backend Software Engineer</b><br/>@api-architect<br/>@backend-dev"]
        Frontend["<b>Frontend Software Engineer</b><br/>@frontend-dev"]
    end

    subgraph Security["Security"]
        direction LR
        AppSec["<b>AppSec Engineer</b><br/>@iac-auditor"]
        SecOps["<b>SecOps Engineer</b><br/>@sec-policy"]
    end

    subgraph Data["Data Engineering"]
        direction LR
        Pipeline["<b>Data Engineer</b><br/>@data-pipeline"]
        Inference["<b>MLOps Engineer</b><br/>@ai-ml-engineer"]
    end

    subgraph Quality["Quality Engineering"]
        direction LR
        Review["<b>SDET</b><br/>@code-reviewer"]
        QA["<b>QA Automation Engineer</b><br/>@qa-automation"]
    end

    subgraph IT["Corporate IT"]
        Identity["Information Technology Engineer</b><br/>@corp-it-ops"]
    end

    CTO --> Architecture & Platform & Application & Security
    CTO --> Data & Quality & IT

    style Architecture fill:#e8eaf6,stroke:#3f51b5,stroke-width:2px,color:#1a237e
    style Platform fill:#e0f7fa,stroke:#00838f,stroke-width:2px,color:#004d40
    style Application fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#1b5e20
    style Security fill:#ffebee,stroke:#c62828,stroke-width:2px,color:#7f0000
    style Data fill:#fff8e1,stroke:#f9a825,stroke-width:2px,color:#4e342e
    style Quality fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px,color:#4a148c
    style IT fill:#eceff1,stroke:#455a64,stroke-width:2px,color:#263238

    style Architect fill:#ffffff,stroke:#3f51b5,stroke-width:1.5px,color:#1a237e,rx:10,ry:10
    style Infra fill:#ffffff,stroke:#00838f,stroke-width:1.5px,color:#004d40,rx:10,ry:10
    style SRE fill:#ffffff,stroke:#00838f,stroke-width:1.5px,color:#004d40,rx:10,ry:10
    style DBA fill:#ffffff,stroke:#00838f,stroke-width:1.5px,color:#004d40,rx:10,ry:10
    style Backend fill:#ffffff,stroke:#2e7d32,stroke-width:1.5px,color:#1b5e20,rx:10,ry:10
    style Frontend fill:#ffffff,stroke:#2e7d32,stroke-width:1.5px,color:#1b5e20,rx:10,ry:10
    style AppSec fill:#ffffff,stroke:#c62828,stroke-width:1.5px,color:#7f0000,rx:10,ry:10
    style SecOps fill:#ffffff,stroke:#c62828,stroke-width:1.5px,color:#7f0000,rx:10,ry:10
    style Pipeline fill:#ffffff,stroke:#f9a825,stroke-width:1.5px,color:#4e342e,rx:10,ry:10
    style Inference fill:#ffffff,stroke:#f9a825,stroke-width:1.5px,color:#4e342e,rx:10,ry:10
    style Review fill:#ffffff,stroke:#7b1fa2,stroke-width:1.5px,color:#4a148c,rx:10,ry:10
    style QA fill:#ffffff,stroke:#7b1fa2,stroke-width:1.5px,color:#4a148c,rx:10,ry:10
    style Identity fill:#ffffff,stroke:#455a64,stroke-width:1.5px,color:#263238,rx:10,ry:10

    style CTO fill:#f8fafc,stroke:#0f172a,stroke-width:2px,color:#0f172a,rx:12,ry:12
```

## Install

From this repository:

```bash
./install.sh
./install.sh --dry-run
./install.sh --help
```

The installer always installs globally under `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/`.

### Flags

| Flag | Behavior |
| :--- | :--- |
| `--backup` | Creates a timestamped backup before replacing an agent, command, or `AGENTS.md` file. This is the default. |
| `--dry-run` | Runs the binary preflight, then prints the planned file operations without writing anything. A missing binary still aborts. |
| `--help` | Prints usage and exits 0. Skips the binary preflight. |

### Binary preflight

Before any backup or copy, `install.sh` checks that these commands are on `PATH`:

`git`, `terraform`, `tflint`, `kubeconform`, `actionlint`, `kubectl`, `promtool`, `sqlfluff`, `vacuum`, `go`, `npm`, `npx`, `checkov`, `trivy`, `gitleaks`, `conftest`, `dbt`, `python3`, `k6`, `jq`.

It also runs `python3 -m pytest --version`. Playwright is invoked later as `npx playwright` and is not a separate check.

A missing command prints `install.sh: missing required binary: <name>` on stderr and exits 1. The install does not proceed. No file is backed up or copied.

### Copy map

| Source | Destination |
| :--- | :--- |
| `agent/*.md` | `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/agents/` |
| `command/*.md` | `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/command/` |
| `templates/global-AGENTS.md` | `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/AGENTS.md` |

The installer backs up existing destination files to `<name>.bak.YYYYMMDDHHMMSS` before replacement. It does not create or edit `opencode.json` or `opencode.jsonc`, change watcher settings, or migrate older installations.

## Use the team from any project

After `./install.sh`, select one of the [primary agents](#primary-agents) in any repository.

Subagents stay off the session selector. A primary agent or a slash command calls them. `/new-service`, `/pre-pr-audit`, `/incident-rca`, and `/ship-ai-feature` are installed with the global commands.

## Slash commands

| Command | What it runs |
| :--- | :--- |
| `/new-service` | `@platform-architect` (ADR text), `@api-architect`, `@db-ops`, `@backend-dev` and `@frontend-dev`, `@cicd-engineer`, `@qa-automation` |
| `/pre-pr-audit` | `@code-reviewer` and `@iac-auditor` in parallel on `git diff` |
| `/incident-rca` | `@incident-triage`, post-mortem under `docs/runbooks/` |
| `/ship-ai-feature` | `@data-pipeline`, `@ai-ml-engineer`, `@sec-policy`, `@qa-automation` |

## Rulebooks

- [`AGENTS.md`](AGENTS.md) explains how to maintain the Shipyard source repository.
- [`templates/global-AGENTS.md`](templates/global-AGENTS.md) provides the Git and pull-request rules, secret hygiene, validation loops, and handoff protocol installed for Shipyard sessions.
- `templates/{platform,services,data,ml}/AGENTS.md` contains the nested rulebooks. The owner of each tree writes its rulebook into the project after confirmation. The installer does not copy these four templates.

## Permissions

Permissions are defined per agent in YAML frontmatter, not installed as global permission rules. `@platform-architect`, `@code-reviewer`, and `@iac-auditor` cannot edit. `@incident-triage` can edit only `docs/runbooks/**` and `docs/postmortems/**`. For each agent, the last matching permission rule wins.

## License

Copyright (c) 2026 John Anthony Mariquit <john@mariquit.com>.

Shipyard is licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE) for third-party licenses and attribution.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for sign-off, local checks, and pull requests. Follow the [Code of Conduct](CODE_OF_CONDUCT.md), and use the private reporting process in [SECURITY.md](SECURITY.md) for suspected vulnerabilities.
