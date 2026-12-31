# Package Publishing

All twelve public workspace packages (`@umstack/core`, `@umstack/icons`, `@umstack/web`, `@umstack/remix`,
`@umstack/react`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`,
`@umstack/angular`, `@umstack/cli`, `@umstack/mcp`, and `@umstack/oxlint-plugin`) are versioned in
lockstep and published through GitHub Actions. [Changesets](https://github.com/changesets/changesets)
keeps the notes and calculates the next version. It does not publish: do not use `changeset publish`,
`changeset pack`, or `changeset git-tag` here.

## Registries

| Registry | Status | Packages | Auth & Provenance |
| --- | --- | --- | --- |
| **npm** (`https://registry.npmjs.org`) | Supported; tagged releases need approval | All 12 `@umstack/*` packages | npm OIDC Trusted Publishing (`id-token: write` scoped only to `publish-npm`) + `--provenance` |
| **GitHub Packages** (`https://npm.pkg.github.com`) | Skipped while the repository owner is `andrew-shpak` | None now; all 12 if the owner becomes `umstack` (see [Repository owner](#repository-owner)) | `secrets.GITHUB_TOKEN` (`packages: write` scoped only to `publish-github-packages`); no provenance (unsupported by GitHub Packages) |
| **JSR** (`https://jsr.io`) | Not supported | None | Does not fit this distribution (see [JSR assessment](#jsr-assessment)) |

## Workflows

- **CI (`.github/workflows/ci.yml`):** Runs Node 24/26 verification plus the
  `rehearse-publish` job (`pnpm rehearse:publish`) on pull requests and pushes to `main`.
  Pull requests also get a reminder when a public package changed without a release note.
- **Tagged Releases (`.github/workflows/publish.yml`):** Triggered by `v*` tags (stable
  `vMAJOR.MINOR.PATCH` -> `latest`, prerelease `vMAJOR.MINOR.PATCH-rc.1` -> `next`) or
  manual `workflow_dispatch` (defaults to `dry_run: true`). On npm these versions are only
  **staged**: users cannot install them until a maintainer [approves them](#approve-a-release).
- **Nightly Builds (`.github/workflows/nightly.yml`):** Triggered daily at `02:17 UTC` or
  manual `workflow_dispatch` (optional `dry_run: true`) on the default branch. Nightlies go
  live without approval. See [Nightly builds](nightly-builds.md).

Both publishing workflows separate untrusted build/test execution from registry
publication into three jobs:

1. `prepare-and-verify` (`permissions: contents: read`): validates release version and
   manifest metadata, runs frozen install, peer checks, build/export checks, typecheck,
   unit tests, and Chromium E2E, then packs and uploads verified `.tgz` tarballs
   (14-day retention).
2. `publish-npm` (`permissions: contents: read, id-token: write`, pnpm store cache
   disabled): downloads the verified tarballs and runs `scripts/publish-tarballs.mjs`
   against `https://registry.npmjs.org` with `--provenance` and `--access public`. Tagged
   releases add `--stage`, which uploads with `pnpm stage publish`. No static `NPM_TOKEN`
   secret or `.npmrc` token placeholder is used.
3. `publish-github-packages` (`permissions: contents: read, packages: write`, pnpm store
   cache disabled): downloads the same verified tarballs and publishes all `@umstack/*`
   packages matching `github.repository_owner` to `https://npm.pkg.github.com` using
   `GITHUB_TOKEN`.

### Safe re-run after a partial publish

`scripts/publish-tarballs.mjs` uploads packages in dependency order (`@umstack/core` first).
If a run stops midway, click **Re-run failed jobs** in GitHub Actions: the job downloads the
same verified tarballs and finishes the rest. For each package it finds one of these states:

| State on npm | What a re-run does |
| --- | --- |
| Live | Skips it. |
| Staged, waiting for approval | Leaves it alone and lists it as waiting. |
| Uploaded directly (nightly), still being scanned by npm | Leaves it alone and lists it as not public yet. |
| Rejected, or never uploaded | Uploads it. So do not re-run a release you rejected on purpose. |
| The package was never created on npm | Stops before uploading anything. See [First release](#first-release). |

CI cannot look at the staging list: npm allows its short-lived token only to upload. The script
therefore recognizes a staged version by npm's refusal, `Cannot publish over previously staged
version`. The job summary shows each tarball's SHA-1 so the approver can confirm that the staged
copy is the one this run verified. The summary is written even when the job fails, because it
is where the stage ids are listed.

## Cut a release

Each change brings its own note; [.changeset/README.md](../.changeset/README.md) says when and how.
A release then needs these steps, on an up-to-date `main`:

1. Preview the result: `pnpm changeset status --verbose`. The strongest note decides the version:
   from `0.1.0`, `patch` gives `0.1.1`, `minor` gives `0.2.0`, and `major` gives `1.0.0`.
2. Run `pnpm version:packages`. It sets the same version in every public package, adds a section to
   [CHANGELOG.md](../CHANGELOG.md), updates every file that prints the version
   (`versionedFiles` in `scripts/version-packages.mjs`, including the CDN examples and
   `docs/props-manifest.json`), and deletes the used notes. It does not commit, tag or publish.
3. Read the diff and improve the changelog text if needed. Commit it, for example as
   `chore(release): version 0.2.0`.
4. Push the commit, then tag it with the same version (`v0.2.0`) and push the tag. The workflow
   verifies the packages and stages them on npm.
5. [Approve the release](#approve-a-release). Until then nobody can install it.

`scripts/check-release.mjs` stops a tagged release when a package version differs from the tag, when
notes are still waiting in `.changeset/`, or when `CHANGELOG.md` has no section for the version. A
manual dry run only warns about the last two.

The first public release needs the [owner setup](#first-release), then follows the same steps, so it
gets the version its notes produce. `0.1.0` is the unpublished starting point; do not tag it.

For a release candidate, run `pnpm changeset pre enter rc` before step 2. Versions become
`0.2.0-rc.0`, `0.2.0-rc.1` and so on, and publish under `next`. Run `pnpm changeset pre exit` before
step 2 for the final `0.2.0`; its changelog section repeats the notes of all its candidates.

## Approve a release

Do this after every tagged release. Until then `npm install` keeps giving users the previous
version.

1. Open the finished **Publish packages** run on GitHub and read the summary of the **Stage on
   npm** job. All twelve packages must be listed as staged.
2. Run `npm login` once on your computer, then `pnpm stage list`. Compare the versions, the tag
   (`latest` or `next`) and each `shasum` with the summary. To look inside a package, run
   `pnpm stage download <stage-id>`.
3. In an up-to-date checkout of this repository, paste the `pnpm stage approve …` command from
   the summary and enter your 2FA code. pnpm approves `@umstack/core` first and skips a package
   if the core version it needs could not be approved.
4. Check that all twelve are live:

   ```sh
   for name in core icons web remix react vue svelte solid angular cli mcp oxlint-plugin; do
     npm view "@umstack/$name@<version>" name version
   done
   ```

If you sign in with a security key and have no code to type, use the **Staged Packages** tab in
your npmjs.com account settings. Approve `@umstack/core` there first, wait until it is live, then
approve the other eleven. npm is rolling out **Add to batch**, which approves them with one 2FA
check.

**Only some packages were approved.** Approve the rest; nothing needs to be rebuilt. The seven
adapters need the exact same version of `@umstack/core`, so an adapter approved before core
cannot be installed. With core approved first, the remaining packages simply stay on their
previous version.

**You do not want the release.** Reject every waiting package with `pnpm stage reject <stage-id>`.
If some are already live, reject the rest and release a fixed version: a live version cannot be
replaced. Do not leave old releases waiting, because approving one later moves its tag back to
the older version.

## Owner setup steps (required before first real release)

The repository is public at <https://github.com/andrew-shpak/umstack>, and all twelve manifests point
to it. npm compares `repository.url` with the repository that runs the workflow, including letter
case. `scripts/check-release.mjs` stops a real release when a manifest has no repository links, so
add them to every new public package.

Until this setup is done, the nightly workflow fails in its **Publish nightly to npm** job. To
avoid a daily failure, open **Actions** -> **Nightly builds** -> **…** -> **Disable workflow**, and
enable it again in step 7 below.

### First release

npm can stage the first version of a new package, but trusted publishing works only for packages
that already exist. So each package is created once from your computer, and the real first version
then comes from GitHub like every other release.

Do steps 4 to 7 within two days: a trusted publisher expires if it has not completed a publish
48 hours after you add it. If one expires, delete it and add it again.

1. **Prepare the accounts.**
   - On npmjs.com, turn on 2FA for your account and check that you own the `umstack`
     organization (or create it at <https://www.npmjs.com/org/create>).
   - On GitHub, open **Settings** -> **Environments** -> **New environment** and create
     `npm-nightly`. Under **Deployment branches**, choose **Selected branches and tags** and add a
     rule for the branch `main`.
2. **Do a dry run.** Push `main`, then run **Actions** -> **Publish packages** -> **Run workflow**
   with `dry_run` on. All three jobs must pass.
3. **Create the twelve packages.** You need npm 11.15 or newer (`npm --version`). This stages an empty
   version of each package. npm publishes a public placeholder, `0.0.0-stage`, for each name.

   ```sh
   npm login
   packages=(core icons web remix react vue svelte solid angular cli mcp oxlint-plugin)
   work=$(mktemp -d) && cd "$work"
   for name in "${packages[@]}"; do
     mkdir "$name"
     printf '{"name":"@umstack/%s","version":"0.0.0-setup.0","license":"MIT"}\n' "$name" > "$name/package.json"
     (cd "$name" && npm stage publish --access public --tag setup)
   done
   ```

4. **Trust the two workflows.** Run this in the same terminal. When npm asks for 2FA, choose to
   skip further checks for five minutes.

   ```sh
   for name in "${packages[@]}"; do
     npm trust github "@umstack/$name" --repo andrew-shpak/umstack --file publish.yml --allow-stage-publish --yes
     sleep 2
     npm trust github "@umstack/$name" --repo andrew-shpak/umstack --file nightly.yml --env npm-nightly --allow-publish --yes
     sleep 2
   done
   ```

   Never give `publish.yml` permission to publish directly: that would remove the approval step.
   If npm refuses the second entry, add it on npmjs.com under the package's **Settings** ->
   **Trusted publishing**. The website supports up to ten per package.
5. **Release.** Follow [Cut a release](#cut-a-release). Its notes decide the version; do not tag
   `v0.1.0`. Start with a stable version, not a release candidate: until one is approved, a plain
   `npm install @umstack/core` may get the empty placeholder.
6. **Approve it** as described in [Approve a release](#approve-a-release). Then reject the twelve
   `0.0.0-setup.0` versions from step 3; `pnpm stage list` shows their ids. Never approve them.
7. **Start nightlies.** Enable **Nightly builds** if you disabled it, and run it once by hand. This
   confirms its trusted publisher before the two days are over.
8. **Close the token route.** For each package open **Settings** -> **Publishing access** on
   npmjs.com and select **Require two-factor authentication and disallow tokens**. Do not store an
   `NPM_TOKEN` secret in GitHub.

A new public package added later needs steps 3, 4, 6, 7 and 8 for that package before the next tag
or nightly. Otherwise the publish job stops and names it.

### Repository owner

The GitHub owner is the personal account `andrew-shpak`, not `umstack`:

- **npm** does not mind. The npm organization and the GitHub owner may have different names; the
  trusted publishers must name `andrew-shpak/umstack`.
- **GitHub Packages** requires the package scope to equal the GitHub owner. `@umstack/*` packages
  therefore cannot be published there from this repository, and `publish-github-packages` says so
  in its summary and finishes without an error.

Moving the repository to a GitHub organization named `umstack` would turn GitHub Packages on. Before
that, change the links in every manifest and add all the trusted publishers again, because npm does
not let you edit them. Also decide what to do about approval: GitHub Packages has no staging, so a
tagged release would be installable there before you approve it on npm.

## Installing from GitHub Packages

Not available while the repository belongs to `andrew-shpak` (see [Repository owner](#repository-owner)).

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
- Rehearses a tagged release on its own Verdaccio registry: stages all 12 tarballs, confirms none
  can be installed, approves only `@umstack/core`, re-runs the job, then approves the rest and
  compares the live files with the tarballs.
- Publishes all 12 tarballs directly, as a nightly does, and re-runs to verify idempotent
  partial-publish skipping.
- Installs all 12 packages from Verdaccio into a fresh temp consumer and verifies:
  - zero `workspace:` ranges survive in published or installed manifests,
  - `LICENSE` and `README.md` are present at every package root,
  - all `@umstack/core` CSS subpaths resolve to non-empty `.css` files,
  - every runtime export subpath across `@umstack/core`, `@umstack/icons`, `@umstack/web`,
    `@umstack/remix`, `@umstack/react`, `@umstack/vue`, `@umstack/solid`,
    `@umstack/angular`, `@umstack/mcp`, and `@umstack/oxlint-plugin` imports cleanly,
  - every `@umstack/svelte` subpath compiles and bundles with Vite + Svelte 5,
  - TypeScript resolves declarations for every non-CSS export subpath,
  - the `library` CLI binary (`list` and `add counter`), `npx @umstack/cli list`, and
    the `umstack-mcp` stdio JSON-RPC `initialize` handshake all succeed.
- Shuts down Verdaccio and deletes all temp directories on exit or signal.

Verdaccio does not copy npm's trusted publishing, 2FA, `0.0.0-stage` placeholder, or exact error
texts. `scripts/tests/staged-publishing.test.mjs` covers the token exchange and npm's wording with a
fake registry.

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

## Sources

npm: [staged publishing](https://docs.npmjs.com/staged-publishing/),
[trusted publishing](https://docs.npmjs.com/trusted-publishers/),
[`npm stage`](https://docs.npmjs.com/cli/v12/commands/npm-stage/) and
[`npm trust`](https://docs.npmjs.com/cli/v12/commands/npm-trust/). pnpm:
[`pnpm stage`](https://pnpm.io/cli/stage). GitHub:
[environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
and [the npm registry in GitHub Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry).
