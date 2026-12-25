# SvelteKit 3 Example

Target versions reviewed on 2026-12-25: **SvelteKit `3.7+`** (released October 2026), **Svelte `5.61+`**, **Vite `8.0+`**, **`@umstack/svelte`**.
Runnable example: [examples/sveltekit/](../../examples/sveltekit/).

## What changed in SvelteKit 3

- `svelte.config.js` was removed: pass the adapter directly to `sveltekit({ adapter: adapter() })` inside [vite.config.ts](../../examples/sveltekit/vite.config.ts).
- `#lib/*` (Node native subpath imports in `package.json`) replaced `$lib`.
- `$app/stores` was removed in favor of Svelte 5 runes (`$state`, `$derived`, `$props`).

## Setup

1. Load `@umstack/core/css` once in [src/routes/+layout.svelte](../../examples/sveltekit/src/routes/+layout.svelte).
2. Import individual components from `@umstack/svelte/<component>` (e.g. `@umstack/svelte/input`, `@umstack/svelte/select`, `@umstack/svelte/button`).
3. Use Svelte 5 runes (`$state`, `bind:value`, `bind:checked`) with native `<form method="POST">` and [+page.server.ts](../../examples/sveltekit/src/routes/+page.server.ts) actions so forms work with progressive enhancement and server validation.
