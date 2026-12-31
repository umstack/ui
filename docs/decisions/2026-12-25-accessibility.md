# Accessibility checks, keyboard tables and component status (items 650-663)

Date: 2026-12-25

## Decision

- **Live messages (658).** `Announcer` takes `minInterval` and `assertiveMinInterval`. They are off by default, because most components answer one action with one message. The shared `LiveStatus` helper in core limits the components whose text can change quickly to one message a second: search and result counts (Autocomplete, MultiAutocomplete, CommandPalette, TransferList, TreeSelect), formatted values (PhoneField, MoneyField), the understood date (NaturalDateInput), Carousel and ChatMessageList. SnapRow speaks its position through an `Announcer` with the same limit, because the visible position must change at once. The last message is always spoken. Failures and answers to a direct action do not wait.
- **Error texts (659).** `checkErrorMessage` asks for the problem and for a way to fix it. `pnpm check:error-messages` reads the texts of core, every adapter and the playground, in English and Ukrainian. Texts that failed were rewritten, not excused.
- **Dragging (657).** `pnpm check:drag-alternatives` reads every package, including Vue, Svelte and Angular templates. An alternative counts only while its test exists and is not skipped. The drag, swipe and page-drop helpers have no interface, so they are listed as exceptions, their guide asks for a button, and the hooks demo has one.
- **Keyboard tables (655).** Each key is either handled by the component or by the browser, and the table shows which. A test presses every component key in the live Web preview and checks the result the table promises. It also presses all common keys and fails when the preview handles one that the table does not list. Differences between adapters are written in the table.
- **Status (662).** `playground/src/accessibility-evidence.json` is written by `pnpm a11y:evidence` from checks that ran. A playground test compares it with fresh results, so it cannot go stale. A row without evidence says "Not checked". The name of a test file is no evidence, so there is no "unit tests" row.
- **Names, headings and regions (656, 663).** The checks run on every component page with its live Web preview, in English and Ukrainian.
- **Browser and picture tests (650-654).** They are written and have not run. `playwright.visual-a11y.config.ts` keeps its pictures apart from the suite that CI runs.
- **Tests by people (660, 661).** `docs/accessibility/` has the scripts. `manual-results.json` stays empty until a person records a result.
- **Exceptions.** All reasons are in `docs/accessibility/exceptions.json`. The drag and error checks fail when an exception is no longer needed.

## Reasons and limits

- A wrong keyboard table is worse than none, so the tables are tied to behavior and not to review.
- jsdom runs no native keys and does no layout. Browser keys, target sizes, zoom and spacing stay "Not checked" until a Playwright report is recorded with `node scripts/generate-a11y-evidence.mjs --browser-report <json>`.
- The keyboard proofs use the Web Components examples. The adapters share the same core code for most keys and have their own contract tests.
- A new component needs a table, and a proof when it handles keys. Until then its page says "Not checked" and the tests name what is missing.
