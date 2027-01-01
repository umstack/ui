---
"@umstack/core": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
---

**Breaking:** an empty `DatePicker` with `required` now stops the form in React, Vue, Svelte, Solid and Angular, as it already did in Web Components and Remix. The focus moves to the field, and it shows "Please select a date." or your `errorMessage`. If your form may be sent without the date, remove `required`. If you check the form yourself, keep `novalidate` on it.

`DatePicker` in these five adapters also returns to its start value when the form is reset. Before, the old date stayed and was sent.
