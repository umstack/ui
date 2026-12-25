# Agent instructions for `.github/`

Read [repository instructions](../AGENTS.md) first. This directory owns CI verification, release/nightly publishing workflows, shared composite actions, and action dependency updates.

## Structure

- `actions/setup/action.yml`: composite action installing the manifest-pinned pnpm (`pnpm/action-setup`) and requested Node major (`24` or `26`) with pnpm lockfile caching.
- `actions/verify/action.yml`: shared composite gate run before merging or publishing (`pnpm lint`, `pnpm check:unused`, `scripts/tests`, `pnpm docs:components --check`, `pnpm props:manifest --check`, `pnpm build`, `pnpm size`, `pnpm typecheck`, `pnpm check:published-types`, `pnpm check:examples`, `pnpm test`, Chromium install, `pnpm test:e2e`, and browser report upload).
- `workflows/ci.yml`: PR and `main` push matrix across Node `24` (engine floor) and `26` (current LTS), plus the `rehearse-publish` job, the separate `visual` screenshot job on an arm64 runner ([docs/visual-tests.md](../docs/visual-tests.md)) and, on PRs, the `release-note` reminder. The reminder fails only on a broken note; a missing note is a warning.
- `workflows/publish.yml`: `v*` tag and manual (dry run by default) release. On npm it only stages versions; a maintainer approves them. See [Package publishing](../docs/publishing.md).
- `workflows/nightly.yml`: scheduled (`02:17 UTC`) and manual default-branch nightly publication workflow (`docs/nightly-builds.md`).
- `workflows/dependency-audit.yml`: `pnpm check:dependencies` (known vulnerabilities and registry signatures) weekly, by hand, and when a pull request changes the lockfile. Kept apart from `verify` so a new advisory does not block unrelated work or a release.
- `dependabot.yml`: weekly grouped updates for `github-actions`.

## Conventions and traps

- **Pin third-party actions to full commit SHAs** with a trailing `# vN` version comment (matching `actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, and `pnpm/action-setup`).
- **Keep least-privilege defaults:** Keep `permissions: contents: read` at workflow level and `persist-credentials: false` on `actions/checkout`. Grant `id-token: write` only to `publish-npm` and `packages: write` only to `publish-github-packages`; npm uses OIDC Trusted Publishing, so do not add an `NPM_TOKEN` secret.
- **Keep the approval step:** `publish.yml` must pass `--stage`, and its npm trusted publisher must not allow direct publishing. Only `nightly.yml` publishes directly, from the `npm-nightly` environment. Renaming either file, that environment, or the repository breaks npm's trust in it.
- **Share gates through `actions/verify`:** Do not duplicate build/typecheck/test/E2E steps inline across workflows; keep CI and release workflows aligned via the composite action.
- **Browser tests:** CI runs one Playwright worker per vCPU and installs only the Chromium headless shell. See [the decision](../docs/decisions/2026-12-25-ci-browser-test-speed.md).
- **Match `package.json` `engines`:** Keep the Node matrix in `ci.yml` and default in `actions/setup/action.yml` aligned with the root `package.json` `engines.node` floor (`>=24.15.0`).
- **Frozen strict-peer install:** Always keep `--frozen-lockfile --strict-peer-dependencies` and `pnpm peers check` ahead of verification.

## Verification

Run the local scripts exercised by CI:

```sh
node --test scripts/tests/*.test.mjs
pnpm docs:components --check
pnpm peers check
pnpm rehearse:publish  # packs and installs all packages through a local throwaway registry
```
