# Agent instructions for `@umstack/icons`

Read the [repository instructions](../../AGENTS.md) first. This package provides the curated, tree-shakeable icon set used by umstack components and the playground across all seven frameworks.

## Source map

- `src/types.ts`: `IconDefinition`, `IconNode`, `IconLicense`, and `IconRenderOptions`.
- `src/icons.ts`: Pure `/* #__PURE__ */` icon constants for only the icons needed by the library and playground. Every icon carries explicit `license` metadata and `rtlMirror` for directional glyphs.
- `src/render.ts`: `iconSvgAttributes`, `iconReactAttributes`, `renderIconSvg`, and `createIconElement` (DOM namespace API, never `innerHTML`).
- `src/web.ts`: `<um-icon>` Custom Element with opt-in `registerIcons()` so bundlers drop unused icons.
- `src/react.ts`, `src/vue.ts`, `src/remix.ts`, `src/solid.ts`, `src/svelte.ts`, `src/angular.ts`: Framework entry points (`@umstack/icons/<framework>`). Remix uses `@remix-run/component` and never imports React.
- `LICENSES.md`: source and SPDX license of every shipped icon, with the Feather and Lucide notices.

## Change contracts

- Keep `"sideEffects": false` and `/* #__PURE__ */` annotations so importing a single icon bundles only that icon.
- Add only icons genuinely needed by umstack components or the playground; keep the catalog lean.
- Update `LICENSES.md` and `IconDefinition.license` whenever adding or adapting an icon. Compare the shape with Feather and Lucide first: a short path is often the same as theirs, and then it is theirs.
- Every entry must load without a DOM. `src/__tests__/server.test.ts` checks that.
- Decorative icons omit `label` and render `aria-hidden="true"`; meaningful icons accept `label` and render `role="img"` + `aria-label`.

## Validation

```sh
pnpm --filter @umstack/icons build
pnpm --filter @umstack/icons typecheck
pnpm --filter @umstack/icons test
```
