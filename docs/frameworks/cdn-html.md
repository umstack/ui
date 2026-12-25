# One-File CDN Bundle for Plain HTML Pages (`@umstack/web`)

Build config: [packages/web/vite.cdn.config.ts](../../packages/web/vite.cdn.config.ts).
Entry source: [packages/web/src/cdn.ts](../../packages/web/src/cdn.ts).
Plain HTML example: [examples/cdn-html/index.html](../../examples/cdn-html/index.html).

> **Publishing note:** This repository prepares and tests the one-file bundle locally (`packages/web/dist/umstack.cdn.js`). Publishing `@umstack/web` to npm (which activates jsDelivr/unpkg URLs) requires owner approval.

## How to build and test locally

```sh
pnpm --filter @umstack/core build
pnpm --filter @umstack/web build
node --test scripts/tests/web-cdn-bundle.test.mjs
```

`packages/web/package.json` declares both `"unpkg"` and `"jsdelivr"` pointing to `./dist/umstack.cdn.js`.

## Usage in plain HTML

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <script defer src="https://cdn.jsdelivr.net/npm/@umstack/web@0.1.0/dist/umstack.cdn.js"></script>
</head>
<body>
  <um-button color="primary">Save</um-button>
</body>
</html>
```

## Guarantees

- **Single file:** Bundles `@umstack/core` JS + CSS and all `@umstack/web` custom elements into one IIFE script with no bundler or separate `<link rel="stylesheet">` required.
- **Idempotent:** Safe if included more than once on the same page; styles inject once into `<style data-umstack-cdn="true">` and custom elements skip already-defined tags.
- **CSP nonce aware:** Copies the `nonce` attribute from `document.currentScript` onto the injected `<style>` element.
- **Global helpers:** Exposes `window.Umstack` (`ready`, `injectUmstackStyles`, `createToastQueue`, `defaultToastQueue`).
