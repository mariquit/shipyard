# Shipyard

This rulebook is the operating contract for every Shipyard agent. Nested `AGENTS.md` files add directory rules. They do not replace this file.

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

## Validation loops

Run the validation loop in the active agent's prompt before concluding. Platform changes also run `terraform validate`, `kubeconform`, and `tflint` on the files they touch. If a required binary is missing, name it and stop. The task is not done.

## Handoff protocol

When work belongs to another agent, stop and send:

- Agent: the `@agent` responsible for the next step
- Why: the decision or gap
- Inputs: paths, contracts, and constraints
- Done when: the condition that finishes the handoff

Do not continue into that agent's directories.
