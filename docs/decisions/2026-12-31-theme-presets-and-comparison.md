# Ready themes and the comparison with other libraries

Date: 2026-12-31

## Decision

1. **Core has seven ready themes:** ocean, forest, sunset, grape, rose, graphite and high contrast. A person loads
   `@umstack/core/css/themes/<id>` after `@umstack/core/css`. The default look does not change.
2. **Every theme comes from the brand theme generator**, so all text and the focus ring keep 4.5:1, and 7:1 in the high
   contrast theme. `packages/core/src/theme-presets.ts` holds only a color, a harmony and corner sizes.
   `pnpm css:themes` writes the stylesheets, and a core test fails when they differ from the source.
3. **The files live in `src/css/themes/`** and have one export each, so the size and export checks see every file. They are not
   part of `index.css`, so nobody downloads a theme without asking.
4. **A preset is also a customer theme.** `createPresetTheme()` returns what `applyRuntimeTheme()` accepts.
5. **The theme builder starts from a ready theme.** Choosing one replaces the draft, and the button that undoes a reset
   brings the earlier draft back; it is now called "Bring back my theme".
6. **[The comparison](../comparison.md) uses primary sources only** and starts with the reasons to choose another library.
   Sizes were measured here with one command for all libraries. Blog benchmarks were left out.

## Reasoning and boundaries

- The previews of the theme builder make their own shades from the color pairs, so they can differ slightly from the file.
  The page says so.
- The comparison is a snapshot. It has a date, and nothing updates it.
- Its list of missing components is a finding, not a plan.
- The themes were checked by calculation. Nobody has looked at them in a browser yet.
