# Write the last keyboard tables

Date: 2027-01-01

## Decision

The owner asked to finish the keyboard tables of the components that still had none. There were 95. The agent chose the details below, not the owner. The rules of [the accessibility checks](2026-12-25-accessibility.md) stay.

- **Every row comes from the code of the component**, and every key that a component handles itself has a proof in `keyboard-proofs.mjs`. A key that only the browser handles is marked as such. Components without keys have the short form.
- **The list of tables to write is gone.** A component without a table now fails the tests.
- **A page that fails the check of headings, regions and spoken names says so.** These 95 pages were never checked before, and 23 of them fail. They are in `playground/tests/support/known-page-problems.mjs` with the reason. The list only gets shorter: a page that passes must leave it, and a new problem fails the tests.
- **The status does not claim more than was tested.** Planners and zoomable charts share the dragging code of EventCalendar and ChartZoom. Their own pages say that the buttons have no test of their own.
- **The page check waits for the language.** Interface texts load on demand, so the check read the page in the language before it. The pages that had passed still pass.

## Limits

The proofs press keys in jsdom. Keys of the browser, and the real order of Tab stops, still need a run in a browser.
