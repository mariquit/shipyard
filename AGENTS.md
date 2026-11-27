# Working on Shipyard

The [README agent roster](README.md#agent-roster) lists the agents, their responsibilities, and how they coordinate. The [CTO org chart](README.md#cto-org-chart) maps them to human roles.

## Source files

- Edit `agent/*.md` for agent definitions. Keep description, mode, metadata, and permissions in V2 YAML frontmatter, and system instructions in the Markdown body. Preserve permission order unless changing it is part of the task.
- Edit `command/*.md` for slash commands. Update the README when agent responsibilities, handoffs, or commands change.
- Edit `templates/global-AGENTS.md` for the installed runtime rulebook. When you change a nested rulebook under `templates/`, update the matching copy embedded in its owner’s prompt.

## Git and pull requests

- Keep one pillar in a change. Do not mix infrastructure, application, data, and identity edits in the same pull request.
- Do not force-push.
- Run `/pre-pr-audit` before requesting a human merge. `@code-reviewer` and `@iac-auditor` both report. A human merges.

## Secret hygiene

Do not read, write, print, or commit any of these:

- `.terraform/**`
- `*.tfstate*`
- `.env*`
- `*secret*`

If a task needs a secret, name the env var and stop. Do not paste the value.

## Validation

Run these checks from the repository root:

```bash
bash -n install.sh
node --test layout.test.ts install.test.ts
git diff --check
```

Do not execute `install.sh` or edit live OpenCode configuration while checking source changes.
