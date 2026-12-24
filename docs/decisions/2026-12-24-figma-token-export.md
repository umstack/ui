# Export theme tokens for Figma

Date: 2026-12-24

## Decision

`pnpm tokens:figma` reads `theme.css` and `animations.css` and writes `light.tokens.json`,
`dark.tokens.json` and `not-exported.md` to `docs/figma/`. The token files use the Design Tokens
Community Group format, version 2025.10, limited to the types and units that Figma's own variable
import documents. The outputs are committed, so a designer can download them without a checkout.

`scripts/theme-tokens.mjs` reads the CSS, `scripts/figma-tokens.mjs` converts it, and
`scripts/export-figma-tokens.mjs` is the command. They use only Node built-ins.

## Reasoning and boundaries

- **Native import, two files.** Figma imports this format without a plugin and creates one mode per
  file, so one combined file is not possible. Figma lists paid and Education plans for import and
  modes. No plugin-free route for the free Starter plan is documented.
- **CSS stays the source.** There is no second token list. The reader throws on a `--um-*`
  declaration that it cannot assign to a mode. Values it cannot convert appear in `not-exported.md`.
- **Both modes or neither.** Figma creates a variable only when every file has the token with the
  same type. A token that fails in one mode is therefore left out of both files and reported.
- **Names follow the CSS.** A variable is `<type>/<name without --um->`. No hand-written category
  list is needed, and `primary` and `primary-500` can exist together without the format's `$root`
  tokens, which Figma's import page does not mention.
- **Units change.** `rem` becomes `px` at 16 px, `ms` becomes seconds, and opacity becomes 0 to 100.
- **Only real references are links.** `var()` values stay references. Equal colors are not linked,
  because the CSS does not state that relation.
- **Not exported:** 3 shadows, 6 easing values and 12 animations. The format can describe shadows and
  curves, but Figma's import list does not include them.
- The files hold only the default theme. An application that overrides `--um-*` properties is not
  covered.

## Verification

- Both files passed the official 2025.10 JSON schema in a one-time run with Ajv. Copies with a wrong
  unit and a hex-string color failed it, as expected. This run needs the network, so it is not part
  of CI.
- `scripts/tests/figma-tokens.test.mjs` covers both modes, conversions, references, skipped values,
  full coverage of the declared properties, and the match between the CSS and the committed files.
- Nobody has imported the files into Figma yet. Mode names, the result on the Starter plan, and the
  handling of new or removed tokens on update are not confirmed.
