---
description: Run @code-reviewer and @iac-auditor in parallel on the current diff and return one merge-readiness report
---

Launch `@code-reviewer` and `@iac-auditor` in parallel on the diff below. Do not edit files. Do not autofix.

Wait for both reports. Merge them into one merge-readiness report with these sections:

- Merge readiness: ready or blocked
- `@code-reviewer` findings, severity order, with file and line
- `@iac-auditor` findings, with the scanner command and the file that failed
- Contract drift
- Missing tests
- Blocking items that must be fixed before a human merge

If either launch is denied, say which agent was denied and stop. Do not write the report from the parent as a substitute scan.

!`git diff`
