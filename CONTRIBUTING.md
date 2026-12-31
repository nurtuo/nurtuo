# Contributing to Nurtuo

Thanks for helping. Please read this before opening a pull request.

## Contributor License Agreement (CLA)

Every contributor must sign the **Nurtuo CLA** once. CLA Assistant comments on your first pull
request with a link; signing takes one click with your GitHub account. Pull requests cannot be
merged until the CLA check is green. The CLA grants the project the right to license your
contribution under AGPL-3.0, Apache-2.0 or other licenses in the future; you keep your copyright.

## Workflow

The ten working rules are in [AGENTS.md](AGENTS.md#rules) and apply to people as well as agents. In
short: small PRs with one outcome, a test for new behaviour, no spec, and green required checks are
enough for the owner to merge.

- Branch from `main`, keep branches short-lived.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(runtime): ...`, `fix(canvas): ...`). PRs are squash-merged.
- Changes to `proto/` must pass `buf breaking`. A deliberate break needs the short note from
  [rule 3](AGENTS.md#rules) in the issue or PR and the `buf skip breaking` label on the PR. After
  adding the label, re-run the `proto` job: adding a label does not start a run.
- Changes to Apache-2.0 packages that users consume need a changeset (`pnpm changeset`) or a note
  for the Go module tag.

## Licensing of your change

Put code in the right directory: server-side code under `core/` (AGPL-3.0); SDKs, connectors,
bridges, CLI and contracts in the Apache-2.0 directories. Apache-2.0 code must never import from
`core/`. Start every new source file with an SPDX header, for example:

```go
// SPDX-License-Identifier: AGPL-3.0-only
```

## Local setup

```sh
make bootstrap
make dev
make test
```

## Reporting security issues

Do not open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md).
