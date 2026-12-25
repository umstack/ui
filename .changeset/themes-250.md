---
"@umstack/core": minor
"@umstack/icons": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
---

Add theming tools. The default look does not change.

- `data-density="compact"` or `"comfortable"` on any element changes the spacing and control sizes of the components inside it.
- `data-text-size` (`sm` to `xl`) scales text. `createTextSizePreference()` remembers the user's choice, and `renderTextSizeInitScript()` applies it before the first paint.
- `generateThemeFromBrand()` makes a light and a dark theme from one brand color and checks their contrast.
- `validateRuntimeTheme()`, `applyRuntimeTheme()` and `renderRuntimeThemeStyle()` check and apply a different theme for each customer while the app runs.
- `data-chart-palette="colorblind"` switches charts to colors that stay apart with color blindness.
- `--um-motion-*` names the speeds and curves of all animations.
- `EmptyState` can show eight pictures in the theme colors.
- `renderEmailHtml()` and `createEmailStyles()` make emails from the same design values.
- `previewFigmaTokenImport()` checks values that come back from Figma.
- The new package `@umstack/icons` has 34 icons with entries for all seven frameworks.
