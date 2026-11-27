---
description: Chain a new service from an ADR through contract, schema, app, portal, pipeline, and tests
---

Create the service named `$1`.
Purpose: `$2`.

Run this chain in order. Do not skip a step. Stay inside the edit scope of the agent doing that step.

1. `@platform-architect` writes the ADR as the reply. Do not create a file. `edit` is denied for this agent. Hand the ADR text to the next steps. This agent is `primary`, so this step is a session handoff if it is not already the active agent.
2. `@api-architect` adds the OpenAPI contract under `contracts/openapi`. Launch this subagent. Check `contracts/openapi/` first. If it is missing, ask `Create contracts/openapi/?` and do not write until the user confirms.
3. `@db-ops` adds migrations under `services/$1/migrations/` when the service stores state. Launch this subagent. Skip only when the ADR says the service is stateless, and say that explicitly. Check `services/$1/migrations/` first. If it is missing, ask `Create services/$1/migrations/?` and do not write until the user confirms. That path does not add application code.
4. `@backend-dev` implements the service under `services/$1/` and does not edit migrations. `@frontend-dev` implements the portal surface under `portal/`. Both are `primary`. Emit a session-switch handoff for each. Do not pretend a subagent launch succeeded for a primary agent. Each one checks its directory first. If `services/$1/` or `portal/` is missing, that agent asks `Create <path>?` and does not write until the user confirms. `@backend-dev` does not create `services/$1/migrations/`.
5. `@cicd-engineer` wires `.github/workflows/` and `platform/argocd/`. Launch this subagent. Check each path. If one is missing, ask `Create <path>?` and do not write until the user confirms.
6. `@qa-automation` adds contract coverage under `tests/`. Launch this subagent. Check the `tests/` subdir this step writes (`tests/contract/`). If it is missing, ask `Create tests/contract/?` and do not write until the user confirms.

Stop when a required binary is missing and name it. Do not conclude the chain on a failed validation loop.
