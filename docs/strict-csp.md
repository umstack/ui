# Strict Content Security Policy and Trusted Types

This page says what works today under a strict policy, and what does not. "Strict" means a `style-src` without
`'unsafe-inline'` and `require-trusted-types-for 'script'`.

The facts below come from the source code of the packages and frameworks. No browser has run the library under such a policy
yet, so test your own pages with `Content-Security-Policy-Report-Only` first.

## What a strict policy blocks

- A `style` attribute in HTML from the server.
- `element.setAttribute('style', …)`.
- `innerHTML` and similar calls with a plain string (Trusted Types).
- A `<style>` element without a nonce.

It does not block `element.style.color = …`, `element.style.setProperty(…)`, `element.style.cssText = …`, or
`adoptedStyleSheets`.

`Watermark` draws its text as a `data:` image, so it needs `img-src data:`. Without it the watermark is not visible.

## What works today

| Package | Rendered in the browser | Rendered on the server |
| --- | --- | --- |
| Core, Web | Works. No string becomes HTML, and styles use `element.style`. | Not applicable: elements build their content in the browser. |
| React, Remix | Works. | Style attributes in the HTML are blocked. |
| Solid | Works with a Trusted Types policy for its templates. | Style attributes in the HTML are blocked. |
| Vue | Works. Allow the `vue` policy, which Vue uses for static templates. | Style attributes in the HTML are blocked. |
| Svelte | Works. Allow the `svelte-trusted-html` policy, which Svelte uses for its templates. | Style attributes in the HTML are blocked. |
| Angular | **Does not work yet.** Angular writes the fixed `display: contents` of our host elements with `setAttribute`, so the layout changes. | Style attributes in the HTML are blocked. |

The Save PNG button of a chart also needs `blob:` in `img-src`. Without it the chart says that saving failed; SVG and CSV still work.

If a server-rendered style attribute is blocked, the component misses these values until its framework sets them again:

- the anchor of a popup, tooltip or date picker;
- the percentage of Progress and Slider;
- the gap, columns and ratio of the layout components;
- the width of a table column, the level of a tree row, the duration of a toast.

Some frameworks do not set a value again when it did not change since the server. Then it stays missing. Until the
library stops using style attributes, a server-rendered application needs one of these:

- `style-src-attr 'unsafe-inline'`, which allows style attributes only. `<style>` elements and scripts stay blocked.
- Rendering the components above in the browser only.

The first option also makes Angular work. With Trusted Types, allow the `angular` policy of the framework as well.

## Helpers in `@umstack/core`

- `createSvgIcon()` builds an icon with DOM calls.
- `AdoptedStyleManager` adds rules without a `<style>` element. It needs `adoptedStyleSheets`.
- `createTrustedHtmlPolicy(name, sanitize)` creates a policy, and escapes all HTML when you pass no `sanitize`. Add the name to the
  `trusted-types` directive, and call it once for each name. The browser throws an error for a name that is not allowed or already used.

## The check

`pnpm check:csp` reads the source of every package. It never allows HTML or code from a string, without
exceptions: content that core builds becomes elements in every adapter, on a server too. It compares style attributes
with the exact numbers in `scripts/csp-exceptions.json`, in two groups:

- `browser`: blocked in the browser. All of them are the fixed host styles of Angular components.
- `server`: blocked only in HTML from the server.

A new style attribute fails the check. A removed one fails it too, until you lower the number.

The check reads text and does not run the code. It cannot see a style that reaches an element through a spread object, or a variable that
holds a string in Remix.
