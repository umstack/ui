# ProductTour and FeatureHint

`ProductTour` explains a page step by step, with each step attached to a page element. `FeatureHint` is one small hint about one element. Both are available in every adapter from the main export and the `/product-tour` subpath (`um-product-tour` and `um-feature-hint` in Web Components, `UmProductTour` and `UmFeatureHint` in Angular). Runnable examples: [ProductTour](product-tour/AGENTS.md), [FeatureHint](feature-hint/AGENTS.md).

`ProductTourController` in `@umstack/core` owns the target lookup, position, focus, Escape and end events. The adapters render the native HTML.

## Starting, and "already seen"

Nothing opens by itself. `open` belongs to the application, there is no `defaultOpen`, and Web Components have no `open` attribute. Web uses `start()` or `show()`, `close()` and the `open` property.

The application also decides where "already seen" is stored. Give the content a `version`, store it when the run ends, and compare it before you offer the tour again:

```ts
function finish({ reason, version }) {
  if (reason !== 'missing') localStorage.setItem('courses-tour', version)
}
```

| `reason` | Meaning |
| --- | --- |
| `completed` | The last step's button, or the hint's button. |
| `skipped` | The Skip button. |
| `escape` | The Escape key. |
| `missing` | No element was visible, at the start or later. If `index` is -1, nothing was on screen when the run ended. |
| `programmatic` | The application closed it. |

Unmounting an open tour does not report an end.

## Steps

| Field | Meaning |
| --- | --- |
| `target` | Selector, element, or a function that returns an element. A selector uses its first visible match. |
| `title`, `content` | Plain text. |
| `placement` | `top`, `bottom` (default), `left` or `right`. Left and right swap in right-to-left layouts. Another side is used when there is no room. |

A step whose element is missing, has no size or is `visibility: hidden` is skipped and left out of the count. A component host without a box of its own, such as an Angular component with `display: contents`, counts through its content. If the element disappears while its step is open, the tour goes on with the next step that has one, or else the previous one. Elements are looked up at each move, so make content such as another tab visible before the step that needs it.

## Options

| Option | Web | Behavior |
| --- | --- | --- |
| `steps` | `steps` (JSON or property) | Tour only. |
| `target`, `title`, `content`, `placement` | `target`, `heading`, `content`, `placement` | Hint only. |
| `open` | `.open` | Owned by the application. |
| `version` | `version` | Returned unchanged in the end event. |
| `previousLabel`, `nextLabel`, `doneLabel`, `skipLabel` | kebab-case | Tour texts. The defaults are Back, Next, Done and Skip tour. |
| `formatProgress(current, total)` | `.formatProgress` | Defaults to "Step 1 of 3". |
| `closeLabel` | `close-label` | Hint button. Defaults to "Got it". |
| `disableAnimation` | `disable-animation` | No smooth scrolling or opening animation. Reduced motion does the same. |

| Event | React, Remix, Solid, Svelte | Vue | Angular | Web |
| --- | --- | --- | --- | --- |
| Request to close | `onOpenChange(open)` | `update:open`, `openChange` | `(openChange)` | `um-open-change`, cancelable |
| A step is shown | `onStepChange(index, step)` | `stepChange` | `(stepChange)` with `{ index, step }` | `um-step-change` |
| The run ended | `onEnd({ reason, version, index })` | `end` | `(end)` | `um-end` |

## Behavior and accessibility

- **The page stays usable.** The card is a dialog without `aria-modal`, there is no backdrop, and the ring around the element ignores the pointer. The user can try what the step describes.
- **Focus.** The tour focuses its card when it starts, and the title, progress and text are read. Later steps keep focus on the button and are announced. When the tour ends, focus returns to the previous element, unless the user has moved it to the page. If the tour started from a menu that has closed, focus goes to the menu button.
- **Escape** closes from anywhere, except when focus is in another open dialog, popover, menu or suggestion list on the page. That one closes first.
- **Scrolling.** Each step scrolls its element into view. If the user scrolls away, the card stays at the edge of the screen.
- **A hint** never moves focus or scrolls. It is announced politely. Render it right after its element so that its button is next in the Tab order.

## Limits

- Text only: no images or links inside a step.
- A page dialog opened during a tour covers the tour and makes it inert until that dialog closes. To explain a dialog, render the tour inside it.
- A hint is not hidden when its element scrolls out of view inside a scrolling container.
