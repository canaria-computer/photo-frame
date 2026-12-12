# AGENTS.md

## Scope

These instructions apply to the entire repository.

## Verification After Changes

- Run `pnpm test` and `pnpm build` using the scripts defined in `package.json`.
- Do not run a separate type check.
- If a verification command fails or cannot be run, report the command and the
  reason.

## Destructive Operations

- Before running any operation that could cause loss of existing work or data,
  identify what it will affect, explain the impact, and obtain approval.
  Examples include discarding uncommitted changes, deleting data, and rewriting
  Git history.

## Coding Rules

Follow [CONTRIBUTING.md](./CONTRIBUTING.md) when writing or reviewing code in
this repository.
