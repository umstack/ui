# Package Publishing

All ten public workspace packages (`@umstack/core`, `@umstack/web`, `@umstack/remix`,
`@umstack/react`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`,
`@umstack/angular`, `@umstack/cli`, and `@umstack/mcp`) are versioned in lockstep and
published through GitHub Actions. [Changesets](https://github.com/changesets/changesets) keeps the
notes and calculates the next version. It does not publish: do not use `changeset publish`,
`changeset pack`, or `changeset git-tag` here.

## Registries

| Registry | Status | Packages | Auth & Provenance |
| --- | --- | --- | --- |
| **npm** (`https://registry.npmjs.org`) | Supported | All 10 `@umstack/*` packages | npm OIDC Trusted Publishing (`id-token: write` scoped only to `publish-npm`) + `--provenance` |
| **GitHub Packages** (`https://npm.pkg.github.com`) | Supported | All 10 `@umstack/*` packages (when repository owner is `umstack`) | `secrets.GITHUB_TOKEN` (`packages: write` scoped only to `publish-github-packages`); no provenance (unsupported by GitHub Packages) |
| **JSR** (`https://jsr.io`) | Not supported | None | Does not fit this distribution (see [JSR assessment](#jsr-assessment)) |

## Workflows

- **CI (`.github/workflows/ci.yml`):** Runs Node 24/26 verification plus the
  `rehearse-publish` job (`pnpm rehearse:publish`) on pull requests and pushes to `main`.
  Pull requests also get a reminder when a public package changed without a release note.
- **Tagged Releases (`.github/workflows/publish.yml`):** Triggered by `v*` tags (stable
  `vMAJOR.MINOR.PATCH` -> `latest`, prerelease `vMAJOR.MINOR.PATCH-rc.1` -> `next`) or
  manual `workflow_dispatch` (defaults to `dry_run: true`).
- **Nightly Builds (`.github/workflows/nightly.yml`):** Triggered daily at `02:17 UTC` or
  manual `workflow_dispatch` (optional `dry_run: true`) on the default branch. See
  [Nightly builds](nightly-builds.md).

Both publishing workflows separate untrusted build/test execution from registry
publication into three jobs:

1. `prepare-and-verify` (`permissions: contents: read`): validates release version and
   manifest metadata, runs frozen install, peer checks, build/export checks, typecheck,
   unit tests, and Chromium E2E, then packs and uploads verified `.tgz` tarballs
   (14-day retention).
2. `publish-npm` (`permissions: contents: read, id-token: write`, pnpm store cache
   disabled): downloads the verified tarballs and runs `scripts/publish-tarballs.mjs`
   against `https://registry.npmjs.org` with `--provenance` and `--access public`. No
   static `NPM_TOKEN` secret or `.npmrc` token placeholder is used.
3. `publish-github-packages` (`permissions: contents: read, packages: write`, pnpm store
   cache disabled): downloads the same verified tarballs and publishes all `@umstack/*`
   packages matching `github.repository_owner` to `https://npm.pkg.github.com` using
   `GITHUB_TOKEN`.

### Safe re-run after a partial publish

`scripts/publish-tarballs.mjs` publishes packages in topological dependency order
(`@umstack/core` first). Before uploading each tarball, it checks whether that exact
`<name>@<version>` already exists on the target registry (and also treats registry
already-published conflict responses as skipped). If a registry outage interrupts a
release mid-way, click **Re-run failed jobs** in GitHub Actions: the job downloads the
same verified tarball artifact, skips already-published packages, and finishes the rest.

## Owner setup steps (required before first real release)

This repository currently has no configured Git remote, so no repository URL has been
guessed in package manifests. Complete these steps before pushing your first `v*` tag or
running a non-dry-run nightly:

1. **Create the GitHub repository and remote.**
   - To publish all 10 `@umstack/*` packages to GitHub Packages automatically, host the
     repository under the `umstack` GitHub organization so `github.repository_owner`
     matches the `@umstack` scope.
   - If the repository lives under a different owner, `publish-github-packages` logs the
     scope mismatch in the job summary and skips cleanly without failing the npm release.

2. **Add `repository`, `homepage`, and `bugs` to every `packages/*/package.json`.**
   - npm provenance verification and GitHub Packages repository linking require an exact,
     case-sensitive match between `repository.url` and the GitHub repository URL.
   - `scripts/check-release.mjs` fails closed on real releases (and warns on `--dry-run`)
     until all 10 public manifests include valid non-placeholder values:

   ```json
   "repository": {
     "type": "git",
     "url": "git+https://github.com/<owner>/<repo>.git",
     "directory": "packages/<dir>"
   },
   "homepage": "https://github.com/<owner>/<repo>#readme",
   "bugs": {
     "url": "https://github.com/<owner>/<repo>/issues"
   }
   ```

   Replace `<owner>/<repo>` with the real GitHub repository path and `<dir>` with each
   package folder (`core`, `web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`,
   `cli`, `mcp`).

3. **Bootstrap each package once on npmjs.com and configure Trusted Publishing.**
   - Ensure the `@umstack` npm organization/scope exists and you have publish rights.
   - npm Trusted Publishers are configured per package on npmjs.com after the package
     exists on the registry. Perform the initial bootstrap publish once (for example,
     using a short-lived granular access token), or use npm org-level trusted publisher
     controls if enabled for your organization.
   - For each of the 10 packages on npmjs.com (`Settings` -> `Trusted Publishers`), add
     **GitHub Actions** entries matching your exact GitHub owner, repository name, and
     workflow filenames:
     - `publish.yml`
     - `nightly.yml`
   - npm provenance needs a public repository. `publish.yml` and `nightly.yml` always pass
     `--provenance`, so remove that flag if the repository stays private.
   - Once Trusted Publishing is configured, do not store a long-lived `NPM_TOKEN` secret
     for these workflows.

4. **Verify via manual dry run before tagging.**
   - Run **Publish packages** (`publish.yml`) via **Run workflow** with `dry_run: true`.
   - Confirm `prepare-and-verify`, `publish-npm` (dry-run), and
     `publish-github-packages` (dry-run) all succeed and review the step summaries.

5. **Cut the first release** with the steps below. The manifests already say `0.1.0`, which was never
   tagged. To release exactly that version, tag a commit that has no notes waiting in `.changeset/`;
   otherwise the first release takes the next version.

## Cut a release

Each change brings its own note; [.changeset/README.md](../.changeset/README.md) says when and how.
A release then needs these steps, on an up-to-date `main`:

1. Preview the result: `pnpm changeset status --verbose`. The strongest note decides the version:
   from `0.1.0`, `patch` gives `0.1.1`, `minor` gives `0.2.0`, and `major` gives `1.0.0`.
2. Run `pnpm version:packages`. It sets the same version in every public package, adds a section to
   [CHANGELOG.md](../CHANGELOG.md), updates the versions in `README.md`,
   `packages/mcp/README.md` and the playground header, and deletes the used notes. It does not
   commit, tag or publish.
3. Read the diff and improve the changelog text if needed. Commit it, for example as
   `chore(release): version 0.2.0`.
4. Push the commit, then tag it with the same version (`v0.2.0`) and push the tag. The workflow
   verifies and publishes as before.

`scripts/check-release.mjs` stops a tagged release when a package version differs from the tag, when
notes are still waiting in `.changeset/`, or when `CHANGELOG.md` has no section for the version. A
manual dry run only warns about the last two.

The first public release follows the same steps, so it gets the version its notes produce. `0.1.0`
is the unpublished starting point; do not tag it.

For a release candidate, run `pnpm changeset pre enter rc` before step 2. Versions become
`0.2.0-rc.0`, `0.2.0-rc.1` and so on, and publish under `next`. Run `pnpm changeset pre exit` before
step 2 for the final `0.2.0`; its changelog section repeats the notes of all its candidates.

## Installing from GitHub Packages

Consumers installing `@umstack/*` from GitHub Packages configure the scope registry in
their project `.npmrc` (GitHub Packages requires authentication even for public packages):

```ini
@umstack:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

## Local publish rehearsal

Run the end-to-end packaging rehearsal locally at any time:

```sh
pnpm rehearse:publish
```

Pass `--skip-build` (`node scripts/rehearse-publish.mjs --skip-build`) if `pnpm build`
was just run. The script:

- Refuses any non-localhost registry URL.
- Starts a throwaway Verdaccio instance on an ephemeral `127.0.0.1` port inside a temp
  directory, with `@umstack/*` never proxied upstream (so workspace package names are
  never queried on any public registry).
- Uses an isolated temporary `HOME` and `.npmrc` (`--npmrc-auth-file` /
  `npm_config_userconfig`), never reading or modifying `~/.npmrc`.
- Publishes all 10 tarballs via `scripts/publish-tarballs.mjs` and re-runs to verify
  idempotent partial-publish skipping.
- Installs all 10 packages from Verdaccio into a fresh temp consumer and verifies:
  - zero `workspace:` ranges survive in published or installed manifests,
  - `LICENSE` and `README.md` are present at every package root,
  - all `@umstack/core` CSS subpaths resolve to non-empty `.css` files,
  - every runtime export subpath across `@umstack/core`, `@umstack/web`,
    `@umstack/remix`, `@umstack/react`, `@umstack/vue`, `@umstack/solid`,
    `@umstack/angular`, and `@umstack/mcp` imports cleanly,
  - every `@umstack/svelte` subpath compiles and bundles with Vite + Svelte 5,
  - TypeScript resolves declarations for every non-CSS export subpath,
  - the `library` CLI binary (`list` and `add counter`), `npx @umstack/cli list`, and
    the `umstack-mcp` stdio JSON-RPC `initialize` handshake all succeed.
- Shuts down Verdaccio and deletes all temp directories on exit or signal.

## JSR assessment

JSR (`https://jsr.io`) is intentionally **not** configured as a publishing target for
this workspace:

- **CSS subpath exports:** `@umstack/core` exports 69 `.css` subpaths (`@umstack/core/css`,
  `@umstack/core/css/button`, etc.). JSR `exports` only support JavaScript/TypeScript/JSON
  module entrypoints and do not serve raw CSS stylesheet subpaths.
- **Framework compiler outputs & conditions:** `@umstack/svelte` distributes Svelte 5
  `.svelte` components with the `"svelte"` export condition (`svelte-package` output),
  `@umstack/vue` ships Vite-compiled Vue SFC output, `@umstack/angular` ships `ngc`
  partial-compiled Ivy declarations, and `@umstack/solid` ships compiled Solid 2 JSX.
  JSR expects raw TypeScript ESM source validated by its `slow-types` checker rather than
  pre-compiled framework bundles and custom export conditions.
- **CLI/MCP binaries and bundled assets:** `@umstack/cli` (`bin.library`) and
  `@umstack/mcp` (`bin.umstack-mcp` plus static `dist/catalog.json` and `dist/skills/**`)
  rely on npm `bin` metadata not modeled by `jsr.json`.
- **Lockstep coherence:** Publishing only JS utility helpers from `@umstack/core` to JSR
  without its CSS subpaths or any of the seven framework adapters would split the
  lockstep distribution across incompatible registries.
