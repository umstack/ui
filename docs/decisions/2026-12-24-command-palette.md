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

- Results render after the first opening instead of on the server. Shortcut labels depend on the platform, so server output would not match on hydration.
- The run event is called `action`. A `select` output would clash with the native `select` event of the search field in Angular and Web.
- In Svelte, a one-way `open` closes locally, like Modal. An owner that wants to refuse a request uses a function binding.
- Not included: virtualization, nested pages, recent commands.

## Verification

- One contract suite of 11 cases runs in jsdom against React, Remix, Vue, Svelte, Solid and the built Angular package. Web has its own suite. Core tests cover ranking, Ukrainian folding, key labels and the state.
- The full test suites of core, web, the six adapters, MCP, the playground and `scripts/tests` passed, together with each adapter's typecheck, all package builds, the export check, `pnpm peers check` and the component guide check. They ran package by package instead of through the root commands, because the shared build lock was busy.
- Not run for the first version: any browser or E2E check. The native top layer and focus trap, layout and colors, scrolling to the active result, touch, screen readers and a real IME are unverified.

## Owner follow-up, 2026-12-24

The owner chose three follow-ups: change Autocomplete matching, use the palette for the playground search, and merge into local `main`.

1. **Autocomplete and MultiAutocomplete use `foldSearchText`.** `й` and `ї` no longer match `и` and `і`. Apostrophes are ignored and `г` finds `ґ`. This changes existing search results for Ukrainian text. The typeahead of Listbox, Menu and similar collections still treats those letters as equal.
2. **`foldSearchText` strips only diacritics, not every combining mark.** The first version removed Hindi vowel signs, so unrelated words matched. Hangul stays decomposed, so a partly typed syllable still finds its word.
3. **The playground search is a `um-command-palette`.** It passes `filter="false"` and keeps the ranking in `shell-search.ts`, which the sidebar also uses. The empty state no longer offers buttons for popular components, because a palette's empty text is plain text. On Apple devices only Cmd+K opens it; Ctrl+K keeps its text-editing meaning.
4. **Options have no `aria-label`.** axe reported that the explicit label left out the visible description (WCAG 2.5.3). The name now comes from the visible label, and the description is hidden from the name but still referenced.
5. **The search field uses the shared focus ring** from `a11y.css` instead of a second indicator on the header.

`e2e/playground-search.spec.ts` covers the playground search, which had no E2E coverage before, and `accessibility-scan.spec.ts` checks it in both themes. These specs passed in Chromium. The demos of the six framework adapters, screen readers, touch and a real IME are still unverified in a browser.
