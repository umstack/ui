# One file for plain HTML pages (`umstack.cdn.js`)

`packages/web/dist/umstack.cdn.js` holds every `um-*` element, the shared logic of `@umstack/core` and all styles. A page needs one `<script>` and no bundler.

- Build config: [packages/web/vite.cdn.config.ts](../../packages/web/vite.cdn.config.ts). Entry: [packages/web/src/cdn.ts](../../packages/web/src/cdn.ts).
- Example page: [examples/cdn-html/index.html](../../examples/cdn-html/index.html).

> **Not published yet.** The file exists only as a local build. The jsDelivr and unpkg addresses below start to work when the owner approves a release of `@umstack/web` on npm.

## Use it on a page

```html
<script
  defer
  src="https://cdn.jsdelivr.net/npm/@umstack/web@0.1.0/dist/umstack.cdn.js"
  integrity="sha384-…"
  crossorigin="anonymous"
></script>

<um-button color="primary">Save</um-button>
```

Name an exact version. An address without one changes with every release, and the integrity value then no longer matches.

### Integrity value

Each build writes `dist/umstack.cdn.integrity.json` beside the script with `file`, `bytes` and `integrity`. Copy `integrity` from the package version you load. `crossorigin="anonymous"` is required: without it the browser cannot check a script from another host and refuses to run it. When you serve the file from your own host, the value is optional.

### Size

The file is about 940 kB, 215 kB with gzip and 173 kB with Brotli, because it holds the whole library. An application with a bundler should import single elements instead, for example `@umstack/web/button`.

## Styles

The script puts one `<style data-umstack-cdn>` at the start of `<head>`, so the page's own styles win. With `defer`, the page can show unstyled content for a moment before the script runs. To avoid it, also link the stylesheet: `<link rel="stylesheet" href="…/@umstack/core@0.1.0/dist/index.css">`.

## Strict security policy (CSP)

| Policy | What to do |
| --- | --- |
| `script-src` with a nonce | Put the nonce on the `<script>`. The style element gets the same nonce. |
| `script-src` with a host or a hash | Allow the host, or allow the integrity value as a hash. |
| `style-src` without `'unsafe-inline'` and without a nonce | Nothing. The browser blocks the style element and reports it, then the script adopts the same styles as a constructed stylesheet, which `style-src` does not cover. |
| `img-src` | Allow `data:`. The styles hold small SVG icons as `data:` addresses. |
| `require-trusted-types-for 'script'` | Not supported. `um-copy-button`, `um-money-field` and `um-snippet` still set `innerHTML`. |

The file uses no `eval` and writes no inline `style` attribute through markup.

## More than one copy

A second copy on the same page is harmless: elements that exist are skipped, the styles stay single, and both copies share one toast queue.

`window.Umstack` holds `ready`, `injectUmstackStyles`, `createToastQueue` and `defaultToastQueue`.

## Check it

```sh
pnpm --filter @umstack/core build
pnpm --filter @umstack/web build
node --test scripts/tests/web-cdn-bundle.test.mjs
```

The tests run the built file in jsdom. jsdom has no CSP, so the blocked style element is simulated. No test in a real browser covers the policy or the integrity value yet.
