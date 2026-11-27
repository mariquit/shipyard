# Platform

Terraform modules under `platform/terraform/modules/` stay reusable. Environment directories under `platform/terraform/environments/` stay thin and only compose those modules.

IAM is least privilege. A new permission names the principal, the action, and the resource. Do not grant account-wide admin to a workload.

`@infra-builder` owns `platform/terraform/**` and `platform/kubernetes/base/**`. `@sec-policy` owns `platform/kubernetes/policies/**`. `@observability-perf` owns `platform/kubernetes/observability/**`. `@cicd-engineer` owns `platform/argocd/**` and `.github/workflows/**`. `@iac-auditor` scans this tree and does not edit it.

A change under `platform/` is not done until these have been run on what it touched:

- `terraform validate`
- `kubeconform`
- `tflint`

Name the ADR from `@platform-architect` that the change executes.
