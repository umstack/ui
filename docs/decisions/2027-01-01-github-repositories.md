# GitHub repositories umstack/ui and umstack/form

Date: 2027-01-01

## Decision

The owner deleted `andrew-shpak/umstack` and asked for new repositories: one named after the UI library and one for forms.
They are `umstack/ui` and `umstack/form`, both public, in the GitHub organization `umstack`. The names match
`@umstack/*` and umstack.com. The local history stays.

## Consequences

- The links in all public manifests name `umstack/ui`. Nothing was on npm yet, so no trusted publisher had to change.
- The owner name now equals the npm scope, which would turn GitHub Packages on. It stays off until the repository variable
  `PUBLISH_GITHUB_PACKAGES` is `true`, because it publishes without approval. See the earlier
  [staged publishing decision](2026-12-24-staged-npm-publishing.md).
- Nightly builds have no schedule until the first stable release, also because they go live without approval.
- Issues, pull requests, stars and run history of the old repository are gone.
