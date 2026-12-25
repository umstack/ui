# Add TreeSelect to every adapter

Date: 2026-12-25

## Decision

- `packages/core/src/tree-select.ts` holds the value rules, search, popup, and form wiring. The seven adapters render `state.view` and call `paint()` after each render, like ColorPicker and TreeView.
- **A ticked parent stands for everything inside it.** The value and the form contain the highest fully ticked items. `independentSelection` turns this off. The agent chose this default, not the owner.
- It builds on `TreeState` and `TreeController`. `TreeState` gained `setFilter`, and three protected hooks for selection. TreeView does not use them and behaves as before.
- The popup is a native `popover="auto"`, opened with `popovertarget`. A hidden native `select` carries the form value.

## Reasoning

- **Why the highest item and not the leaves.** Leaves are unknown for a branch that is not loaded, so a list of leaves would silently miss them. The short form is also correct for groups that are added later. The cost is that the server must expand a parent, which the contract says.
- **Search does not limit a parent.** Pressing a parent during a search still covers everything inside it, because a value cannot say "the faculty, but only what I searched for". Select-all is limited to the matches instead.
- **A press on a partly ticked parent** fills it first and then clears it. When only disabled items are missing, it clears, so a press always does something.
- **Combobox with a dialog popup**, because the popup contains a search field and a tree. A `combobox` role on the button allows `aria-required`, `aria-invalid`, and `aria-readonly`, which a plain button does not. Real focus moves into the tree, so TreeController is reused unchanged. See the [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and [tree view](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) patterns.
- **A native select for the form** gives repeated entries, `required`, and the browser message without extra code. Hidden inputs cannot be required.
- **Rows render only while the popup is open**, so a page with many fields stays light and closed fields request nothing.
- **The Web row renderer moved** from `um-tree-view.ts` to `tree-rows.ts`, so that both elements share it.

Not included: chips, a limit to leaf items, server search, custom item content, and virtualization.

## Verification

One shared contract (`packages/core/test-support/tree-select-contract.ts`) runs against the real renderer of each adapter in jsdom with a small popover stand-in. Web skips the controlled-owner case because it has no controlled mode.

The popup side and arrow keys follow the nearest `dir`, as `2026-12-24-right-to-left.md` requires; `pnpm check:direction` guards this.

The visual regression scenes `tree-select` and `tree-select--open` exist, but their images do not: `pnpm test:visual --update -g tree-select` creates them and needs the owner's request. Until then the `visual regression` CI job fails for this component.

No browser was run. Popup position and size, light dismiss, native validation messages, forced colors, right-to-left layout, touch, and screen-reader output are unverified.
