# Connect Figma components with umstack code

This folder prepares [Figma Code Connect](https://help.figma.com/hc/en-us/articles/23920389749655-Code-Connect) so designers inspecting a Figma component in Dev Mode see the exact `@umstack/react` import, props, and JSX snippet.

## What is already prepared and tested

- [figma.config.json](figma.config.json): Code Connect configuration for the React parser and `@umstack/react` import path mapping.
- [code-connect.manifest.json](code-connect.manifest.json): generated from `packages/react/src/index.ts` and `packages/web/src/register.ts`, covering every exported umstack component (so new components are included automatically on regeneration) with variant/color/size/state prop bindings for core components.
- [component-urls.json](component-urls.json): the single file where you paste your Figma file key and component node URLs.
- `pnpm figma:connect`: regenerates the config and manifest from source; `--check` verifies they match source and validates every URL; `--emit` writes `.figma.tsx` files for every linked component (`--emit-all` previews all components with placeholder URLs).

## What requires your Figma account

Publishing Code Connect snippets to Figma cannot run without your Figma account and published Figma component library. Complete these steps once your Figma library is ready:

1. **Check your Figma plan and access.** Figma Code Connect publishing requires a Figma **Organization** or **Enterprise** plan with Dev Mode enabled, plus a Personal Access Token with **Code Connect: Write** scope.
2. **Import the design tokens** (if you have not already): follow [README.md](README.md) to import `light.tokens.json` and `dark.tokens.json`.
3. **Copy each component's Figma node URL.** In Figma, right-click a published component (or component set) -> **Copy/Paste as** -> **Copy link to selection**. Paste the URL (for example `https://www.figma.com/design/<fileKey>/umstack?node-id=12-34`) into `docs/figma/component-urls.json` under `"components"` and set `"fileKey"`.
4. **Generate the `.figma.tsx` files** from your URLs:

   ```sh
   pnpm figma:connect --emit
   ```

5. **Dry-run locally with the Figma CLI** (without publishing):

   ```sh
   npx @figma/code-connect connect parse --config docs/figma/figma.config.json
   ```

6. **Authenticate and publish** using an environment variable (never commit the token):

   ```sh
   export FIGMA_ACCESS_TOKEN="<your-figma-token>"
   npx @figma/code-connect connect publish --config docs/figma/figma.config.json
   ```

## Verification without a Figma account

```sh
pnpm figma:connect --check
node --test scripts/tests/figma-code-connect.test.mjs
```

The test suite verifies 100% component coverage from `packages/react/src/index.ts`, URL validation, manifest freshness, and parses every generated `.figma.tsx` file with `@babel/parser` to ensure valid TypeScript/JSX syntax.
