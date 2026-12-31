<!-- SPDX-License-Identifier: Apache-2.0 -->
# Specifications

A specification (spec) says **what** a feature does, which contracts it touches and how we know it
works. An [ADR](../adr/) records **why** one design was chosen. A feature usually has one spec and
zero or more ADRs.

## No spec is required

Specs are optional; nobody has to write, approve or update one before code is merged. A breaking
change to a public contract or a new security design needs only a short note in the issue or PR (see
rule 3 in [AGENTS.md](../../AGENTS.md#rules)). The existing specs stay as records and may lag behind
the code.

## If you write one

- File name: `YYYY-MM-DD-kebab-case-title.md`, the date is when the spec was written.
- Specs whose scope is merged on `main` live in `docs/specs/implemented/`.
- [open-mercato-comparison.md](open-mercato-comparison.md) records which specs were written first and
  which reference specs from Open Mercato they correspond to.
- [_template.md](_template.md) is a starting point; use only the sections that help.
