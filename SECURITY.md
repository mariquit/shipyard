# Security Policy

## Reporting a vulnerability

Email [John Anthony Mariquit](mailto:john@mariquit.com) with the subject
`SECURITY: shipyard - <short summary>`. Do not post suspected vulnerabilities
in public issues, pull requests, or discussions. If you need to encrypt your
report, ask for a key before sending details.

Include the affected commit (`git rev-parse HEAD`), the observed impact, and
the conditions under which it occurred. For installer reports, include your OS
and `bash --version`. For agent reports, include the agent name, OpenCode
version, and model. Remove credentials and private project data.

Acknowledgement within five working days and an initial assessment within 14
days are best-effort targets. A fix or mitigation depends on severity. Allow
time for a fix before disclosing publicly, and mention any disclosure deadline
or preference about credit in your first report.

## Supported versions

Security fixes are applied to the latest commit on `main`; older snapshots do
not receive backports. Installed prompts are copies and do not update when the
source changes.

## Scope

Report installer writes outside the selected destination, loss of unrelated
configuration or backups, and shipped agent instructions that encourage secret
disclosure or unauthorized changes. Report issues specific to OpenCode, model
providers, or third-party tools upstream unless Shipyard creates or worsens the
exposure.

Prompts are guidance, not a sandbox. Review OpenCode tool permissions and
proposed commands or edits before granting approval.
