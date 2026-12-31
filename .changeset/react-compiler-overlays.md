---
"@umstack/react": patch
---

Keep `CommandPalette`, `ProductTour` and `FeatureHint` up to date in applications that compile them with React Compiler. Every component that keeps its state outside React now opts out with `'use no memo'`.
