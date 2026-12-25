# Developer tools group (items 718–726 and 732)

Date: 2026-12-25

## Decision

Extend the existing `@umstack/cli` and `@umstack/oxlint-plugin` packages, add source-driven workspace generators for VS Code snippets and Figma Code Connect, and publish localized playground guide pages with real captured command output under `#developer-tools`:

- **Shared live source discovery (`scripts/component-catalog-source.mjs`):** Reads exported components, hooks, registered `um-*` custom element tags, Angular selectors, adapter peer ranges, and `--um-*` CSS tokens directly from workspace source without importing UI runtimes. Both `@umstack/cli` and `@umstack/oxlint-plugin` inject this metadata at build time via Vite `define`, so new components added by parallel groups are automatically covered on rebuild without stale checked-in lists.
- **CLI extensions (`packages/cli/`):**
  - `doctor` (718): validates `package.json`, lockstep `@umstack/*` versions (declared and installed), required framework peers and pair alignment (`react`/`react-dom`, Remix-vs-React), duplicate installations in nested `node_modules`/`.pnpm`/lockfiles, and missing `@umstack/core/css` imports; supports `--json`.
  - `init` (719): detects adapter and entry file, creates a light/dark `--um-*` theme stylesheet, and inserts CSS imports; previews by default (`--dry-run` / `--write`) and is idempotent on rerun.
  - `codemod heroui` (724) and `codemod react-aria` (725): AST migrations powered by `@babel/parser` with dry-run preview, Git clean-tree protection (`--allow-dirty`), idempotency verification (`isSettled`), and explicit line-numbered manual notes for non-1:1 constructs (`HeroUIProvider`, `ModalContent`, `classNames`, `useDisclosure`, `DialogTrigger`, `Switch` `onChange`, render-prop children/className, `PressEvent` handlers). Also selectable via `migrate --only from-heroui` and `--only from-react-aria`.
  - `report` (726): scans one or more app directories for `@umstack/*` package versions, JSX component/prop usage (including renamed, namespace, and Remix `setup` props), and `um-*` custom elements; supports text, `--json`, and `--markdown`, and reports cross-app version drift.
  - `snippets` (723): installs `.vscode/umstack.code-snippets` into consumer projects with dry-run preview and idempotent `--write`.
- **Oxlint plugin rules (`packages/oxlint-plugin/`):**
  - `no-raw-colors` (720): reports direct CSS color literals in inline `style` objects/strings and color presentation attributes while allowing `var(--um-...)` (including CSS fallbacks), semantic `color="primary"` props, `--um-*` definitions, and data props like `ColorPicker` `defaultValue`.
  - `no-nested-interactive` (721): prevents nesting buttons, links, or native controls inside any button or link, deriving umstack interactive controls from source exports (`*Button`, `*Link`, `FloatingAction`, `NavbarMenuToggle`, excluding `*Group`).
  - `no-deprecated-props` (722): reports legacy React dialog aliases (`noDismiss`, `noKeyboardDismiss`) and HeroUI-style `is*` / `onPress` props with automatic quick fixes when safe (and editor suggestions otherwise), preserving current adapter props (`Tooltip` `isDisabled`, `ToggleButton` `isSelected`, `NavbarMenuToggle` `isOpen`, and Solid `noDismiss`/`noKeyboardDismiss`). Updated `scripts/component-examples/overlays.mjs` so React's `AlertDialog` example uses the documented canonical `dismissable={false} keyboardDismissDisabled` props.
- **VS Code snippets (`scripts/vscode-snippets.mjs`, `.vscode/umstack.code-snippets`):** Generated from source exports and verified by `pnpm snippets:vscode --check`.
- **Figma Code Connect (`scripts/figma-code-connect.mjs`, `docs/figma/`):** Generates `docs/figma/figma.config.json` and `docs/figma/code-connect.manifest.json` from live source, validates Figma component node URLs in `docs/figma/component-urls.json`, emits Babel-verified `.figma.tsx` files on `--emit` / `--emit-all`, and documents the exact owner steps required once a Figma Organization/Enterprise account and published component URLs are available.
- **Playground (`#developer-tools`):** Added bilingual (English/Ukrainian) guide pages with real captured command outputs, deep-link section pills, copy-to-clipboard actions, RTL-safe logical CSS, dark theme tokens, and integration into `#home`, `#getting-started`, and the `Cmd+K` search palette.

## Reasoning and boundaries

- **No new packages or runtime dependencies:** Extending `@umstack/cli` and `@umstack/oxlint-plugin` keeps installation simple and avoids dependency bloat. All workspace generators use Node built-ins only.
- **Dry-run and idempotency by default:** Every mutating command (`init`, `codemod`, `snippets`) previews without changing files unless `--write` is passed and produces zero changes on a second run.
- **Figma Code Connect boundary (item 732):** Publishing to Figma Dev Mode requires the owner's Figma Organization/Enterprise account, published component node URLs, and a `FIGMA_ACCESS_TOKEN`. Everything locally testable — config generation, 100% component manifest coverage, strict URL validation, and TypeScript/JSX parse verification of all 137 generated `.figma.tsx` files — is implemented and tested.
- **Browser verification boundary:** Playwright and visual screenshot runs were not executed, per owner instructions.

## Verification

- `pnpm --filter @umstack/cli typecheck` and `pnpm --filter @umstack/cli test` (56 tests across `commands`, `migrate`, `doctor`, `init`, `codemod`, `report`, and `snippets`, all in temporary directories).
- `pnpm --filter @umstack/oxlint-plugin typecheck` and `pnpm --filter @umstack/oxlint-plugin test` (215 tests including full-repository lint across playground, generated component guides, and CLI templates).
- `node --test scripts/tests/*.test.mjs` including `vscode-snippets.test.mjs` and `figma-code-connect.test.mjs`.
- `pnpm build`, `pnpm typecheck`, `pnpm --filter playground test`, `pnpm lint`, `pnpm check:unused`, `pnpm docs:components --check`, `pnpm check:direction`, `pnpm snippets:vscode --check`, `pnpm figma:connect --check`.
- On-purpose break verification performed on key behaviors of `doctor`, `init`, `codemod`, `no-raw-colors`, `no-nested-interactive`, `no-deprecated-props`, `vscode-snippets`, and `figma-code-connect`.
