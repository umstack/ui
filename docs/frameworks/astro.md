# Astro 7 Example (Islands and Web Components)

Target versions reviewed on 2026-12-25: **Astro `7.5+`** (Vite 8 + Rolldown), **`@astrojs/react` `7.1+`**, **`@umstack/web`**, **`@umstack/react`**.
Runnable example: [examples/astro/](../../examples/astro/).

## Two integration paths in one Astro site

1. **Zero-framework static HTML + Web Components:** Import `@umstack/core/css` once in [BaseLayout.astro](../../examples/astro/src/layouts/BaseLayout.astro). Use `@umstack/core` classes for static cards/layout with zero client JS, and import only the needed `@umstack/web/<element>` subpaths inside an Astro `<script>` block for lightweight `<um-*>` elements.
2. **Framework islands (`client:visible` / `client:load`):** Add `@astrojs/react` (or Vue/Svelte/Solid) in [astro.config.mjs](../../examples/astro/astro.config.mjs) and hydrate interactive widgets like [ContactIsland.tsx](../../examples/astro/src/components/ContactIsland.tsx) only when visible.

## Astro 7 notes

- Astro 7 runs on Vite 8 and uses a strict Rust HTML compiler: keep tags properly closed (for example `<um-alert ...></um-alert>`).
- Keep `@umstack/core/css` imported in the shared layout so both static sections and hydrated islands share tokens and cascade layers.
