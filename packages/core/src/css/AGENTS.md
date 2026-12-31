# Agent instructions for `packages/core/src/css/`

Read [core package instructions](../../AGENTS.md) and [NextUI v2 style comparison](../../../../docs/nextui-v2-styles.md) first. These plain CSS files define the shared theme tokens and visual contract for all seven UI adapters.

## File layout

- `theme.css`: `--um-*` tokens in `@layer base` for `:where(:root, [data-theme="light"], .light)` and `:where([data-theme="dark"], .dark)`, the reading-direction tokens set by the nearest `dir`, and `.um-mirror-rtl`.
- `a11y.css`: shared `:focus-visible` outlines and `@media (forced-colors: active)` native fallbacks in `@layer components`.
- `animations.css`: shared keyframes, timing, and easing tokens.
- `preflight.css`: opt-in reset exported at `@umstack/core/css/preflight`; intentionally **excluded** from `index.css`.
- `index.css`: aggregate entry (`@umstack/core/css`) importing `a11y.css`, `theme.css`, `animations.css`, and every component stylesheet.
- `themes/*.css`: ready themes, **generated** from `src/theme-presets.ts` by `pnpm css:themes`. They are not part of `index.css`.
- `density.css` and `text-size.css`: **generated** from the component stylesheets by `pnpm css:scales`. Do not edit them by hand.
- `<component>.css`: component rules inside `@layer components` driven by class names and `data-*` attributes.

## Traps enforced by tests

- **Every custom property must resolve:** `src/__tests__/umsystem-style-parity.test.ts` and `style-contract.test.ts` fail if any component CSS uses a fallback-free `var(--...)` not defined in `theme.css`, `animations.css`, or the three adapter-inline properties (`--tooltip-offset`, `--toast-duration`, `--autocomplete-item-height`).
- **Light/dark key parity and full HSL colors:** Both theme blocks in `theme.css` must define identical `--um-*` key sets with full `hsl(...)` values (for plain-CSS `color-mix()`). Preserve `--um-danger-solid` (`danger-600` in light, `danger-300` in dark).
- **Figma files follow the tokens:** After changing any `--um-*` value in `theme.css` or `animations.css`, run `pnpm tokens:figma` and `pnpm tokens:native` and commit `docs/figma/` and `docs/native/`; the script tests fail otherwise.
- **Density and text size follow the components:** After changing a padding, gap, height or font size in a component stylesheet, run `pnpm css:scales` and commit both generated files; `scripts/tests/css-scales.test.mjs` fails otherwise.
- **Named motion speeds:** Use `var(--um-motion-*)` instead of a plain 100, 150, 200, 300 or 500 ms; `src/__tests__/motion.test.ts` fails otherwise.
- **Keep NextUI v2 / UMSystem recipes:** Do not migrate to HeroUI v3 styles unless requested; `style-contract.test.ts` and `umsystem-style-parity.test.ts` pin captured values.
- **Cascade order matters:** Keep component rules in `@layer components`. In `select.css`, keep the `@media (pointer: coarse)` touch-sizing rule *after* `font: inherit` so the shorthand does not reset `font-size`.
- **Follow the reading direction:** Use logical properties (`inset-inline-start`, `margin-inline-end`, `text-align: start`). For values without a logical form, use the direction tokens from `theme.css`: multiply horizontal translates and gradient angles by `--um-inline-sign`, and use `--um-side-start`/`--um-side-end` and `--um-span-start`/`--um-span-end` in gradients, `transform-origin`, and `position-area`. Center with `left: 50%; translate: -50%`. Mirror directional icons with `.um-mirror-rtl`. `pnpm check:direction` fails on other physical rules unless an `rtl: <reason>` comment sits on or just above them.
- **New stylesheet = 3 places:** Add `src/css/<name>.css`, `@import './<name>.css'` in `src/css/index.css`, and `"./css/<name>"` in `packages/core/package.json`. Do not import CSS in `src/index.ts`: the built entry never carried it, and source-aliased apps would load every stylesheet. Each adapter component imports its own `@umstack/core/css/<name>`.

## Verification

```sh
pnpm --filter @umstack/core test src/__tests__/umsystem-style-parity.test.ts src/__tests__/style-contract.test.ts src/__tests__/a11y-css.test.ts
pnpm --filter @umstack/core build
```
