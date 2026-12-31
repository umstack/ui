# FormWizard

`FormWizard` is available in every adapter from the main export and the `/form-wizard` subpath (`UmFormWizard` in Angular, `um-form-wizard` in Web Components). See the [generated guide](form-wizard/AGENTS.md) for one example per framework.

## Steps

`steps` holds the ID and title of each step. Put the fields of a step into an element with `data-wizard-step="<id>"`. Keep all steps in the page: the component hides the inactive ones, and hidden fields are still checked and submitted. Do not put a `<form>` inside; the wizard is the form.

`Next` checks the current step. With `linear` (the default) a jump forward stops at the first step that is not filled in. Steps marked `optional` can be skipped, and `disabled` steps are left out.

After a move, the focus goes to the first heading of the new step, or to the step itself. After a failed check, it goes to the first field with a problem. `Back` keeps all values.

## Errors

The browser's own rules (`required`, `type="email"`) and errors of umstack fields count for each step. `validateStep(stepId, values)` adds your own: return `{ fieldName: 'message' }` to connect a message with its field, or a list of messages for the whole step.

`stepErrors` shows errors of the server. They never block a new submit, and an edit of the step hides them until you pass other errors. Pass an empty object when you send the form again.

## Submit

`Enter` in a field does the same as the visible button: `Next`, and `Submit` on the last step.

- With `action`, the browser submits the fields of all steps to that address after they are all valid (`method` is `post` by default). `onComplete` runs right before it. Set `encType="multipart/form-data"` for files.
- Without `action`, the page stays and `onComplete(values)` gets the values.

`values` holds a string for each field name, and a list for a multiple select or several checkboxes with one name. It has no files: read them with `new FormData(form)`. A field component without a control of the browser, such as a date field, is read but not written: when you restore a draft or control `values`, set such a field from your own state.

Check everything again on the server.

## Drafts

`draftKey` turns drafts on. Each change is saved in `localStorage`, and the next visit offers to restore or discard it. The offered draft is not overwritten until the person decides.

- **Never stored:** files; password fields, also after "show password"; fields with `autocomplete` for cards, one-time codes, or passwords; fields whose name says the same, such as `cvv`; any value that is a valid card number.
- **Your own exclusions:** list names in `draftExclude`, or put the fields into an element with `data-wizard-no-draft`. Use it for identity documents and health data.
- **Expiry:** 7 days, or `draftMaxAgeDays`. An old draft is removed when the form opens.
- **Removal:** a submit and a form reset remove the draft, and so does the Discard button. Call `clearFormWizardDraft(key)` from `@umstack/core` when the user signs out.
- **Shared computers:** a draft belongs to the browser, not to the user. Put the user ID in `draftKey`, or pass `draftStorage={sessionStorage}`.
- Blocked or full storage is no error: the form works without a draft.

## Disabled and read-only

`disabled` locks everything. `readOnly` locks the fields and the submit, and the steps still open.

## Accessibility

- The step buttons say their position, title, and state. A sign as well as a colour shows errors and completion.
- Errors are listed above the step. A message with a field name is also the description of that field.
- Moves, errors, and drafts are announced. All built-in text is English; pass `labels` to translate it.
