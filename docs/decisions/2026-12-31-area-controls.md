# Add ContextMenu, HoverCard, RangeSlider, and Splitter

Date: 2026-12-31

## Decision

The owner asked to continue with the components that the [comparison](../comparison.md) found missing. These four are new in core and all seven adapters, with no new runtime dependency. How to use them: [context menu](../components/context-menu.md), [hover card](../components/hover-card.md), [range slider](../components/range-slider.md), [splitter](../components/splitter.md). The agent chose the details below, not the owner.

- **One core controller per component, also around content of the application.** `SlotController` writes state on parts that the adapter renders and never touches what is inside them. An adapter holds only markup, so behavior cannot differ between frameworks.
- **ContextMenu takes items as data, not as slots.** One menu serves a whole table, submenus need no component of their own, and the menu costs nothing in the page until it opens.
- **ContextMenu leaves text fields and Shift with the right click to the browser**, because spelling, paste, and developer tools live in that menu.
- **HoverCard does not open for a finger.** A phone has no hover, and a long press belongs to the link. Popover is the component for content that everybody needs.
- **RangeSlider is a new component, not a mode of Slider.** Slider has one number as its value in every adapter. A pair would change the type of an existing prop.
- **RangeSlider keeps two native range inputs** for the keyboard, the form, and screen readers. The line handles the pointer itself, because one input covers the other.
- **Splitter sizes are percent**, so a saved size fits every window. It has two panels; more come from nesting.
- **A press on the border of Splitter changes the size without a drag** (WCAG 2.5.7).
- **`useLongPress` got `touchOnly`**, which ContextMenu needs, because a held mouse button must not open a menu.

[Menubar](2026-12-31-menubar.md) followed on the same day.

## Verification

Unit tests in core, one shared contract for the behavior in all seven adapters, and tests that server HTML keeps the content of the slots (with hydration in React, Remix, Vue, and Svelte). No browser run: those need the owner's request. The visual scenes exist without images.
