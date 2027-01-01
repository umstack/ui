# EditableText

Text that turns into an input in place, such as the name of a course in its heading. Every adapter has it in the main export and the `/editable-text` subpath (`UmEditableText` in Angular, `um-editable-text` in Web Components). See the [generated guide](editable-text/AGENTS.md) for one example per framework.

Use it for one short text that people mostly read. In a form with several fields, use Input: people see what they can fill in and save everything at once. The input has one line. For longer texts use Textarea.

It takes the font of its place and contains only inline elements, so it can stand inside a heading, a paragraph, or a table cell.

## Value and saving

| | |
| --- | --- |
| `value`, `defaultValue` | The saved text, controlled or initial. Vue also has `v-model:value`, Angular `[(value)]`. In Web Components read or assign `.value`, and start with `default-value`. |
| `onSave(value)` | Stores the new text. Optional. Angular: the `saveAction` input. Vue: `:on-save` or `@save`. Web Components: the `onSave` property. |
| `onValueChange(value)` | Runs after a successful save, never for a key press (`um-value-change` in Web Components). |
| `editing`, `onEditingChange` | Opens the input from outside, for example from a "Rename" command. Without `editing` the component opens and closes it itself. In Web Components assign `.editing` and listen for `um-editing-change`. |

Spaces around the text are removed. A text that did not change closes the input and calls nothing.

`onSave` decides what happens next:

| It returns | Result |
| --- | --- |
| Nothing | Saved at once. |
| A promise | The input stays open, read-only, and busy. Enter, Escape, and the buttons do nothing until the answer comes. |
| A promise that rejects | The input stays open with the typed text and "Not saved. Try again." The reason of the rejection is not shown, because it is often a technical text. |
| `{ error: 'This name is taken.' }`, also from a promise | The same, with this message. |

The message goes away with the next typed letter. Until then, leaving the field neither sends the text again nor drops it. Enter or Save sends it again.

```tsx
<EditableText
  label="Course name"
  value={name}
  required
  onSave={async value => {
    const answer = await api.rename(course.id, value)
    return answer.ok ? undefined : { error: answer.message }
  }}
  onValueChange={setName}
/>
```

Text that is typed but not saved is lost when the page closes or the component is removed. [`useUnsavedChanges`](../hooks.md) can warn about it.

## Empty, disabled, and read-only

- **Empty:** an empty text can be saved. `placeholder`, or "Empty", stands in its place. With `required` it is refused with a message.
- **Disabled:** the text stays a button that nobody can press, and a form does not get it.
- **Read-only:** plain text without a button. A form still gets it.
- When either one is set while someone types, the input closes. It opens again with the typed text when the state ends.

## In a form

`name` sends the saved text, not what is being typed. Enter in the input saves the text and does not submit the form. With `required`, an empty text stops the form and the focus goes to the component. Reset returns to `defaultValue` and closes the input. `errorMessage` shows an error of the server.

## Keyboard and touch

| Input | Result |
| --- | --- |
| Press, Enter, or Space on the text | Opens the input and selects the whole text |
| Enter in the input | Saves, and the focus returns to the text |
| Enter or Escape during text composition (IME) | Belongs to the input method. Nothing is saved or dropped |
| Escape | Drops the change, and the focus returns to the text. A dialog around it stays open |
| Tab | Input, Save, Cancel, then out of the field |
| Leaving the field | Saves and leaves the focus where it went. With `blurBehavior="cancel"` drops the change |
| Another window or tab | Nothing. The input is still open on return |

Save and Cancel are always visible while the input is open, because a phone has no Escape key. On touch screens the text and the buttons are at least 44 pixels high.

## What screen readers say

- The text is a button that is named after the text and the label: "Linear Algebra, edit Course name". Give a `label`, or an `aria-label` when the page already shows what the text is.
- The input has the name of the label, its description, and its error.
- "Saving…" and "Saved" are spoken as a status, an error as an alert.

All texts follow the [localization](localization.md) provider, and `labels` replaces single ones.
