# AGENTS.md

Instructions for coding agents working in this monorepo. Human contributors: read [CONTRIBUTING.md](CONTRIBUTING.md).

## Rules

These apply to people and agents alike.

1. One issue or PR per outcome. Say what "done" looks like and what is out of scope.
2. Keep PRs small. Never stack more than two.
3. No spec is needed. The one exception is a short note, in the issue or PR, for a breaking change to a public contract (`proto/`, `nurtuo.flow/v1`, `nurtuo.bundle/v1`, `core/control-plane/openapi.yaml`, CLI flags, MCP tool schemas, runtime config keys) or for a new security design.
4. New behaviour comes, in the same PR, with a test that fails without it.
5. A flaky test is a bug. Fix it; do not just re-run it.
6. Green required checks (`go`, `ts`, `proto`, `licenses`, `bridge-dotnet`, `license/cla`) are enough to merge. The owner merges.
7. Independent review happens only when the owner asks, or when the change touches authentication or authorization, secrets, signatures, sandboxing, licences or contracts.
8. A review is one pass. After the fixes, the re-check covers the blockers only.
9. PRs are squash-merged with a Conventional Commit message (`feat(runtime): ...`, `fix(canvas): ...`) that says why.
10. Keep the AGPL/Apache boundary, never edit generated code by hand, never commit secrets.

## Working in the repository

- Check the Task Router below before researching or coding. Existing specs in [docs/specs/](docs/specs/) and ADRs in [docs/adr/](docs/adr/) are useful background.
- Branch from `main` (trunk-based).
- Apache-2.0 packages that users consume need a changeset (`pnpm changeset`), or a note for the Go module tag (see [CONTRIBUTING.md](CONTRIBUTING.md)).
- Put code in the directory whose license fits. `core/` is AGPL-3.0-only; `proto/`, `sdk/`, `connectors/`, `bridges/`, `cli/`, `examples/`, `docs/` are Apache-2.0. Root files and new `scripts/*` files are `AGPL-3.0-only`. Start every new source file with an SPDX header matching the directory license (see [LICENSING.md](LICENSING.md), [docs/adr/0001-monorepo-license-split.md](docs/adr/0001-monorepo-license-split.md)). New Markdown under `docs/` starts with `<!-- SPDX-License-Identifier: Apache-2.0 -->`; the one exception is lesson records in `docs/lessons/`, which start with `---` frontmatter and carry the SPDX comment right after it.
- Change `.proto` files only under `proto/`, then run `make gen` and commit the regenerated code (`sdk/go/gen`, `sdk/ts/proto/src/gen`). Also regenerate the committed Python stubs with `python bridges/python/scripts/gen_proto.py` (CI checks `gen_proto.py --check` in `bridge-python`).
- When a lesson record matches your task, read it: see [docs/lessons/README.md](docs/lessons/README.md). Never bulk-read `docs/lessons/`.

## Never

- Never push to `main`. Open a PR from a branch.
- Never import or depend on `core/` (AGPL) from an Apache-2.0 directory. `make boundaries` enforces this.
- Never edit generated files by hand. Regenerate them instead:
  - `sdk/go/gen`, `sdk/ts/proto/src/gen`: `make gen`.
  - `bridges/python/src/nurtuo_bridge/_gen/`: `python bridges/python/scripts/gen_proto.py`.
  - `sdk/ts/flow-schema/src/schema.generated.ts`, `sdk/go/flow/flow.v1.schema.json`: `pnpm --filter @nurtuo/flow-schema run sync`.
  - `sdk/ts/client/src/schema.generated.ts`: `pnpm --filter @nurtuo/client run gen`.
  - `core/mcp/src/connectors.generated.ts`: `pnpm --filter @nurtuo/mcp run sync`.
  - `docs/flow-reference.md`: `node scripts/gen-flow-reference.mjs`.
- Never commit credentials, tokens, private keys, or secrets. Never open a public issue for a vulnerability; follow [SECURITY.md](SECURITY.md).
- Never disable or weaken a check, a workflow permission, branch protection or a licence file without saying so at the top of the PR description.
- Never rename or restructure proto messages without checking [docs/lessons/proto-message-name-descriptor-breaks-csharp.md](docs/lessons/proto-message-name-descriptor-breaks-csharp.md).

## Validation Commands

Choose the smallest set that covers your change. Do not run the full monorepo suite for a docs-only change.

| Change | Command |
|---|---|
| Docs / Markdown / links | `node scripts/check-docs-links.mjs` for links; `make docs` also validates `examples/flows/reference/` and needs `pnpm --filter @nurtuo/flow-validate build` first |
| Example operation catalog | `node scripts/check-example-operations.mjs` |
| License or import boundaries, SPDX headers | `make boundaries` (checks SPDX only in `*.go`, `*.ts`, `*.tsx`, `*.proto`, not Markdown) |
| `proto/` | `buf lint`, `buf breaking`, then `make gen` |
| Go code | `go test -race ./<module-path>/...` in the touched module (modules: see `go.work`) |
| TS packages | `pnpm --filter <package> run test` (also `lint`, `typecheck`) |
| Hot path (`core/runtime`) | `NURTUO_PERF=1 go test -p 1 ./internal/bench -run TestPerfBudget` in `core/runtime` |
| Cross-cutting or before a large PR | `make lint`, `make test`, `make build` |

- First-time setup: `make bootstrap` (pinned toolchain in `.mise.toml`). `make tools` installs the protobuf plugins.
- `make dev` runs the canvas and a standalone runtime.

## Task Router

| Area | Path | Key rule |
|---|---|---|
| Runtime, control plane, deploy, MCP, AI | `core/` (`core/runtime`, `core/control-plane`, `core/deploy`, `core/mcp`, `core/ai`) | AGPL-3.0-only. Never imported by Apache-2.0 code. Tests in the same PR. |
| Canvas (web UI) | `core/web` | AGPL-3.0-only. Check with `pnpm --filter @nurtuo/web run test` / `lint` / `typecheck`. |
| Connectors | `connectors/` | Apache-2.0. Read [docs/connector-authoring.md](docs/connector-authoring.md) and `docs/connectors/` first. |
| Protobuf contracts | `proto/` | Apache-2.0. Run `buf breaking`; regenerate with `make gen`; breaking change: rules 3 and 7. |
| CLI | `cli/` | Apache-2.0. Flags are public contract. See [docs/cli.md](docs/cli.md). |
| SDKs | `sdk/go`, `sdk/ts/*` | Apache-2.0. `sdk/go/gen` and `sdk/ts/proto/src/gen` are generated. |
| Language bridges | `bridges/jvm`, `bridges/python`, `bridges/dotnet` | Apache-2.0. JVM and .NET stubs are generated in the bridge build; Python stubs are committed (see Never). |
| Examples | `examples/` | Apache-2.0. Flow examples under `examples/flows/reference/` are validated by `make docs`; operation catalogs by `node scripts/check-example-operations.mjs`. |
| Specs and ADRs | `docs/specs/`, `docs/adr/` | Background records; no spec is required (rule 3). |
| Docs | `docs/` | Apache-2.0 SPDX comment first (not in lesson records). Run `make docs`. |
| Lessons | `docs/lessons/` | Route first, open only matching records. Frontmatter `---` first, SPDX comment after it. |

## Skills

Imported third-party skills live in `.agents/skills/` (source of truth; MIT, see [NOTICE](.agents/skills/NOTICE.md)). Copies in `.claude/skills/` and `.cursor/skills/` are kept identical by `scripts/check-agent-skills-sync.sh`; edit only `.agents/skills/`.

| Skill | Use it when |
|---|---|
| `git-guardrails-claude-code` | Changing or debugging the git safety hook (`scripts/hooks/block-dangerous-git.sh`, tests: `scripts/test-git-guardrails.sh`). If a git command is blocked, stop and ask; never work around it. |
| `domain-modeling` | A term is fuzzy or overloaded, or you add to `docs/GLOSSARY.md` or write an ADR in `docs/adr/`. Both live under `docs/`, not at the repo root as the skill's examples show. Do not invent decisions. |
| `grill-with-docs` | Stress-testing a plan or design before building it. Depends on `grilling`. |
| `grilling` | Interviewing the user round by round to stress-test a plan or decision. Dependency of `grill-with-docs`; also usable on its own. |
| `to-tickets` | Splitting a plan or spec into issues. |
| `setup-pre-commit` | Only when the owner asks. Do not run it on your own: pre-commit hooks are not installed in this repo. |
