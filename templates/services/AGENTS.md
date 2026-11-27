# Services

Implementation follows `contracts/`. Change the OpenAPI, protobuf, or GraphQL contract before the service code that serves it.

Schema changes go to `@db-ops`. They land in `services/*/migrations/**` before application code. `@backend-dev` does not edit migration files.

Every behavior change ships with a unit test beside the service. A migration is not a substitute for that test. The requirement is that changed behavior has a test. There is no coverage percentage.

`@api-architect` owns `contracts/**`. `@backend-dev` owns `services/**` except migrations. `@qa-automation` owns `tests/**` and does not edit `services/**` or `portal/**`.
