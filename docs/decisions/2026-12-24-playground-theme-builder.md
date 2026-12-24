# Playground theme builder

Date: 2026-12-24

## Decision

Add a theme builder to the playground at `#theme-builder`. It edits core's `--um-*` properties, shows
real Web Components in light and dark side by side, and gives CSS to paste into an app.

1. **Tokens come from the source.** `playground/src/theme-tokens.ts` parses the text of core's
   `theme.css` (`?raw` import). Colour controls are every token that has a `-foreground` partner, plus
   the page background and text. Size controls are the `radius-*`, `font-size-*` and `line-height-*`
   tokens within a usable range, so `radius-none` and `radius-full` stay fixed.
2. **Shades follow a changed colour, and this can be turned off.** Outlined, flat and light components
   use shades such as `--um-primary-700`, and the solid danger button uses `--um-danger-600`. Changing
   only `--um-primary` leaves those blue. Each shade is mixed towards white or black by the same amount
   as core's shade is from core's base, so no second table of numbers is needed.
3. **Contrast is shown, never corrected.** Every fill and text pair is checked against 4.5:1, and so is
   the shade that bordered buttons use for their label on the page background. A test compares those
   shades with `button.css`.
4. **The CSS has up to three theme blocks:** values shared by both schemes, light only, dark only. The
   light block uses `:root:not([data-theme="dark"], .dark)`. A plain `:root` outside a layer would also
   override core's dark values when the page itself is dark.
5. **The theme lives in the address and in local storage.** An address wins over storage, and opening a
   shared link does not replace the visitor's saved theme until they edit. Writes wait 250 ms because
   browsers limit address changes. The address is untrusted: only known names with a hex colour, a number
   in range or a plain font name are kept, the rest is dropped and counted on the page. Values reach the
   preview through `style.setProperty`, one property at a time.

## Reasoning and boundaries

- **No spacing control.** Core has no spacing token; component padding is fixed in each stylesheet. The
  builder offers text size and line height instead. A spacing scale would be a change to core CSS and to
  the NextUI v2 measurements it follows, so it needs its own decision.
- **Font.** Core has no font token in `theme.css`. `--um-font-sans` is only read by the optional
  `preflight.css`, and native buttons do not inherit the page font. When a font is chosen, the CSS
  therefore adds a small `@layer base` rule for `html` and native controls. It works with or without
  preflight. The builder does not load fonts.
- **Translucent tokens are not editable** (`--um-divider`), because the native colour input has no alpha.
  Shadows, borders, motion and opacity are also left out.
- **Core default below AA.** `--um-danger-foreground` on `--um-danger` is 4.14:1 in both schemes, so the
  page reports two pairs before anyone edits. Solid danger buttons use `--um-danger-solid` (6.06:1).
  Core colours were not changed here.
- **Controls** are existing components (Input, Slider, Switch, Tabs, Button) and the native colour input.
  The colour picker on `feat/color-picker-1224` can replace that input later.
- **Sharing the token reader.** `readThemeTokens(cssText)` has no imports and returns
  `{ name, light, dark }` in source order. The Figma export on `feat/figma-tokens-1224` can use the same
  function with the file read from disk. If both land, move it to one place, such as `scripts/`.
- `jsdom`, already used by the packages, is a new development dependency of the playground.

## Verification

- Full `pnpm build` passed before the playground changes; no package source changed after it.
- `pnpm --filter playground typecheck` and a production Vite build of the playground passed.
- `pnpm --filter playground test` passed, including the page mounted in jsdom with the built
  `@umstack/web`: editing, resets, invalid input, links, storage and Ukrainian text.
- `node --test scripts/tests/*.test.mjs` passed.
- Not run: a browser or the Playwright suite, which were not authorized. Layout, sticky previews, touch,
  the native colour dialog, screen readers and the pasted CSS in a real app are unverified.
