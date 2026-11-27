# Contributing to Shipyard

Follow the [Code of Conduct](CODE_OF_CONDUCT.md) in project spaces. Report suspected vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License and sign-off

Shipyard is licensed under the [Apache License, Version 2.0](LICENSE). By submitting a contribution, you agree to license it under the same terms. You keep the copyright to your work; there is no separate contributor license agreement.

Sign off each commit under the [Developer Certificate of Origin 1.1](DCO) with `git commit -s`. Use your real name and a working email address. Verify the `Signed-off-by:` trailer with `git log -1 --format=%B`.

Preserve applicable copyright and license notices. Agent definitions carry `author`, `license`, and `copyright` under `metadata` in their YAML frontmatter. If you adapt material from a compatible source, identify the source and license in the pull request and record applicable attribution in [NOTICE](NOTICE). Do not submit material you lack permission to contribute.

## Changes and checks

- Keep the change focused on one pillar when changing agent behavior. Follow the [repository guide](AGENTS.md) and preserve the handoff and validation rules in the [runtime rulebook](templates/global-AGENTS.md).
- Update related prompts, commands, and README sections when their documented behavior changes. Add regression coverage for installer changes.
- Run these checks from the repository root with Bash and a Node.js version that supports running TypeScript directly:

  ```bash
  bash -n install.sh
  node --test layout.test.ts install.test.ts
  git diff --check
  ```

The installer tests check the script without running it. These checks do not modify your OpenCode configuration.

## Pull requests

Describe the problem, the change, and the checks you ran. For agent behavior changes, record the OpenCode version, model, and observed result if you ran a representative trial. Distinguish runtime trials from fixture tests and note any verification gaps. Remove credentials and private project data from examples and logs.
