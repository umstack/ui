# Browser platform features (items 685–694)

Date: 2026-12-25

## Decision

Build the mechanism, the fallback and the tests of each feature once, and use it in two or three components as proof. A second pass
applies them to the other components after the parallel component groups are merged.

Our promise is Chrome and Edge 117, Firefox 129 and Safari 17.5. No feature below covers all of them, so every fallback stays.

## Browser support

First version with the whole feature, from `@mdn/browser-compat-data` 8.1.14 (2026-12-17).

| Item | Feature | Chrome | Firefox | Safari | Without it |
| --- | --- | --- | --- | --- | --- |
| 685 | `@scope` | 118 | 146 | 26.4 | Nested cards and accordions look as before |
| 686 | `@container style()` | 111 | 151 | 18 | `syncContainerStyleFallback()` sets attributes |
| 687 | `CSS.highlights` | 105 | 149 (140 in part) | 17.2 | `<mark>` elements |
| 688 | `commandfor`, `command` | 135, `request-close` 139 | 144 | 26.2 | `connectCommandInvokerFallback()` |
| 689 | `:open` | 133 | 136 | 26.5 | `[open]` in the same `:is()` |
| 690 | `ToggleEvent.source` | 140 | 145 | 26.5 | The clicked or focused button |
| 691 | Trusted Types | 83 | 148 | 26 | Text is escaped |
| 692 | Scoped `CustomElementRegistry` | 146 | 159 | 26 | Trial only |
| 693 | `appearance: base-select` | 135 | no | 27 | The system list |
| 694 | View transition types | 125 | 147 | 18.2 | Attribute with a plain transition, or no animation |

## Reasoning and boundaries

- **`@scope` (685): Card and Accordion.** A limit must not match the root itself: `@scope (.card) to (.card)` leaves the scope
  empty. Write `to (:scope .card)`. The rules apply only to nested components and have the specificity of the rules they
  answer, so nothing changes for a component that is not nested.
- **Style queries (686): Chip and Badge.** Alert is not included, because six adapters always write its default variant and
  color, and an own value wins over the container. The attribute fallback has no "nearest container wins" rule, so do not nest containers with
  different values.
- **Highlights (687).** The fallback leaves the text nodes of the page in place, because a framework may still hold them. A
  match cannot cross an element border.
- **Command buttons (688): all seven adapters.** The controller always stops the native action and asks the owner. Otherwise the browser
  opens the dialog while the application believes it is closed. The built-in close button uses no command, because Chrome 135
  to 138 ignore `request-close`.
- **`:open` (689).** Only inside `:is(:open, [open])`. The select has no `:open` rule: it changed the border of invalid and
  underlined fields.
- **`ToggleEvent.source` (690): Web Popover and Dropdown.** Both report the opener on open and on close. Popovers of the other
  adapters own one trigger, so their callbacks have nothing new to report. `PopoverSourceTracker` covers one popover with several buttons there.
- **Strict CSP (691).** See [Strict Content Security Policy](../strict-csp.md).
- **Styled list (693): all seven adapters,** off by default.
- **View transitions (694).** The library changes the motion of its own `um-page` part only.

## Scoped element registries (692)

All current browsers have them, also without Shadow DOM: `document.createElement(name, { customElementRegistry })`. Three things in our
package stop two versions on one page:

1. `packages/web/src/register.ts` registers every tag for the whole page when it is imported.
2. `um-date-picker` and `um-toast` create other `um-*` elements with `document.createElement`, which uses the registry of the page.
3. Both versions would share the CSS classes and `--um-*` tokens. A registry separates only the elements.

The first two are small. The third needs a prefix or a build for each version. We ship no library code for this now.

## Second pass

1. **685:** Add nested-only `@scope` rules where a component can contain itself (Tabs, Table, Listbox, new layout components). First find a
   rule of the outer component that reaches the inner one.
2. **686:** Button, Banner, Input and Select. For Alert, first stop the adapters from writing the defaults.
3. **687:** Search in CommandPalette, Autocomplete, TreeView and Table.
4. **688:** Dialogs added by the other groups must pass `dialog-command-contract.ts`.
5. **689:** `drawer.css`, `alert-dialog.css` and `command-palette.css`.
6. **690:** Give `source` to popovers of other groups that accept more than one trigger.
7. **691:** Move `display: contents` of the Angular hosts to a stylesheet. This makes Angular work under a strict policy in the browser. Then remove
   the style attributes from server HTML.
8. **693:** Consider the styled list as the default when Firefox has it.
9. **694:** Use `runViewTransition()` in application navigation.

## Verification

Unit tests cover the native and the fallback path in jsdom, and the shared dialog contract runs in all seven adapters. No
browser has shown these features yet: `e2e/browser-features.spec.ts` and the visual scene are written but not run.
