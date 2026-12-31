# Splitter

Two panels with a border that people drag or move with the keyboard. Every adapter has it in the main export and the `/splitter` subpath (`UmSplitter` in Angular, `um-splitter` in Web Components). See the [generated guide](splitter/AGENTS.md) for one example per framework.

On a phone two panels rarely fit. SplitTabs turns them into tabs there.

## Content

The panels are the slots `start` and `end`: props in React, Solid, and Remix, named slots in Vue, snippets in Svelte, the attributes `start` and `end` in Angular. In Web Components children with `slot="end"` go to the second panel and all others to the first.

For three panels, put a Splitter into a panel of another one.

## Size

All sizes are percent of the first panel: `size` (controlled), `defaultSize` (50), `minSize` (10), `maxSize` (90), and `step` for one arrow key (5). `onSizeChange` runs while the border moves, `onSizeCommit` once at the end. The component does not store the size. Save it from `onSizeCommit` and pass it back as `defaultSize`.

With `collapsible` the first panel can close. Its size is then 0, and its content takes no focus. A drag below half of `minSize` closes it too.

A vertical splitter needs a height, because its sizes are parts of it. It has `24rem`; set another `block-size` with a class.

## Pointer and keyboard

| Input | Result |
| --- | --- |
| Drag the border | The size follows |
| Press the border without a drag | A collapsible panel closes or opens. Others go on to the next of three sizes: first, largest, smallest. So nobody has to drag |
| Left and Right, or Up and Down in a vertical one | One step. They follow the reading direction |
| Home, End | Smallest and largest size |
| Enter | Closes or opens a collapsible panel |

The border is a `separator` with the size as its value. Give it a `label` that says what it resizes.
