# Do only the work a change needs in large lists

Date: 2026-12-31

## Decision

Large lists, boards, and charts should cost time for what changed, not for everything on the page. The owner asked for ten times the speed on the slow paths. The work covers `@umstack/core`, `@umstack/web`, and the React, Remix, Vue, and Solid adapters. Props, events, markup, and classes are unchanged.

- **The DOM layer skips work, and core does not cache owner data.** `TreeState`, `KanbanState`, and `CommandPaletteState` still return new rows for every change. The Web Components compare the new attributes with those written last time (`patchAttributes` in `packages/web/src/elements/dom.ts`).
- **An item refreshes its list only when its place or content changed** (`um-stepper`, `um-timeline`, `um-key-value`). Before, every item refreshed the whole list, so mounting took time that grew with the square of the items.
- **Chat reads the mutation records.** Streamed text, new messages at the end, and one changed status need no look at every message. Anything else, and a pass that a callback interrupted, is followed by a full look.
- **The kanban controller remembers card elements** and checks each before use. A pointer move used to search the whole board once per card.
- **React `Autocomplete` marks the active option on its element**, outside rendering. Handlers use only options that React has committed.
- **Charts are drawn again only when their data differs from what React last committed** (React) or their owner rendered (Remix). Options that contain a function are always drawn again.
- **Vue trees use `v-memo` with copied values**, never with the row or item itself.
- **Remix checkboxes subscribe to their group directly** and render once per change.

## Measured

Medians or best times in jsdom, in milliseconds, against `9a411130`. A browser spends more time on layout and paint, so its gains will be smaller.

| Action | Size | Before | After | Faster |
| --- | --- | --- | --- | --- |
| Chat, stream 20 tokens | 5,000 messages | 640 | 1.1 | 586x |
| Chat, append 10 | 5,000 messages | 332 | 8.1 | 41x |
| Stepper, mount | 500 steps | 6,801 | 71 | 96x |
| Timeline / key-value, mount | 500 items | 1,044 / 448 | 17 / 9 | 63x / 49x |
| Kanban, 20 pointer moves | 1,000 cards | 4,859 | 58 | 84x |
| Toaster, update 10 | 1,000 toasts | 300 | 30 | 10x |
| Vue tree, parent render | 1,000 rows | 5.0 | 0.6 | 8.5x |
| React chart, parent render | 200 values | 2.3 | 0.23 | 10x |
| React Autocomplete, arrow key | 1,000 items | 2.55 | 0.61 | 4x |
| Web tree, arrow keys | 5,000 rows | 244 | 70 | 3.5x |
| Command palette, arrow keys | 5,000 commands | 166 | 48 | 3.5x |
| Kanban, arrow keys | 1,000 cards | 76 | 22 | 3.4x |
| Transfer list, mount | 5,000 items | 419 | 122 | 3.4x |

Ten times was not reached for keyboard use in trees, boards, and palettes: what is left is building the rows and comparing them. Simple fields, diff viewer, carousel, and tables did not change.

## Tried and rejected

- **Reusing rows in core by comparing copied item fields.** Copying an item calls every getter, makes Vue and Svelte effects depend on fields nobody shows, and was 17 to 50 times slower for items with 30 fields.
- **Comparing an item with itself** (`a.item === b.item && a.item.label === b.item.label`) to skip a row. The check cannot fail, so an item edited in place stays stale.
- **One shared reset listener and `novalidate` observer per form.** Listener counts fell from 200 to 1, but mounting or resetting 20 fields was not measurably faster, and most small controls grew by 130 to 220 bytes.
- **Skipping `state.sync()` in transfer lists.** An item disabled after it was selected could still be moved.
- **Late toast timers, delegated calendar clicks, label caches, and write guards on Angular checkboxes** gave little or no measured time.

## Behavior to know about

- If other code changes attributes that a component owns (`hidden` on a timeline or key-value item, `data-*` on a listbox option), an unrelated later update no longer repairs them.
- If a kanban `renderCard` replaces the board while it is being drawn, focus can end on another card than before. Change the board in an event handler instead.
- Chat, stepper, kanban, and the changed adapters are slightly larger. The new sizes are recorded in `scripts/bench/bundle-sizes.json`.

## Verification

Reviewers ran the same steps on the old and the new code, and every realistic fault they proved has a test. The last one found that the React chart remembered data from renders that React had thrown away, and could redraw from arrays its owner no longer used; it now remembers only committed data. Random operations compared old and new output, including items edited in place, getters, class instances, renderers that throw or change the list, and interrupted React renders. Only the two differences above remained. Nothing was checked in a real browser: layout, touch dragging, focus rings, and screen readers still need a check by hand.

## Merged into `main` on 2027-01-01

The owner asked for this work after 0.2.0 was prepared without it. `main` had gained translated texts, grouped chat announcements, and new chart types in the meantime, so skipped work also has to notice a new language:

- **Stepper:** the translated step texts are part of what decides whether a step is written again.
- **React charts:** the language is compared by identity and kept out of the data comparison. Its context holds functions, which would otherwise count as new data and draw every chart again on each parent render.
- **Remix charts:** the new area, combo, and small multiple charts use the same frame as the others.
- **Chat:** messages found in the mutation records are announced in the chosen language and wait their turn like any other.

The times above were measured before the merge and were not measured again. A check in a real browser is still open.
