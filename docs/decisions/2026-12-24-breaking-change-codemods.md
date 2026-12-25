# Codemods for breaking changes in `library migrate`

Date: 2026-12-24

## Decision

`@umstack/cli` gets a `migrate` command that updates application code for breaking changes in
`@umstack/*`. It previews by default. `--write` changes files and stops when the Git repository
has uncommitted changes, or when there is no repository, unless `--allow-dirty` is passed.

It ships with two migrations:

- `remix-component-props`: components written for `@remix-run/component` 0.x, including the
  `counter` and `toggle` files this CLI copied before 2026-11-13.
- `input-default-value`: React and Solid `Input` with a literal `value` and no change handler.

## Breaking changes reviewed

Exports, exported types, props, CSS classes, `data-*` attributes, and `--um-*` tokens at HEAD were
compared with snapshots from 2026-04 to 2026-12. No release exists and no `@umstack/*` package is on
npm, so only someone using a checkout or a tarball could have met any of these.

| Change | Commit | Result |
| --- | --- | --- |
| Remix 0.x to 1.x: `(handle, setup)` and `(props) => ...` replaced by `handle.props`. Copied templates fail with a `TypeError` | `347ba18`, `7da24e8` | Migration |
| `Input` `value` is controlled in React, Solid, and Angular, so a field without a handler rejects typing | `4436267`, `9ee7e8a`, `e446f5e` | Migration for React and Solid; Angular is reported |
| CLI package `library-cli` renamed to `@umstack/cli` | `e3d4605` | None. `library-cli` on npm belongs to another author (0.1.7, 2022), so a rename could replace a package that was never ours |
| `@umstack/core/{button,input,modal}` and core `Um*` element classes moved to `@umstack/web`; Angular `Um*Component` classes renamed to `Um*` | `82df98d`, `8ba8280` | None. The old names existed for one day after the first scaffold, and never in a usable release |
| Vue `useAnnouncer()` returns `{ announce }` | `61fefcc` | None. The old form existed for a few hours |
| `DropdownItem` ref and event types changed from `div` to `button` in React and Solid | 2026-12-24 overlay work | None. The type checker names each place |
| Solid 1 to 2, Angular, and other framework upgrades | `9496117` and others | None. Those frameworks own their migration guides |

No CSS class, attribute, or token that existed in the snapshots has been removed.

## Reasoning and boundaries

- The CLI already runs through `npx`, so a separate codemod package would add a second thing to
  install and version.
- `@babel/parser` finds the code and supplies offsets; edits are text replacements at those offsets,
  so formatting and comments outside a change survive. It is the CLI's first runtime dependency.
- `setup` is an ordinary prop in Remix 1.x. The migration therefore keeps `setup={...}` elements
  working instead of also rewriting every element. New copies of the templates take direct props.
- After an edit, the runner migrates the result again. If that finds more edits or a syntax error,
  the file is left alone and reported.
- No migration affects Vue or Svelte files. Angular templates are found by a text scan, which can
  match a commented-out element, so they are only reported.
- There is no version filter, because every version so far is 0.1.0. Migrations ignore code that is
  already current, except that a new `Input` deliberately locked with a literal `value` and no
  `readOnly` looks the same as an old one.

## Verification

- CLI tests run the built command on temporary Git repositories: preview, write, second run, dirty
  and missing repositories, ignored files, links, line endings, invalid UTF-8, parse errors, and
  each refusal.
- The `before` templates are the exact text the first CLI version copied. The migrated files compile
  against the installed Remix runtime and run on it in `cli-templates.test.tsx`; the originals fail.
- Existing Input tests in React, Solid, and Angular prove that a `value` without an accepted change
  restores the old text.
- No migration was run on a real application.
