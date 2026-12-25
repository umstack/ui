# Release notes, versions and the changelog

Date: 2026-12-24

## Decision

- **Changesets keeps the notes and calculates the version.** All `@umstack/*` packages are one `fixed`
  group in `.changeset/config.json`, so any note moves every public package to the same version. The
  private playground has no version and is left out.
- **Publishing does not change.** `v*` tags still start `.github/workflows/publish.yml`, which verifies,
  packs and uploads tarballs with `scripts/publish-tarballs.mjs`. Tagged versions wait on npm for
  approval ([staged publishing](2026-12-24-staged-npm-publishing.md)). `changeset publish` is not used.
- **One changelog at the root.** `pnpm version:packages` (`scripts/version-packages.mjs`) runs
  Changesets, then writes one section to `CHANGELOG.md`. It also updates the versions printed in
  `README.md`, `packages/mcp/README.md` and the playground header, which were edited by hand before.
- **A tag needs its notes.** `scripts/check-release.mjs` stops a real release while notes wait in
  `.changeset/` or when the changelog has no section for the version. Dry runs warn. Nightly runs
  use `--metadata-only` and skip this check.
- **The pull request check is a reminder.** A missing note gives a warning and the job passes. Tests,
  READMEs and agent guides do not count as package changes. `pnpm changeset --empty` says "no release
  needed". Only a broken note fails the job, because it would also break the next release.

## Follow-up choices

The owner left these three choices to the agent on 2026-12-24.

- **The first public release takes the version its notes produce.** `0.1.0` stays the unpublished
  starting point. Tagging it would mean releasing before any note is waiting, and its changelog
  section could not say what changed.
- **A missing note stays a warning.** Much work reaches `main` through local merges that never run the
  pull request job, so blocking would add friction without closing that gap. Reconsider it if a
  release goes out with a visible change missing from the changelog.
- **umstack stays on `0.x` for now.** Breaking changes remain `minor` notes. Consider `1.0.0` once the
  packages are public and two releases in a row need no breaking change. The owner still confirms
  that move, because a published version cannot be taken back.

## Reasoning and boundaries

- Changesets writes one changelog per package by default. With ten packages in lockstep, one note
  would be repeated in several files and the other files would say "No changes in this release".
  The root file names the affected packages in each line instead. It is not part of the npm tarballs.
- While the version is `0.x`, a breaking change is a `minor` note that starts with `**Breaking:**`.
  One `major` note would move all packages to `1.0.0`, so that stays an owner decision. The tooling
  does not block it; the version step prints the new version before anything is committed.
- The first changelog section describes `0.1.0` as a starting point. There are no Git tags, so no
  earlier releases are listed.
- The reminder looks at files inside a package folder. Edits to `skills/` or to guides bundled by
  `@umstack/mcp` ship too, but do not trigger it; `AGENTS.md` asks for a note there.
- The version step compares with the local `main` branch, so it needs one.

## Verification

- `scripts/tests/version-packages.test.mjs` runs the real Changesets configuration on temporary
  checkouts: a normal release, release candidates with a final release, failures that must leave
  files unchanged, and the reminder's file patterns.
- Rehearsed in a full temporary copy: a `minor`, a `patch` and an empty note moved all ten packages
  from `0.1.0` to `0.2.0`. The old tag was refused, the new tag passed once the copy had placeholder
  repository fields, and the nightly version became `0.2.0-nightly.*`. `pnpm rehearse:publish` then
  published and installed the ten packages from a throwaway local registry.
- The shell steps of the `release-note` job were run locally for a docs-only change, a missing note, a
  broken note and an empty note. The job itself has not run on GitHub, because there is no remote.
- `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm peers check`, `pnpm docs:components --check` and
  the script tests passed. Browser tests were not run.
