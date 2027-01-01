# A required DatePicker stops the form in every adapter

Date: 2027-01-01

## Decision

The owner approved fixing the empty required `DatePicker` in React, Vue, Svelte, Solid and Angular. The agent chose the details below.

- **Cause.** The field of these five is a read-only input, because people choose the date in the calendar. Browsers do not validate read-only inputs, and the submitted input is hidden, which they do not validate either. Web and Remix build on `DateInput`, whose separate input carries the validity.
- **Fix.** A required field has one more input, `.date-picker-proxy`, which is invisible and has no name. It is the pattern of `MonthPicker` and `WeekPicker`: the browser focuses it, and core passes the focus on to the visible field. `connectDatePickerField` in core holds this for all five.
- **The submitted input stays as it was**, with its name and value. Form data does not change.
- **Message.** `date.required` appears after the browser refused the form, in the description of the field and in a live region that is on the page from the start. `errorMessage` replaces it. As before, `errorMessage` alone does not block these five; in Web and Remix it does.
- **Reset** restores the start value. Before, a reset left the old date in the submitted input, and the new proxy would have disagreed with it. A controlled value in React and Solid stays with its owner. Vue, Svelte and Angular write the start value to the model, as their `Slider` does.

## Breaking change

Yes. An application that now sends an empty required date is stopped after the update, so the note is `minor` and starts with `**Breaking:**`. There is no CLI migration: removing `required` would keep the old behavior, but the code does not show whether the date is optional or the missing check was a bug. Forms with `novalidate` are not affected, except that `form.checkValidity()` now reports the empty field.

## Checked and left alone

- React was probed in Chromium with 20 other date, picker and composite fields, each required and empty. All stopped the form. No other component of any adapter makes its input read-only by itself.
- **Known gap:** `DateInput` in all adapters, and so `DatePicker` in Web and Remix, cancels the browser's own message. When a later field is also invalid, the browser then moves the focus to that one. The cause is different, so it is not part of this change.
- A disabled `DatePicker` in the five adapters still submits its value, unlike a native input.

## Checks

`form-browser-contract.ts` proves the pressed submit, focus, message and pressed reset in Chromium, Firefox and WebKit. `date-picker-contract.ts` covers the texts, disabled, reset and, for React, Vue and Svelte, hydration of server HTML. Hydration in Solid and Angular is not tested: their test setups cannot hydrate. No screen reader was used.
