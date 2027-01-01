---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
---

**Breaking:** form fields now return to their start value in a timer after `form.reset()`, not in a microtask. Code that reads a component right after `form.reset()` must wait for the next task, for example with `await new Promise(resolve => setTimeout(resolve))`.

Fix what fields do when a person presses a reset button. They keep their value when the application cancels the reset with `preventDefault()`, also in a listener added later, and otherwise return to the start: `Slider` in Solid and Angular and `RadioGroup` in Vue did not.

`DateInput` in Angular no longer loses digits that are typed quickly. 23 Solid components no longer throw in a `novalidate` form during development. A Shift range in `useRowSelection` no longer changes a row that became disabled after the first click.
