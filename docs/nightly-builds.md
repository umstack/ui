# Nightly builds

The **Nightly builds** workflow builds the default branch. It has no schedule until the first stable release,
because nightlies go live without approval. Maintainers select **Run workflow** in GitHub Actions using the default
branch (optionally with `dry_run: true` to verify and pack without uploading); runs on
other branches are skipped.

Every run validates release metadata, installs the committed lockfile with strict peer
checks, prepares a unique prerelease, then runs the package build/export checks,
typechecking, unit tests, and Chromium E2E tests. A failing check prevents publication.

## Install a nightly

After a successful publication, install both core and the chosen adapter:

```sh
pnpm add @umstack/core@nightly @umstack/web@nightly
```

Replace `@umstack/web` with `@umstack/remix`, `@umstack/react`, `@umstack/vue`,
`@umstack/svelte`, `@umstack/solid`, or `@umstack/angular`, and install its declared
framework peers. The icon, CLI, MCP and Oxlint packages are available as `@umstack/icons@nightly`, `@umstack/cli@nightly`,
`@umstack/mcp@nightly` and `@umstack/oxlint-plugin@nightly`.

For reproducible installs, use the exact version from the workflow summary for
all selected umstack packages. Versions follow
`<base>-nightly.<UTC YYYYMMDDHHmmss>.<run ID>.<attempt>`, for example
`0.1.0-nightly.20261113021700.123456789.1`. Run and attempt numbers distinguish
retries. Every public package receives the same version, and published internal
dependencies require that exact nightly version. External dependency ranges
remain unchanged. Nightlies use the `nightly` npm tag; stable `latest` and
prerelease `next` tags are unchanged.

## Workflow setup and artifacts

The workflow must be present on the repository's default branch for scheduling.
Publishing uses the same isolated three-job pipeline as tagged releases (see
[Package publishing](publishing.md)):

- `prepare-and-verify` (`permissions: contents: read`) prepares the disposable nightly
  version, runs full verification, packs tarballs, and uploads them as
  `umstack-nightly-<version>` (retained for 14 days). Browser reports are retained for
  seven days.
- `publish-npm` (`permissions: contents: read, id-token: write`) downloads the verified
  tarballs and publishes all 12 packages to npm under `--tag nightly` using npm OIDC
  Trusted Publishing and `--provenance`. No static `NPM_TOKEN` secret is required once
  Trusted Publishing is configured for `nightly.yml` on npmjs.com. Unlike tagged releases,
  nightlies are not staged for approval. The job runs in the `npm-nightly` GitHub environment,
  which must allow only `main`; npm trusts the workflow only from that environment.
- `publish-github-packages` (`permissions: contents: read, packages: write`) downloads
  the same tarballs and publishes all `@umstack/*` packages to GitHub Packages under
  `--tag nightly` using `GITHUB_TOKEN` when the repository variable
  `PUBLISH_GITHUB_PACKAGES` is `true`. It is not set, so this job is skipped.

Download `umstack-nightly-<version>` from the workflow run to inspect or install a build
without the registry (supply both the core and adapter tarballs when installing locally).
Artifacts remain available if registry publication fails.

Nightlies ignore the release notes in `.changeset/`: they neither need nor use them, and their base
version is the one in the manifests.

The workflow changes manifests only in its disposable checkout, after the frozen install
and before building so generated package metadata has the nightly version. It does not
commit versions, update the lockfile, create Git tags, or create GitHub releases. The
`npm-publish` concurrency group serializes publishing workflows that use that group.
Because publication uses `scripts/publish-tarballs.mjs` on the uploaded tarball artifact,
re-running a failed publish job skips already-published packages cleanly and finishes the
rest; re-running the entire workflow cuts a fresh attempt version.

The schedule, OIDC trusted publishing, and workspace packing behavior follow the official
[GitHub Actions event documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule),
[npm Trusted Publishing documentation](https://docs.npmjs.com/trusted-publishers/),
and [pnpm workspace documentation](https://pnpm.io/workspaces#publishing-workspace-packages).
