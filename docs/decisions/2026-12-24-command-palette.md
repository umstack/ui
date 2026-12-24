# Command palette in every adapter

Date: 2026-12-24

## Decision

Add `CommandPalette` to `@umstack/web` and all six framework adapters, with one behavior contract.

1. **Shared core, native markup in each adapter.** `CommandPaletteState` holds the query and highlight and can be read during rendering. `CommandPaletteController` reuses `DialogController` and `bindHotkey`, and adds the search, keyboard, pointer and run behavior. Each adapter renders its own native HTML. The dialog reuses the `.modal` styles.
2. **Commands are data, not child components.** Filtering, ranking and server results need the whole list, and one array works the same in seven frameworks.
3. **The application chooses the shortcut.** `hotkey` has no default. `mod+k` means Cmd+K on Apple devices, so Ctrl+K keeps its text-editing meaning there. A plain key such as `/` does not fire in a text field. The shortcut shown next to a command is only a hint, because the application may already bind it.
4. **Close first, then run.** The palette closes and restores focus before `onAction`, so a dialog that the command opens returns focus correctly. `closeOnSelect={false}` (`keep-open` in Web) keeps it open.
5. **The query resets at each opening** to `defaultQuery`, or to an empty string.
6. **No highlight on stale results.** With `loading` and `filter={false}`, nothing is highlighted until the user picks a result, so Enter cannot run a command from the previous query.
7. **Ukrainian matching has its own fold.** `foldSearchText` ignores case, stress marks and every apostrophe, finds `ґ` by `г`, and keeps `й` and `ї` apart from `и` and `і`.
8. **Add `describeHotkey`** to core for the visible key labels and `aria-keyshortcuts`.

## Reasoning and boundaries

- `autocompleteContains` removes all combining marks, so it treats `й` as `и` and `ї` as `і`. Autocomplete keeps that behavior. Changing it would alter existing search results and needs its own decision.
- Results render after the first opening instead of on the server. Shortcut labels depend on the platform, so server output would not match on hydration.
- The run event is called `action`. A `select` output would clash with the native `select` event of the search field in Angular and Web.
- The playground keeps its own search dialog. It searches names in two languages, shows suggestions before typing, and has E2E specs tied to its markup. Replacing it needs browser runs, which were not authorized here.
- In Svelte, a one-way `open` closes locally, like Modal. An owner that wants to refuse a request uses a function binding.
- Not included: virtualization, nested pages, recent commands.

## Verification

- One contract suite of 11 cases runs in jsdom against React, Remix, Vue, Svelte, Solid and the built Angular package. Web has its own suite. Core tests cover ranking, Ukrainian folding, key labels and the state.
- The full test suites of core, web, the six adapters, MCP, the playground and `scripts/tests` passed, together with each adapter's typecheck, all package builds, the export check, `pnpm peers check` and the component guide check. They ran package by package instead of through the root commands, because the shared build lock was busy.
- Not run: any browser or E2E check. The native top layer and focus trap, layout and colors, scrolling to the active result, touch, screen readers and a real IME are unverified.
