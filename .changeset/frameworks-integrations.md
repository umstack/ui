---
"@umstack/web": minor
"@umstack/vue": minor
"@umstack/angular": minor
---

Add framework integrations and tooling:

- `@umstack/web`: build a single self-contained CDN script (`dist/umstack.cdn.js`, exposed via `unpkg` and `jsdelivr` manifest fields) that registers all `um-*` custom elements and injects `@umstack/core` styles with CSP `nonce` support, plus a dynamic plain HTML `<form>` participation test suite covering all named `um-*` fields.
- `@umstack/vue`: add the `@umstack/vue/nuxt` Nuxt 4 auto-import module registering all `@umstack/vue` components, composables, and `@umstack/core/css` with zero added runtime dependencies.
- `@umstack/angular`: add the `ng add @umstack/angular` schematic (`dist/schematics/collection.json`) configuring `@umstack/core`, `angular.json` styles, and optional `data-theme` in `index.html`.
