# Add chat messages and a message list to every adapter

## Decision

`ChatMessage` renders one message and `ChatMessageList` scrolls and announces a conversation. Core owns the behavior in `packages/core/src/chat-message.ts` and the styles in `css/chat-message.css`. The [contract](../components/chat-message.md) describes the behavior, and `packages/core/test-support/chat-message-contract.ts` runs it against all seven adapters.

The owner's list (item 342) set the scope: author, avatar, time, status, actions, and sources; following only at the end; a "new messages" button; a stable place when older messages load; one announcement per streamed answer; ready content without Markdown rendering. The choices below were made during implementation.

## Comparison with the shadcn chat components

[Released in June 2026](https://ui.shadcn.com/docs/changelog/2026-06-chat-components): MessageScroller, Message, Bubble, Attachment, and Marker.

| Topic | shadcn | umstack |
| --- | --- | --- |
| Shape | Many layout parts to compose | Two components with props and slots |
| Following | Opt-in `autoScroll` | On, and only at the end |
| Older messages | `preserveScrollOnPrepend` | Always kept, with a built-in button |
| Button | Scroll to start or end | Also counts new messages |
| Streaming | `role="log"`; the consumer sets `aria-busy` | A separate live region, driven by `status` |
| Sources, statuses | Composed by the consumer | Built in, with link checks |
| Turn anchoring, jump to a message, visibility tracking | Included | Left out |
| Attachments, reactions, date markers | Separate components | Ready content passed as children |

## Reasoning and boundaries

- **No `role="log"`.** [A log](https://www.w3.org/TR/wai-aria-1.2/#log) is a live region, so streamed text inside it can be read word by word. `aria-busy` is meant to hold that back, but support is not something this change could confirm. The messages are therefore not live, and complete ones are copied into a separate polite region. Lines leave it after 10 seconds, so nobody meets the text twice.
- **`streaming` is the only signal.** The component cannot know when an answer is complete, so the owner says so by changing the status.
- **The controller replaces browser scroll anchoring.** Anchoring does nothing at the very top, which is where older messages are requested, and not every browser has it. Two mechanisms would correct the same change twice, so `overflow-anchor` is off.
- **Any upward move stops following.** A tolerance would let streamed text pull back a reader who starts with a small move. The 24-pixel tolerance applies only on the way down.
- **`followOwn` is opt-in.** The request says to follow only at the end. An own message can also arrive from another device.
- **A button for older messages, not loading at the top edge.** It works the same with a keyboard and a screen reader and never loads by accident.
- **Unsafe source addresses become text.** Children are under the owner's control, but `sources` is data, and a `javascript:` address would be a way in.
- **No `aria-busy` on a message that is being written.** Assistive technology may hide busy content, and the reader may want to read along.

- **Angular demos in the playground are kept apart from the Web elements.** The page also registers `@umstack/web`, whose tags equal the Angular selectors, so the browser turned Angular's hosts into Web Components as well. The new chat demo did not work, and the existing Angular banner and carousel demos rendered twice. `keepWebElementsOut` in `playground/src/angular-renderer.ts` fixes all of them. An application that loads both packages on one page still has this conflict.

## Verification

- A temporary jsdom test, not committed, drove the playground demo of all seven frameworks through sending, streaming, a failure, a retry, and loading older messages. The contract runs in all seven adapters; core tests cover small upward moves, late and clamped scroll events, hidden lists, first batches, spoken text, and reconnects.
- A read-only accessibility review found nine defects in the first version. Eight are fixed: slow upward scrolling that never counted, a jump undone before its scroll event, an interrupted trip to the end, focus lost with an empty older page, a failure that was silent when a message arrived with it, focus after "Jump to latest", hidden text that made the page scroll, and a stray "Sources" label. The first three were confirmed with failing tests; the last two are CSS without a test. The ninth is a documented limit: content that grows inside the first visible message, above the line being read, still moves the text.
- `playground/visual/scenes/chat-message.tsx` draws the component for the visual tests, without sources, which Web takes only as a property. **Its images are not made yet, so the `visual regression` job fails until someone runs `pnpm test:visual --update -g chat-message` and reviews them.**
- No browser or E2E run was authorized. Real scrolling, momentum on iOS, on-screen keyboards, layout, forced colors, right-to-left layout, and screen-reader output are unverified. Check iOS Safari first, because setting the position during momentum can stop it.
