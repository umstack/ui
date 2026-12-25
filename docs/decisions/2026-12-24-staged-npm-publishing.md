# Staged npm publishing for tagged releases

Date: 2026-12-24

## Decision

- `publish.yml` stages every tagged release on npm (`latest` and `next`). Users can install it only
  after a maintainer approves it with 2FA. The owner asked for this for stable releases.
- `nightly.yml` keeps publishing directly, from a new GitHub environment named `npm-nightly`.
- All public manifests now link to `https://github.com/andrew-shpak/umstack`. This replaces the
  "no Git remote" parts of [2026-12-24-package-publishing.md](2026-12-24-package-publishing.md).
- The steps for the owner are in [publishing.md](../publishing.md).

## Reasoning and boundaries

- **The first release can be staged.** The article behind this idea says it cannot. That was true
  in May 2026; npm [changed it on 2 October 2026](https://github.blog/changelog/2026-10-02-npm-staged-publishing-now-supports-creating-new-packages/)
  and now publishes a `0.0.0-stage` placeholder. Trusted publishing still needs an existing package,
  so the owner creates each name once by staging an empty version. The first real version then comes from
  CI with provenance instead of from a laptop.
- **`next` is staged too.** npm grants permissions per workflow file, not per tag. Letting
  `publish.yml` publish release candidates directly would let it publish stable versions directly.
  Release candidates are rare and tagged by hand, so one approval is acceptable.
- **Nightlies are not staged.** Ten approvals a day would be ignored or clicked through. The cost is
  a real gap: npm cannot limit `nightly.yml` to the `nightly` tag, so someone who can change that
  file on `main` could publish any version without approval. The environment limits this to `main`.
  Closing the gap completely means not publishing nightlies to npm.
- **pnpm does the staging.** The pinned pnpm 12 has `pnpm stage`, so CI needs no second tool.
  `pnpm stage approve` also approves in dependency order, which matters because adapters need the
  exact core version.
- **A re-run recognizes npm's refusal text.** CI's token cannot list staged versions. The script
  matches "previously staged version" and not the 409 status, which npm also uses for write
  conflicts. The same text appears when npm is still scanning a direct publish, so nightly re-runs
  no longer fail on it. Messages are unwrapped first, because pnpm breaks them across lines; before
  this change a wrapped "previously published versions" message was missed as well.
- **The script checks that all packages exist before it uploads.** Otherwise a new eleventh package
  would fail after others were already uploaded.
- **GitHub Packages is unchanged.** It has no staging, but it skips every package while the GitHub
  owner is `andrew-shpak`. Moving the repository to a `umstack` organization would reopen this.

## Verification

- `scripts/tests/staged-publishing.test.mjs` runs the real pnpm against a fake npm on localhost:
  trusted-publishing token exchange, staging, partial approval, an interrupted run, a missing
  package, and direct publishing.
- `pnpm rehearse:publish` stages, partly approves, re-runs and approves all ten real tarballs on
  Verdaccio. The owner's package-creation loop was run with npm 11.21 against Verdaccio, and the
  `npm trust` commands with `--dry-run`.
- Not verified: anything on the real npm or GitHub. That includes the placeholder, provenance on a
  staged version, two trusted publishers per package through `npm trust` (its help still says one;
  npm's website guide says ten), and whether staging alone counts as the first publish that keeps a
  trusted publisher from expiring. The guide therefore asks for approval within the same two days.
