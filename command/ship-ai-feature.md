---
description: Chain an AI feature from dataset lineage through eval, policy, and QA
---

Feature: $ARGUMENTS

Run this chain in order. All four agents are subagents. Launch each one. Do not collapse the chain into a single edit pass.

1. `@data-pipeline` pins the dataset version and lineage under `data/`. Check the `data/` path this step writes, usually `data/dbt/` or `data/pipelines/`. If it is missing, ask `Create <path>?` and do not write until the user confirms.
2. `@ai-ml-engineer` updates `ml/prompts/`, `ml/evals/`, or `ml/serving/` and runs `python -m pytest ml/evals` before any prompt or serving change. Check that directory first. If it is missing, ask `Create <path>?` and do not write until the user confirms.
3. `@sec-policy` hardens the serving manifests and admission rules under `platform/kubernetes/policies/`. Check `platform/kubernetes/policies/` first. If it is missing, ask `Create platform/kubernetes/policies/?` and do not write until the user confirms.
4. `@qa-automation` adds or updates coverage under `tests/`. Check the `tests/` subdir this step writes (`e2e/`, `load/`, or `contract/`). If it is missing, ask `Create <path>?` and do not write until the user confirms.

Each step runs its own validation loop. If a binary is missing, name it and stop the chain. Do not hand the feature off as shipped.
