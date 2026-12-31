# HoverCard

A card with a short preview that opens when the pointer or the keyboard focus rests on a link. Every adapter has it in the main export and the `/hover-card` subpath (`UmHoverCard` in Angular, `um-hover-card` in Web Components). See the [generated guide](hover-card/AGENTS.md) for one example per framework.

## Which one to use

| Need | Component |
| --- | --- |
| A few words about a button | Tooltip |
| A preview of the page behind a link | HoverCard |
| Content that people need, also on a phone | Popover |

A finger opens the link as usual and never the card. So the card must hold only what the page behind the link has too.

## Content

The link is the child, the card is the slot `content`: a prop in React, Solid, and Remix, a named slot in Vue, a snippet in Svelte, the attribute `content` in Angular, `slot="content"` in Web Components. The content is always in the page, only hidden, so load heavy data after `onOpenChange`.

The parts are `span` elements, so the component can stand in a paragraph. HTML allows no blocks such as `div` or `p` there. Use inline elements in the card, or put the component outside of a paragraph.

## Behavior

- The card opens after `openDelay` (500 ms) and closes after `closeDelay` (250 ms), so the pointer can move into it. A press on the link stops it.
- Keyboard focus opens it too. The next Tab moves into the card.
- Escape closes the card, and focus goes back to the link. A dialog around it stays open.
- `placement` is a wish. The card flips when there is no room.
- `open`, `defaultOpen`, and `onOpenChange` control it. In Web Components set `open="true"` or `open="false"`.

The card is a group with the name from `label`, and the link refers to it with `aria-details`.
