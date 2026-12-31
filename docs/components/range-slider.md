# RangeSlider

A slider with two handles for a lower and an upper value, such as a price filter. Every adapter has it in the main export and the `/range-slider` subpath (`UmRangeSlider` in Angular, `um-range-slider` in Web Components). See the [generated guide](range-slider/AGENTS.md) for one example per framework.

Use it when rough values are enough. For exact values, use two number fields. For one value, use Slider.

## Value

The value is a pair, `[from, to]`: `value` (controlled), `defaultValue` (uncontrolled, the whole scale by default), and `onValueChange`. Vue also has `v-model:value`, Angular `[(value)]`. Web Components have no controlled mode: read or assign `.value`, set `default-value="[1000,3000]"`, and listen for `um-value-change`.

- Values are put on the steps of the scale and in order. A handle stops at the other one, or `minDistance` before it.
- `onValueChange` runs for every movement. `onValueCommit` runs once, when a drag or a key press ends. Load results from the second one.
- `startName` and `endName` are the names of the two values in the form. Reset returns to `defaultValue`. A disabled slider sends nothing.

## What people see and hear

Both handles are native range inputs in a group with the name from `label`. Each one says "From" or "To" and its value. `formatOptions` (the options of `Intl.NumberFormat`) and `locale` decide how values are written and spoken, for example as money.

## Pointer and keyboard

| Input | Result |
| --- | --- |
| Press on the line | The nearest handle goes there and can be dragged on |
| Drag from two handles at one place | The direction decides which handle moves |
| Finger that moves up or down | The page scrolls, and the slider stays |
| Arrow keys, Page Up, Page Down, Home, End | The browser moves the focused handle, up to the other one |
