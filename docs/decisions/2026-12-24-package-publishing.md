# Multi-registry publishing, OIDC provenance, and local Verdaccio rehearsal

Date: 2026-12-24

## Scope and decision

Hardened package metadata and CI/CD publishing across `.github/workflows/{ci,publish,nightly}.yml`,
`.github/actions/setup/action.yml`, `scripts/{check-release,publish-tarballs,rehearse-publish}.mjs`,
and all ten public `packages/*/package.json` manifests.

### 1. npm Trusted Publishing (OIDC), provenance, and job isolation

Both `publish.yml` and `nightly.yml` previously ran install, build, unit tests, Chromium
E2E, and publishing in a single job using a static `NPM_TOKEN` secret without provenance,
and passed `registry-url: https://registry.npmjs.org` to `actions/setup-node@v7` (which
injects `_authToken=${NODE_AUTH_TOKEN}` into `.npmrc` and warns/conflicts when using
tokenless OIDC).

Both workflows now split into isolated jobs:

- `prepare-and-verify` runs with `permissions: contents: read` only, validates release
  metadata, runs full verification, packs verified `.tgz` tarballs, and uploads them as a
  14-day workflow artifact.
- `publish-npm` runs with `permissions: contents: read, id-token: write`, skips pnpm
  store cache restoration (`cache: 'false'`), downloads the exact verified tarballs via
  SHA-pinned `actions/download-artifact` v8, and publishes via `scripts/publish-tarballs.mjs`
  with `--registry https://registry.npmjs.org --access public --provenance` and no static
  `NPM_TOKEN` or `.npmrc` placeholder.
- `publish.yml` adds a `workflow_dispatch` trigger defaulting to `dry_run: true`, and
  `nightly.yml` adds an optional `dry_run` dispatch input.

### 2. GitHub Packages and JSR assessment

- **GitHub Packages (`https://npm.pkg.github.com`):** Added a dedicated
  `publish-github-packages` job (`permissions: contents: read, packages: write`, no
  `id-token: write`, no `--provenance` because GitHub Packages rejects npm provenance
  attestations) to both `publish.yml` and `nightly.yml`. With the owner decision renaming
  `library-cli` to `@umstack/cli` (see `docs/decisions/2026-12-24-library-name-and-cli-package.md`),
  all ten public packages share the `@umstack` scope and follow one uniform path filtered
  by `--scope-owner "$GITHUB_REPOSITORY_OWNER"`. If the GitHub repository owner does not
  yet match `umstack`, the script logs the reason in `$GITHUB_STEP_SUMMARY` and skips
  cleanly instead of failing the release.
- **JSR (`https://jsr.io`):** Evaluated and rejected. `@umstack/core` exports 69 CSS
  subpaths not supported by JSR `exports`; `@umstack/svelte`, `@umstack/vue`,
  `@umstack/angular`, and `@umstack/solid` rely on framework compiler outputs (`svelte-package`,
  Vite Vue SFC, `ngc` partial Ivy, Solid 2 JSX) and custom export conditions (`"svelte"`)
  rather than raw TS source; `@umstack/cli` and `@umstack/mcp` rely on npm `bin` entries
  and bundled static catalog/skill assets. Documented in [docs/publishing.md](../publishing.md).

### 3. Safe re-run after partial publish and manifest hardening

`scripts/publish-tarballs.mjs` inspects every tarball (requiring root `LICENSE`, root
`README.md`, and zero `workspace:` ranges), sorts packages topologically (`@umstack/core`
first), isolates auth inside a temporary `0600` `--npmrc-auth-file` + `npm_config_userconfig`
(never touching `~/.npmrc`), checks whether `<name>@<version>` already exists on the target
registry before publishing, and handles registry already-published conflict responses
idempotently. Re-running a failed publish job finishes only unpublished packages from the
same verified tarball artifact.

Added `publishConfig.access = "public"`, `keywords`, package-root `LICENSE`, and package
`README.md` across all ten public packages. Fixed two real packaging defects uncovered
during manifest auditing:

- `packages/core/package.json`: moved `"types"` before `"import"` in `exports["."]`.
- `packages/svelte/package.json`: added missing `"types"` entries on 41 component
  subpaths (whose `.d.ts` files were already emitted by `svelte-package`) and normalized
  six `"default"` entries to `"import"`.
- `packages/mcp`: added package-root `LICENSE` (previously only `dist/LICENSE` existed,
  causing `pnpm pack` to omit root `package/LICENSE`).

Because no Git remote is configured, no `repository`, `homepage`, or `bugs` URL was
guessed. `scripts/check-release.mjs` fails closed on real releases with explicit owner
setup instructions pointing to `docs/publishing.md`, while reporting them as warnings in
`--dry-run` mode.

### 4. Local Verdaccio rehearsal and PR CI gate

Added `scripts/rehearse-publish.mjs` (`pnpm rehearse:publish`) using `verdaccio@7.2.0`
as a root devDependency, wired into `.github/workflows/ci.yml` on PRs and pushes to
`main`. The script refuses any non-localhost registry URL, configures Verdaccio so
workspace package scopes are never proxied upstream, uses an isolated temp `HOME` and
`.npmrc`, verifies idempotent re-run skipping, installs all ten packages into a fresh
temp consumer, and verifies every CSS subpath, runtime ESM import, Svelte 5 Vite build,
TypeScript declaration resolution across all non-CSS subpaths, `library` CLI (`list` and
`add counter`), `npx @umstack/cli list`, and `umstack-mcp` stdio `initialize`.

## Verification and limits

- Verified locally against throwaway loopback Verdaccio (publish, idempotent re-run, fresh
  consumer install, runtime/Svelte/CSS/TypeScript/CLI/npx/MCP checks), workspace build,
  export validation, peer checks, and unit tests in `scripts/tests/*.test.mjs`.
- Hosted GitHub Actions execution, npm OIDC token exchange, npm provenance attestation
  verification, and live GitHub Packages upload are unverified locally because no Git
  remote or public registry credentials exist in this environment.
