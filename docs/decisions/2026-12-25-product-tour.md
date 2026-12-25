# Product tour and first-use hint

Date: 2026-12-25

## Decision

Add `ProductTour` and `FeatureHint` to `@umstack/web` and all six framework adapters.

1. **The page behind stays usable.** The card is a non-modal dialog in the top layer. A tour explains controls, so the user should be able to try them, and a screen reader user must be able to reach the element being described; a modal would make it inert. An introduction should also not block someone who came to work. For the same reason there is no dimmed backdrop: a page that looks disabled but is not would mislead. A ring marks the element.
2. **Nothing starts on load.** `open` is owned by the application and there is no `defaultOpen`. Web has no `open` attribute, and an element that is removed and put back stays closed.
3. **The application stores "already seen".** The component returns `version` and a reason in one end event. The reason `missing` exists so that an application does not mark a tour as seen when nothing could be shown.
4. **Missing and hidden elements are skipped** and left out of "Step 1 of 3". Visibility and position are checked at each move and on every animation frame while the tour is open, because page panels can move an element without any event. Component hosts are often `display: contents` or inline, so the visible box of such a target includes its children; its own box would be empty or too short.
5. **Focus moves once.** The card receives focus at the start, so its name and text are read. Later steps keep focus on the pressed button, so Enter can be pressed repeatedly, and a live region reads the new step. Focus returns at the end only if the user has not moved it to the page.
6. **Escape works from the page too,** but an open dialog, popover, menu or suggestion list that has focus closes first.
7. **A hint is a one-step run of the same controller** that does not move focus, scroll or draw the ring.
8. **Position is computed in core** instead of with CSS anchors. Anchors would need an `anchor-name` on elements that belong to the application, and the same coordinates also place the ring.

There is no WAI-ARIA pattern for tours. The card follows the non-modal use of the [`dialog` role](https://www.w3.org/TR/wai-aria-1.2/#dialog) and takes its focus order from the [dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), without the focus trap.

## Boundaries

- Steps are plain data with text only, so one list works in seven frameworks and as a JSON attribute.
- No new dependency. Styles reuse the button and the popover surface tokens.
- In Svelte, a one-way `open` closes locally, like CommandPalette and Modal.
- Not included: steps across pages, waiting for an element that appears later, images or links in a step, a controlled step index.

## Verification

- One contract suite of eleven cases runs in jsdom against all seven adapters (Angular against its built package). Core tests cover placement.
- It found that a Svelte tour mounted with `open` already true never appeared. The first commit now runs in the effect, after the DOM update.
- A source review found six defects, now fixed: a tour with nothing to show kept Escape, a refused close left its reason behind, content of a closed `details` could count as visible, Back could do nothing, the card could stay behind after a layout shift, and focus was lost after starting from a menu.
- Adding the screenshot scenes showed that `um-button` as a target would get a ring shorter than the button, and that a `display: contents` host would be skipped as hidden. Core tests now cover both.
- Two screenshot scenes exist (`product-tour`, `product-tour--hint`), but their images have not been made. `pnpm test:visual` needs `--update -g product-tour` and a look at the result.
- Passed after merging the other new components: workspace build and typecheck, all package and script tests, bundle sizes, reading direction, peer ranges, generated guides, release notes, and the playground and scene page builds.
- Not run: any browser or E2E check. The native top layer, real layout and scrolling, colors, touch and screen readers are unverified.
