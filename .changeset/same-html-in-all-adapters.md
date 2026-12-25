---
"@umstack/core": patch
"@umstack/web": patch
"@umstack/remix": patch
"@umstack/react": patch
"@umstack/vue": patch
"@umstack/svelte": patch
"@umstack/solid": patch
"@umstack/angular": patch
---

Fix differences between the adapters that a comparison of their HTML found:

- Angular: links in `Breadcrumbs` have their text again, and `title="undefined"` and empty placeholders are gone.
- Web: `um-link`, `um-toggle-button`, `um-chip`, `um-alert` and the parts of `um-card` keep their content when they move in the page. A switch without a color has the primary color when it is on.
- Vue: the outline of `Badge` is visible by default, and the clear button of `Textarea` is hidden while the field is empty.
- React, Solid and Angular: toasts stay above an open modal dialog.
- `ToggleButtonGroup`, the calendar popup of `DatePicker`, closed navigation menus, upload hints and the texts of clear buttons are announced the same way in every adapter that has them.
- Toasts and suggestion lists work in jsdom, which has no popovers.
