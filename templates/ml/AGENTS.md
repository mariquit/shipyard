# ML

`@ai-ml-engineer` owns `ml/**`. Prompts live in `ml/prompts/`, offline evals in `ml/evals/`, and serving manifests in `ml/serving/`.

Schema lineage is checked against `@db-ops` and `@api-architect` when a feature reads warehouse or API fields. Datasets come from `@data-pipeline` and are pinned by the version recorded under `data/`.

No model or prompt change lands without the offline eval under `ml/evals`. Run `python -m pytest ml/evals` before editing `ml/prompts/` or `ml/serving/`. If `python3` or `pytest` is missing, name the missing command and stop.

GPU and cluster requests are a handoff to `@infra-builder`. This tree does not edit `platform/`.
