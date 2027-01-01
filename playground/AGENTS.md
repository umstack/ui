# Agent instructions for the playground

## Scope and source map

This guide covers `playground/`, the Vite documentation and demo site. Read the [root guide](../AGENTS.md) and the relevant framework guide before changing a mounted example.

- [src/main.ts](src/main.ts) owns hash routing and disposes the active preview before navigation.
- [src/views/getting-started.ts](src/views/getting-started.ts) and [src/views/getting-started.css](src/views/getting-started.css) own the consumer setup guide at `#getting-started`, linked from the home page.
- [src/views/home.ts](src/views/home.ts) renders the landing page. [src/views/home-data.ts](src/views/home-data.ts) holds its sizes, code snippets and links, without DOM code: the tests compare the sizes with `docs/comparison.md` and compile the snippets. [src/views/home-demo.ts](src/views/home-demo.ts) is the live `@umstack/web` form.
- [src/views/theme-builder.ts](src/views/theme-builder.ts) renders the theme builder at `#theme-builder`. [src/theme-tokens.ts](src/theme-tokens.ts) reads the `--um-*` list from core's CSS text, [src/theme-model.ts](src/theme-model.ts) owns validation, shades, contrast and CSS output, and [src/theme-persistence.ts](src/theme-persistence.ts) owns the address and storage. Treat a theme from either as untrusted: pass it through `ThemeModel.decode` and apply values with `style.setProperty`, never as CSS text.
- [src/views/agent-tools.ts](src/views/agent-tools.ts) renders the interactive agent workbench at `#agent-tools` (`find_component`, `check_code`, consumer skills, and the 10-screen eval set), and [src/views/props-manifest.ts](src/views/props-manifest.ts) renders the machine-readable props explorer at `#props-manifest` from `docs/props-manifest.json`.
- [src/registry.ts](src/registry.ts) owns component slugs, categories, status, prop tables, and displayed source examples.
- [src/accessibility-keyboard.ts](src/accessibility-keyboard.ts) holds the keyboard tables. Mark a key `own` only when the component handles it, and add its proof to [tests/support/keyboard-proofs.mjs](tests/support/keyboard-proofs.mjs). [src/accessibility-status.ts](src/accessibility-status.ts) reads `accessibility-evidence.json`, which `pnpm a11y:evidence` writes; never edit that file by hand. A page that fails its check of headings, regions and names is listed in [tests/support/known-page-problems.mjs](tests/support/known-page-problems.mjs). Fix the page rather than add to that list.
- [src/previews.ts](src/previews.ts) maps slugs to live preview renderers and manages preview cleanup.
- `src/*-previews.ts` hold the preview renderers by category (action, form, autocomplete, date, data display, collection, layout, feedback, navigation, overlay, chat message); [src/showcase.ts](src/showcase.ts) holds their shared markup helpers.
- [src/views/component-page.ts](src/views/component-page.ts), the other views, and [src/ui.ts](src/ui.ts) render the site using DOM helpers.
- `src/remix-*.tsx`, `src/solid-examples.tsx`, `src/framework-*.ts`, and `src/Svelte*Example.svelte` mount actual adapter demos. [src/framework-catalog.ts](src/framework-catalog.ts) loads the `*-catalog-examples` module of the chosen framework for layout, date, collection, pagination, and hook demos; [src/catalog-example-data.ts](src/catalog-example-data.ts) lists the kinds and holds their shared sample content. [src/framework-state-hooks.ts](src/framework-state-hooks.ts) does the same for the state hooks in all six adapters, with shared texts in [src/state-hooks-example-data.ts](src/state-hooks-example-data.ts). [src/umsystem-examples.ts](src/umsystem-examples.ts) and [src/workflow-example.ts](src/workflow-example.ts) cover composed workflows.
- [src/docs-pages.ts](src/docs-pages.ts) lists the pages next to the catalog, with their titles. Open such a page through [src/views/lazy-view.ts](src/views/lazy-view.ts), so that its code and texts stay out of the first load.
- [public-docs.ts](public-docs.ts) decides which repository text visitors can read; Vite applies it at build time. Never import `docs/`, `.changeset/` or `CHANGELOG.md` into the site another way. A build error about private text means that the source needs a different wording.
- Content without page code: [src/which-component-model.ts](src/which-component-model.ts) (chooser), [src/good-bad-examples.ts](src/good-bad-examples.ts), [src/migration-model.ts](src/migration-model.ts), [src/compare-code.ts](src/compare-code.ts) (the same form in seven frameworks) and [src/app-pictures.ts](src/app-pictures.ts). Keep it free of DOM code and views: the tests read it, and other formats can be built from it.
- [src/i18n.ts](src/i18n.ts) owns the language of the site: link, saved choice, browser, loading, and errors; the script in `index.html` repeats the order before the first paint. [src/ui-locales/](src/ui-locales) holds the interface texts, one file per language, and [src/locales/](src/locales) the component packs that the library does not ship. Add an interface text to all seven files. Texts kept as `{ en, uk }` use `getContentLocale()`, because `getLocale()` returns seven languages. Tests call `await setLocale('en')` before they render.
- [src/live-sandbox-model.ts](src/live-sandbox-model.ts), [src/loop-guard.ts](src/loop-guard.ts) and [sandbox-runtime.ts](sandbox-runtime.ts) build the isolated frame of the example editor. Treat everything from that frame as untrusted, and never add `allow-same-origin`.
- [src/screens/](src/screens) holds the ready screens (`#screen-*`): one folder per screen, with its rules and texts in `<name>.ts` and one file per framework. The page shows these files as the example ([src/ready-screens-source.ts](src/ready-screens-source.ts)), so keep them complete, free of playground imports, and the same in all seven frameworks. [src/ready-screens-mount.ts](src/ready-screens-mount.ts) mounts them and [tests/support/screen-suite.mjs](tests/support/screen-suite.mjs) tests them. See the [decision](../docs/decisions/2026-12-25-ready-screens.md).
- [visual/](visual) is a separate page for the screenshot suite: one scene per component, built from the packages without source aliases. See [visual tests](../docs/visual-tests.md).
- [vite.config.ts](vite.config.ts) configures Vue, Svelte, the `solid-*.tsx` compiler include, shared CSS source aliases, and port 3000.

## Component examples

- Keep registry slugs and preview keys aligned. Update props, defaults, status, and code examples against the actual exported adapter API, not assumptions about another framework.
- Add a registry entry and a working preview for new demonstrated components. Keep relevant [component docs](../docs/components) and [parity notes](../docs/heroui-parity.md) synchronized. A rendered code snippet is not an executed framework demo.
- A new component also needs a good and a bad example (`node scripts/check-good-bad-examples.mjs` names what is missing) and a place in the component chooser. Both are tested.
- Use the real package/runtime in framework demos. Remix examples must use `@remix-run/component` handles and its lifecycle, with no React APIs. Solid examples must retain the filename pattern selected by Vite.
- Return a cleanup callback from previews that mount framework roots, observers, timers, or listeners. Guard asynchronous imports against navigation away before they resolve; follow the disposed flag pattern in `navigation-previews.ts`.
- Preserve native form submit/reset/validation, keyboard behavior, focus return, and controlled-owner acceptance/rejection in interactive examples. Keep labels and selectors specific enough to distinguish Web and framework versions on the same page.
- Shared visual changes belong in core CSS. Scope playground styles and preserve cascade layers so site resets do not override component styles. Keep the `css.lightningcss` (`targets: {}`, `exclude: Features.DirSelector`) and `cssTarget: 'esnext'` settings that preserve native direction selectors for RTL demos.
- Prefer checked-in assets such as [public/avatar-demo.svg](public/avatar-demo.svg) for deterministic image demos.

## Usage instructions

- Keep the getting-started guide and [root README](../README.md) aligned when installation, public imports, CSS setup, CLI commands, or MCP/skill distribution changes.
- Check examples against the target package's manifest and source. Distinguish local checkout/packed-package setup from registry commands that require publication; install the chosen adapter's peer dependencies explicitly.
- Preserve English and Ukrainian guide text. Translate explanations and labels, but keep commands, API identifiers, and executable snippets literal.
- The guide describes component consumption; contributor instructions remain here. Keep the CLI's starter-template scope distinct from the adapter catalog, and keep MCP guidance aligned with its [package README](../packages/mcp/README.md).

## Verification

From the repository root, build the packages before checking demos that import their generated exports:

```sh
pnpm build
pnpm --filter playground typecheck
```

`pnpm --filter playground build` runs the playground's own typecheck and Vite build. It does not rebuild its workspace dependencies. The typecheck includes `tsc`, `vue-tsc` and the native Svelte checker; preserve all three.

For explicitly requested interactive work, `pnpm dev` starts the site and `pnpm test:e2e` runs the root [Playwright suite](../e2e). Do not launch local E2E or browser automation without a request. `pnpm --filter playground test` runs the Node tests for the shell, preferences and theme builder; `theme-builder.test.mjs` mounts the page in jsdom with the built `@umstack/web`, so build `@umstack/core` and `@umstack/web` first. Report static checks separately from browser verification; a build does not prove pointer reachability, layout, native dialog/popover behavior, or form interaction.

Keep video and playback artifacts for UI changes out of Git (the repository ignores `ui-demos/`). Documentation-only changes do not need a video.
