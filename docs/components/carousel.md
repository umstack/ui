# Carousel

Carousel and CarouselSlide are exported under the `carousel` subpath and from the root of all seven adapters. Angular uses `UmCarousel` and `UmCarouselSlide`; Web Components use `um-carousel` and `um-carousel-slide`.

Slides sit in a native horizontal scroll container with CSS scroll snapping. Touch, trackpad, and keyboard scrolling are the browser's own. Core's `CarouselController` reads where scrolling settles and drives the buttons, indicators, and rotation. The CSS carousel pseudo-elements (`::scroll-button()`, `::scroll-marker`) are not used, because browser support is incomplete.

## Position

`index` is the zero-based **first visible slide**. Omit it and use `defaultIndex` to let the component own the position.

| Framework | Change notification |
| --- | --- |
| Web | `um-change` event with `detail.index`. It bubbles, so check `event.target` when a slide contains other `um-*` controls. |
| Remix, React, Solid, Svelte | `onIndexChange(index)` |
| Vue | `v-model:index`, plus `indexChange` |
| Angular | `[(index)]` or `(indexChange)` |

A controlled owner can keep its index. Buttons then do nothing, and a swiped carousel returns to the owned slide after 250 ms unless that would hide the focused control. Accept the change before then, not after a network request. Out-of-range values are clamped without a notification. When slides are added or removed before the visible one, an uncontrolled carousel keeps showing the same slide, also without a notification; give slides stable keys.

## Several slides per view

`slidesPerView` sets the `--carousel-slides-per-view` custom property. For a responsive count, omit the prop and set the property on your own class:

```css
.course-carousel { --carousel-slides-per-view: 1; }
@media (min-width: 48rem) { .course-carousel { --carousel-slides-per-view: 3; } }
```

In Web Components, target `.course-carousel > .carousel`, because the class is on the host. `--carousel-gap` sets the space between slides. A move covers every fully visible slide; `slidesPerMove` makes it shorter. There is one indicator per reachable position, not one per slide.

## Accessibility

- `label` names the region. Leave out the word "carousel", which is announced as the role.
- Slides are groups named by `label` or their own `aria-label`, or by position ("2 of 5").
- Off-screen slides are neither `inert` nor hidden. Tab moves through them in order, and focusing one scrolls it into view.
- The scroll area is focusable while there is something to scroll. Left, Right, Home, and End move it, mirrored in right-to-left text, only while it has focus itself.
- At an end, previous and next use `aria-disabled`, so they keep focus. `loop` makes them wrap.
- A visually hidden status announces the new position. Native scrolling changes no text, so a live region around the slides would stay silent.
- With zero slides or a single page, the buttons, indicators, and extra tab stop disappear.
- `labels` replaces every built-in string, including the announced roles.

## Rotation

`autoplay` is off by default. It renders a pause button first in the tab order and never rotates without it.

- Hovering pauses rotation; it resumes when the pointer leaves.
- Pressing or focusing any other control, or a swipe, stops it until the reader presses start.
- Focus on the pause button holds rotation, so one press reliably stops it.
- Reduced motion keeps it stopped. The reader can still start it, and slides then change without smooth scrolling.
- A background tab does not advance. Rotation is not announced.

## Server rendering

Controls render `hidden` until the controller connects. Without JavaScript the slides remain a scrollable list, and the controls appear after hydration. An uncontrolled carousel keeps the slide a reader scrolled to before that.

## Verification boundary

`packages/core/test-support/carousel-contract.ts` runs against every adapter in jsdom with stubbed offsets. It does not prove real scrolling, snapping, momentum, layout, or screen-reader output.
