# Chat message

ChatMessage and ChatMessageList are exported under the `chat-message` subpath and from the root of all seven adapters. Angular uses `UmChatMessage` and `UmChatMessageList`; Web Components use `um-chat-message` and `um-chat-message-list`.

ChatMessage only renders. ChatMessageList owns the scroll position and the announcements through core's `ChatMessageListController`. Neither owns the conversation, sends anything, or includes a text field.

## Content

Pass ready content as children. A string is shown as text. The component never parses HTML or Markdown, so it opens no path for unsafe markup. If you render Markdown yourself, sanitize the result first.

`sources` become a numbered list of links. Their addresses often come from a model or a search index, so only `http:`, `https:`, and relative ones become links; a source with any other address shows its title as text. Absolute addresses open in a new tab and say so, which keeps an unfinished answer on the page.

`avatar` is decorative and hidden from assistive technology, because the author is named in text. Put a profile link among the actions or in the content.

Consecutive messages from one person can set `continued`, which hides the repeated author, time, and avatar. The message keeps its full accessible name.

## Status

`sending`, `sent`, `delivered`, `read`, and `failed` show an icon and text. `statusText` replaces the text, for example with the reason of a failure. Put a retry button in `actions`.

`streaming` marks an answer that is still being written. Remove it, or set another status, when the answer is complete: that is when the list announces it. In Web Components, stream into your own child element, because replacing the text of `um-chat-message` itself would remove its parts.

## Scrolling

- The list opens at the newest message.
- While the reader is at the end, new messages, growing text, loaded images, and a shrinking viewport keep the end in view.
- Any move up stops that. Scrolling down to within 24 pixels of the end, or pressing the button, starts it again. The button also moves focus to the newest message.
- Away from the end, the button says "Jump to latest", or "3 new messages" when others wrote in the meantime. The reader's own messages (`side="end"`) are not counted.
- `followOwn` also goes to the end when an own message is added. It is off by default. Turn it on when messages with `side="end"` can only come from this reader's text field.
- Otherwise the first visible message stays where it is, whatever changes above or below it. Content that grows inside that same message, above the line being read, still moves the text, so give images a width and height.
- When every message is replaced, the list treats it as another conversation and opens it at its end.

Give messages stable keys. A message whose key changes, for example from a temporary to a server id, is a new element and counts and speaks as a new message.

Set the height with `--chat-message-list-block-size`, which defaults to `28rem`. In Web Components, target `.your-class > .chat-message-list`, because the class is on the host.

## Older messages

`hasOlder` shows a button above the messages. It calls `onLoadOlder` (`um-load-older` on the web, `load-older` in Vue, `(loadOlder)` in Angular). Set `loadingOlder` until the messages arrive, then add them at the start; on the web, call `prependMessages(...)`. If focus was on the button, it moves to the scroll area, where the arrow keys continue from the same place.

## Accessibility

- `label` names the region. Each message is an `article` named by its author and time.
- The scroll area is focusable, so the keyboard can scroll it in every browser.
- A separate polite live region speaks each complete message from someone else once, with its author. A streamed answer is announced when it starts ("Assistant is writing") and once more, in full, when it is complete. Partial text is never announced.
- The reader's own messages are not spoken. A failure is.
- Messages present at first, a first batch of several, older messages, and another conversation are not read out. Loaded older messages are announced as a count.
- `labels.announcement` can shorten long answers, and `labels.writing` can return an empty string.
- Reduced motion stops the writing dots and smooth scrolling. `disableAnimation` turns off smooth scrolling only.
- `labels` on both components replaces every built-in string.

## Verification boundary

`packages/core/test-support/chat-message-contract.ts` runs against every adapter in jsdom with stubbed sizes. It does not prove real scrolling, momentum, layout, or screen-reader output.
