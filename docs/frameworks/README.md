# Framework integration guides and examples

Runnable examples live under [examples/](../../examples/) and keep their framework dependencies isolated in each example directory — never in published `@umstack/*` packages.

Run `pnpm check:examples` after building the workspace to verify that every example's imports, CSS subpaths, exported symbols, and framework builds stay current.

| Item | Integration | Guide | Example / Package |
| --- | --- | --- | --- |
| 708 | Next.js 16 (App Router + Server Components) | [nextjs.md](nextjs.md) | [examples/nextjs/](../../examples/nextjs/) |
| 709 | Nuxt 4 auto-import module (`@umstack/vue/nuxt`) | [nuxt.md](nuxt.md) | [examples/nuxt/](../../examples/nuxt/) & [packages/vue/src/nuxt.ts](../../packages/vue/src/nuxt.ts) |
| 710 | SvelteKit 3 (Svelte 5 runes, Vite 8) | [sveltekit.md](sveltekit.md) | [examples/sveltekit/](../../examples/sveltekit/) |
| 711 | Angular 22 `ng add` schematic | [angular-ng-add.md](angular-ng-add.md) | [packages/angular/schematics/](../../packages/angular/schematics/) |
| 712 | ASP.NET Core Razor Pages (.NET 10 LTS) with `um-*` | [aspnet-razor.md](aspnet-razor.md) | [examples/aspnet-razor/](../../examples/aspnet-razor/) |
| 713 | Astro 7 (Islands + Web Components) | [astro.md](astro.md) | [examples/astro/](../../examples/astro/) |
| 714 | One-file CDN bundle for plain HTML | [cdn-html.md](cdn-html.md) | [examples/cdn-html/](../../examples/cdn-html/) & `packages/web/dist/umstack.cdn.js` |
| 715 | TanStack Form v1 (Standard Schema) | [tanstack-form.md](tanstack-form.md) | [examples/tanstack-form/](../../examples/tanstack-form/) |
| 716 | Angular 22 Signal Forms (`@angular/forms/signals`) | [angular-signal-forms.md](angular-signal-forms.md) | [examples/angular-signal-forms/](../../examples/angular-signal-forms/) |
| 717 | Plain HTML `<form>` participation for `um-*` | [html-forms.md](html-forms.md) | [packages/web/src/__tests__/html-form-participation.test.ts](../../packages/web/src/__tests__/html-form-participation.test.ts) |
