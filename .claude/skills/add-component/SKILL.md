---
name: add-component
description: Add a new public UI component (or subpath export) across @umstack/core and all seven framework adapters (web, remix, react, vue, svelte, solid, angular), including styles, shared contracts, playground demos, generated guides, and MCP catalog checks. Use when adding a new component or promoting a component across adapters.
---

# Add a public component across umstack

Follow [AGENTS.md](../../../AGENTS.md) and each target package's `AGENTS.md`. Prefer native HTML controls ([docs/components/native-html.md](../../../docs/components/native-html.md)) and NextUI v2 / UMSystem visual tokens ([docs/nextui-v2-styles.md](../../../docs/nextui-v2-styles.md)).

## Steps

1. **Design the shared core contract (`packages/core/`)**
   - Add shared prop/appearance types in `packages/core/src/types.ts` and framework-independent state/controllers under `packages/core/src/`.
   - When core builds the whole content, extend `ViewController` and describe the content with `h()` from `packages/core/src/view.ts`. Do not write another module for this, and never use HTML from a string. Adapters connect it with their `use-view` helper (`connect-view` in Angular). Add the component to `packages/core/test-support/view-contract.ts` and [server-content.md](../../../docs/components/server-content.md).
   - Add styles in `packages/core/src/css/<slug>.css` inside `@layer components` using `--um-*` tokens (follow [packages/core/src/css/AGENTS.md](../../../packages/core/src/css/AGENTS.md)): register it in `src/css/index.css` and `packages/core/package.json` `./css/<slug>`, then run `pnpm css:scales` to regenerate `density.css` and `text-size.css`.
   - Add unit tests in `packages/core/src/__tests__/` and, for interactive components, a shared adapter contract in `packages/core/test-support/` (follow [packages/core/test-support/AGENTS.md](../../../packages/core/test-support/AGENTS.md)).
   - Build core so adapters resolve the new exports:
     ```sh
     pnpm --filter @umstack/core build
     ```

2. **Implement each adapter following its local `AGENTS.md`**
   - Implement in `packages/{web,remix,react,vue,svelte,solid,angular}` using each framework's native idioms (never import React in `packages/remix`; framework adapters render native HTML and never wrap `um-*` elements).
   - For every adapter, update all public entry surfaces together:
     - Component source and `src/index.ts` barrel (`export { ... } from './...'` parseable by `scripts/component-exports.ts`).
     - Subpath entry in `package.json` `exports` (preserve `svelte` export conditions in `@umstack/svelte`, and `dist/<name>.component.d.ts` in `@umstack/angular`).
     - Build entry in `vite.config.ts` (except Angular, which reads `package.json` exports, and Svelte, which uses `svelte-package`), plus `packages/web/src/register.ts` for Web custom elements.
   - Mount the shared `packages/core/test-support/` contract in each adapter's test suite.

3. **Connect the component to localization**
   - Add every built-in UI text (visible copy, `aria-label`, live-region announcements, validation errors, `aria-roledescription`) as a typed key in `packages/core/src/i18n/keys.ts` (`LocalizedMessages`, using `PluralMessage` for count-based strings).
   - Add matching translations in `packages/core/src/locales/{en,uk,pl,de}.ts` (Ukrainian and Polish must include `one`, `few`, `many`, and `other` plural forms) and in `playground/src/locales/{fr,es,ar}.ts`.
   - Accept optional `i18n?: I18nContextValue` (and `locale?: string` when formatting dates, numbers, sorting, or searching) on core state/controller options, resolving strings through `i18n.t(key, fallback, params)` so component text props keep top priority (`prop > app messages > loaded locale > English`).
   - In every adapter, read the active context (`getElementI18n` + `observeElementI18n` in Web, `useI18n` in React/Vue/Svelte/Solid/Remix, `injectI18n` in Angular) and pass `i18n` and `locale: props.locale ?? i18n.locale` into core helpers/state and inline fallbacks.
   - For overlays, dialogs, popovers, tooltips, menus, and portals, propagate `dir={i18n.hasProvider ? i18n.direction : undefined}` so top-layer/portaled elements follow RTL direction and mirror inline arrow keys.
   - Verify with `pnpm check:localization` and `pnpm check:direction`.

4. **Update playground, examples, and documentation**
   - Add metadata and API table in `playground/src/registry.ts` and a live preview with cleanup in `playground/src/previews.ts` (or category `*-previews.ts`).
   - Add the Ukrainian description to `playground/src/catalog-uk.ts`, and the situations people describe in their own words (English and Ukrainian) to `packages/mcp/src/component-needs.json`, so that `find_component` finds it. Then run `pnpm props:manifest`.
   - Add canonical examples in `scripts/component-examples/` (`display.mjs`, `forms.mjs`, `navigation.mjs`, or `overlays.mjs`) and regenerate guides:
     ```sh
     pnpm docs:components
     ```
   - Add a screenshot scene in `playground/visual/scenes/<slug>.tsx` ([docs/visual-tests.md](../../../docs/visual-tests.md)).
   - Update `docs/heroui-parity.md` and record the architectural decision in `docs/decisions/YYYY-MM-DD-<slug>.md`.

## Finishing checks

```sh
pnpm size:update   # builds, then records the new entries in scripts/bench/bundle-sizes.json
pnpm typecheck
pnpm test
pnpm docs:components --check
node --test scripts/tests/*.test.mjs
```

Confirm `packages/mcp` discovers the new component in all seven frameworks (`pnpm --filter @umstack/mcp test`). Do not run `pnpm test:e2e` unless explicitly requested.
