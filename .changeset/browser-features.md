---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
---

Use new browser features, each with a fallback for older browsers.

- **Dialogs:** a button with `commandfor` and `command="show-modal"` opens Modal, Drawer and AlertDialog through your open state. `onOpenChange`, `update:open` and `um-open-change` can now report `true`. Svelte dialogs accept `id`, Angular dialogs accept `dialogId`, and Web dialogs accept `dialog-id`. Call `connectCommandInvokerFallback()` for older browsers.
- **Select:** `styledPicker` (`styled-picker` in Web) styles the native list of options where the browser allows it.
- **Popover and Dropdown (Web):** `um-open-change` has a `source`, the button that opened the popup. `lastInvoker` returns the same button.
- **Chip and Badge:** take `--um-variant` and `--um-color` from a container.
- **Card and Accordion:** one inside another keeps its own radius and spacing.
- **New in core:** `SearchHighlightController`, `PopoverSourceTracker`, `runViewTransition`, `HistoryDirectionTracker`, `syncContainerStyleFallback`, `detectBrowserFeatures`, `createSvgIcon`, `createTrustedHtmlPolicy` and `AdoptedStyleManager`.
- **Strict Content Security Policy:** the Web, Remix and Angular packages write fewer blocked styles and no HTML from strings. `docs/strict-csp.md` lists what does not work yet.
