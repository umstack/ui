# Add EditableText

Date: 2027-01-01

## Decision

The owner asked for text that turns into an input in place, then saves or cancels, in all seven frameworks. Nothing in the library did this: table and kanban cells have no editing, and `src/editable.ts` only tells whether an event comes from a text field. How to use it: [editable text](../components/editable-text.md). The agent chose the details below, not the owner.

- **The text is a button, with a pencil that is always visible.** A double click or a hover icon does not work with a finger, a keyboard, or a screen reader. Its name starts with the visible text, so voice control finds it.
- **Enter saves and Escape cancels.** Both return the focus to the text. Escape does not reach a dialog around it. Keys of an input method are left alone, including Safari, which reports them only with key code 229.
- **Leaving the field saves** by default, because losing a typed text is worse than saving it. `blurBehavior="cancel"` changes that. The focus stays where the person went. Another browser window does not count as leaving.
- **Save and Cancel are always visible while editing.** A phone has no Escape key. Pressing them does not count as leaving the field.
- **A running save locks the input with `readonly`, not `disabled`,** which would drop the focus. It cannot be cancelled, because the request is already sent.
- **A failed save keeps the input open with the typed text.** Leaving the field again neither repeats the request nor drops the text. `onSave` can refuse a text by returning `{ error }`. A plain string was rejected as the format: `value => name = value` returns one by accident. The reason of a rejected promise is not shown, because it is often technical.
- **An empty text is allowed** and shows a placeholder. `required` refuses it, also in a form.
- **Disabled is a button that cannot be pressed, read-only is plain text.** A text typed before either state is kept.
- **Spaces around the text are removed, and an unchanged text is not saved,** so opening and leaving causes no request.
- **A form gets only the saved text.**
- **One line only.** In a longer text Enter has to make a new line, which is another contract.
- **Core draws the content with `view.ts`,** and adapters render one `span`. Only inline elements are used, so that the component is valid inside a heading.
- **Angular names the handler `saveAction`,** as ConfirmPopover has `confirmAction`: an output cannot return a promise.

## Verification

One shared contract for the behavior in all seven adapters, and the server and hydration tests of the views. No browser run: session 320 does those for all components. The visual scene exists without an image. Real input methods, phones, and screen readers were not tried.
