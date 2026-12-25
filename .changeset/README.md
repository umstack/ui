# Release notes waiting for the next version

Each `.md` file here is one note about a change to a public `@umstack/*` package. The next
release turns all of them into one version and one section of [CHANGELOG.md](../CHANGELOG.md),
then deletes them.

Add a note in the same commit or branch as the change:

```sh
pnpm changeset                                             # asks questions
pnpm changeset --minor @umstack/core,@umstack/react -m "Add an \`outline\` variant to Button."
pnpm changeset --empty -m "Refactor only."                 # no release needed
```

A note is a small file, so writing it by hand works too:

```md
---
"@umstack/core": patch
"@umstack/vue": patch
---

Keep focus where the user moved it when a toast closes.
```

- List the packages whose users notice the change. All public packages still get the same version.
- `patch`: a fix. `minor`: something new, or a breaking change while the version is `0.x`.
  `major`: moves every package to `1.0.0`, so use it only when the owner asks for that.
- Write one or two sentences for people who use the package. Start a breaking change with
  `**Breaking:**` and say what to do about it.
- Tests, docs, the playground, CI and repository tooling need no note.

The release steps are in [docs/publishing.md](../docs/publishing.md#cut-a-release).
