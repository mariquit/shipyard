---
description: Correlate an incident and draft the post-mortem in docs/runbooks
agent: incident-triage
subagent: false
---

Incident: $ARGUMENTS

You are `@incident-triage`. Correlate logs, metrics, and recent commits for this incident.

Check `docs/runbooks/` before you write. If it exists, use it. If it is missing, ask `Create docs/runbooks/?` and do not write the post-mortem until the user confirms. Do not create `docs/postmortems/` unless this task also needs that path, and ask for it separately.

Write the post-mortem as a markdown file under `docs/runbooks/`. Include timeline, impact, detection, root cause, remediation, and any runbook gap.

Use `git log --oneline -30` for recent commits. Cluster commands are limited to `kubectl get`, `kubectl describe`, and `kubectl logs`. Do not apply, delete, or uninstall anything.

Read alert and SLO context from `@observability-perf`. Do not edit `platform/kubernetes/observability/` during the incident.

If `git` or `kubectl` is missing, name the missing binary and stop. The post-mortem is not done.
