# Data

`@data-pipeline` owns `data/**`. Warehouse models and pipeline definitions stay in this tree.

Schema lineage is checked against `@db-ops` and `@api-architect` before a model is marked current. A model names the source schema and the contract field it consumes.

Datasets are versioned under `data/`. A pipeline run records the dataset version it read and the version it wrote. Do not overwrite a published version in place.

Serving code and model artifacts belong in `ml/`, which `@ai-ml-engineer` owns. This tree does not ship inference services.
