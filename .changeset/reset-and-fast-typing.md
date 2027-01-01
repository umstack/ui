---
"@umstack/core": patch
"@umstack/web": patch
"@umstack/react": patch
"@umstack/vue": patch
"@umstack/svelte": patch
"@umstack/solid": patch
"@umstack/angular": patch
"@umstack/remix": patch
---

Fix what fields do when a person presses a reset button. They keep their value when the application cancels the reset with `preventDefault()`, also in a listener added later, and otherwise return to the start: `Slider` in Solid and Angular and `RadioGroup` in Vue did not. Code that reads a component right after `form.reset()` must wait for the next task, because the value now returns in a timer and not in a microtask.

`DateInput` in Angular no longer loses digits that are typed quickly. 23 Solid components no longer throw in a `novalidate` form during development. A Shift range in `useRowSelection` no longer changes a row that became disabled after the first click.
