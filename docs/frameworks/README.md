# Framework guides

Each guide has an example in [examples/](../../examples/) or a script that proves it.

| Guide | Example or source |
| --- | --- |
| [Next.js 16](nextjs.md) | [examples/nextjs/](../../examples/nextjs/) |
| [Nuxt 4 module](nuxt.md) | [examples/nuxt/](../../examples/nuxt/), [packages/vue/src/nuxt.ts](../../packages/vue/src/nuxt.ts) |
| [SvelteKit 3](sveltekit.md) | [examples/sveltekit/](../../examples/sveltekit/) |
| [Angular `ng add`](angular-ng-add.md) | [packages/angular/schematics/](../../packages/angular/schematics/) |
| [Angular Signal Forms](angular-signal-forms.md) | [examples/angular-signal-forms/](../../examples/angular-signal-forms/) |
| [ASP.NET Core Razor Pages](aspnet-razor.md) | [examples/aspnet-razor/](../../examples/aspnet-razor/) |
| [Astro 7](astro.md) | [examples/astro/](../../examples/astro/) |
| [TanStack Form](tanstack-form.md) | [examples/tanstack-form/](../../examples/tanstack-form/) |
| [One file for plain HTML pages](cdn-html.md) | [examples/cdn-html/](../../examples/cdn-html/) |
| [`um-*` fields in a plain HTML form](html-forms.md) | [html-form-participation.test.ts](../../packages/web/src/__tests__/html-form-participation.test.ts) |

## Checking the examples

Run `pnpm build` first. Both commands use the built packages.

| Command | What it proves | Needs |
| --- | --- | --- |
| `pnpm build:examples [names]` | Installs the packed local packages with the real framework, runs its production build, starts the server and checks the pages and forms | Network, a few minutes, the .NET SDK for the Razor example |
| `pnpm check:examples` | Only that every `@umstack` import and `um-*` tag in the examples exists, and that the plain HTML page works in jsdom | About a second. Also runs with the script tests |

Neither command opens a browser. Run `pnpm build:examples` after a change to an example, a package manifest or a framework version. A failed build prints the end of its log, and `--keep` keeps the folder.

The examples keep their frameworks in their own `package.json`. Published packages must not depend on them.
