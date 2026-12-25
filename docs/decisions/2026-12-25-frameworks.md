# Framework integrations, examples, and plain HTML form contract (items 708-717)

Date: 2026-12-25

## Decision

Implement the `frameworks` group (items 708-717) with three guiding boundaries:

1. **Zero example dependencies in published packages.** Every example under `examples/*` keeps its framework dependencies (`next`, `nuxt`, `@sveltejs/kit`, `astro`, `@tanstack/*-form`, `zod`, `@angular/forms`) strictly inside that example's own `package.json`. Published packages add zero new external runtime dependencies:
   - `@umstack/vue/nuxt` (item 709) implements Nuxt 4's module contract directly using `components:extend` and `imports:extend` hooks and a build-time Vite virtual manifest (`packages/vue/scripts/vue-manifest.mjs`) that scans `packages/vue/package.json` and `packages/vue/src/*.ts` automatically so newly added Vue components are picked up without manual registration.
   - `@umstack/angular` `ng add` (item 711) ships a dependency-free schematic (`dist/schematics/collection.json`, `dist/schematics/ng-add/schema.json`, `dist/schematics/ng-add/index.cjs`) referenced from `packages/angular/package.json`'s `"schematics"` field.
   - `@umstack/web` one-file CDN bundle (item 714) builds `dist/umstack.cdn.js` via `packages/web/vite.cdn.config.ts` (IIFE, inlining `@umstack/core` JS + CSS and all `register.ts` custom elements, idempotent on double-load, CSP `nonce`-aware, exposed in `package.json` `unpkg`/`jsdelivr`). Publishing to npm/CDN stays gated on owner approval.
2. **2026 official framework APIs.** Every example and guide under `docs/frameworks/` targets the current December 2026 releases:
   - Next.js `16.5+` App Router (`next.config.ts`, Server Components + `'use client'` boundaries).
   - Nuxt `4.7+` (`app/` layout, `compatibilityDate`, `@umstack/vue/nuxt`).
   - SvelteKit `3.7+` (October 2026: no `svelte.config.js`, adapter configured inside `vite.config.ts`, `#lib/*` Node subpath imports, Svelte 5 runes).
   - Angular `22.3+` (`ng add` schematic + stable `@angular/forms/signals` with `form()`, `submit()`, `FormValueControl`, `FormCheckboxControl`, and no static `name` alongside `[formField]` per `NG8022`).
   - ASP.NET Core Razor Pages on `.NET 10` LTS (compatible with `.NET 11` STS) using light-DOM `um-*` elements inside native `<form method="post">` + `@Html.AntiForgeryToken()`.
   - Astro `7.5+` (Vite 8 + Rolldown, static zero-JS shell + `@umstack/web` `<script>` + `@astrojs/react` `client:visible` islands).
   - TanStack Form v1 (`1.33+`) using Standard Schema (`zod` v4 directly, without the deprecated `@tanstack/zod-form-adapter`) and `revalidateLogic`.
3. **Every example is built by an automated check (`pnpm check:examples`).** `scripts/check-examples.mjs` discovers every directory in `examples/`, verifies no example-only dependency enters published packages, validates every `@umstack/*` subpath import and `<um-*>` tag against the built packages, and compiles/executes each example with the workspace's real compilers (Vite 8, React 19, Vue 3.5 SFC, Svelte 5 client+server, Angular 22 `ngc --strictTemplates`, `dotnet build` when installed, and JSDOM execution for `cdn-html` and `aspnet-razor`).
4. **Dynamic discovery for plain HTML form participation (item 717).** `packages/web/src/__tests__/html-form-participation.test.ts` discovers every registered `um-*` element whose `observedAttributes` includes `name` from `packages/web/src/register.ts`, verifying initial/updated `FormData`, `form.reset()`, `required` submission blocking, `error-message` / invalid markers, `disabled` omission, and `readonly` submission. Non-field `name` attributes and `um-input-otp` (which does not yet expose a `name` attribute) are recorded explicitly in `packages/web/src/__tests__/html-form-exceptions.ts`.

## Playground integration

Added a `Frameworks` (`Фреймворки`) category in `playground/src/registry.ts` with all 10 entries, bilingual English/Ukrainian descriptions and prop tables in `playground/src/catalog-uk.ts`, live interactive demos in `playground/src/frameworks-previews.ts` (mounting real `@umstack/react`, `@umstack/vue`, `@umstack/svelte`, `@umstack/angular`, and `@umstack/web` components), search coverage, Playwright spec (`e2e/frameworks.spec.ts`), and visual scene (`playground/visual/scenes/frameworks.tsx`).

## Verification limits

- Playwright browser tests (`e2e/frameworks.spec.ts`) and visual regression scenes (`playground/visual/scenes/frameworks.tsx`) were written and typechecked but **not executed**, per owner instructions.
- Publishing `@umstack/web` (for public jsDelivr/unpkg URLs) was not performed; only the local single-file build (`packages/web/dist/umstack.cdn.js`) was built and tested in JSDOM.
- `scripts/check-examples.mjs` verifies `examples/nextjs`, `examples/nuxt`, `examples/sveltekit`, `examples/astro`, `examples/tanstack-form`, and `examples/angular-signal-forms` using the workspace's compilers without installing third-party framework meta-packages into the monorepo lockfile. `examples/aspnet-razor` was built with the host's `.NET 11.0.101` SDK and verified in JSDOM.
