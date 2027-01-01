# Agent instructions for `docs/`

Read [repository instructions](../AGENTS.md) first. Files under `docs/` fall into distinct ownership buckets — do not confuse generated guides with hand-authored specs or historical logs.

## Directory map and edit rules

- `components/<slug>/AGENTS.md`: **generated** by `scripts/generate-component-guides.mjs`. Never edit directly; update `scripts/component-examples/` and run `pnpm docs:components`.
- `components/<topic>.md` (`native-html.md`, `accessibility.md`, `dialogs.md`, `checkbox-group.md`, `pagination.md`, `collections.md`, etc.): hand-authored interaction contracts bundled into `@umstack/mcp` as guides.
- `decisions/YYYY-MM-DD-<slug>.md`: append-only architectural decision records. Copy a recent record (e.g., `decisions/2026-12-02-verify-package-entry-files.md`) using `Decision`, `Reasoning and boundaries`, and `Verification` sections.
- `figma/`: `light.tokens.json`, `dark.tokens.json` and `not-exported.md` are **generated** from the core CSS by `pnpm tokens:figma`; `README.md` is the hand-authored import guide.
- `native/`: `UmstackTokens.swift`, `UmstackTokens.kt` and `not-exported.md` are **generated** from the core CSS by `pnpm tokens:native`; `README.md` is hand-authored.
- `domain-logic/`: cross-subsystem reference atlas (`domain-logic/README.md` indexes all domain sheets and invariants).
- Top-level reference docs:
  - `onboarding.md`: fresh-checkout walkthrough.
  - `framework-support.md`: authoritative peer-range baseline table.
  - `heroui-parity.md`: component scope and open adapter parity backlog.
  - `nextui-v2-styles.md` and `umsystem-style-provenance.md`: visual style contracts (bundled into `@umstack/mcp`).
  - `strict-csp.md`: what works under a strict Content Security Policy, and what `pnpm check:csp` checks.
  - `hooks.md`: framework-native media-query and reduced-motion lifecycle examples.
  - `publishing.md` and `nightly-builds.md`: tagged and nightly release contracts, registries, and owner setup.
  - `docs-site-hosting.md`: how to publish the playground at `ui.umstack.com`.
  - `visual-tests.md`: how to run, update, and extend the screenshot suite.
  - `verification.md`: dated historical verification checkpoints.

## Traps

- **Historical checkpoints are not current proof:** Never cite a dated checkpoint in `verification.md` as evidence for a new change.
- **MCP bundles top-level `components/*.md`:** Adding, renaming, or editing `docs/components/<topic>.md`, `heroui-parity.md`, or `umsystem-style-provenance.md` changes `@umstack/mcp`'s bundled guides (`packages/mcp/scripts/generate-catalog.ts`).
- **Keep links relative and verified:** Broken relative paths fail `scripts/tests/agent-guidance.test.mjs`.

## Verification

```sh
pnpm docs:components --check
node --test scripts/tests/agent-guidance.test.mjs
```

If you changed a guide bundled by `@umstack/mcp`, also run `pnpm --filter @umstack/mcp test`.
