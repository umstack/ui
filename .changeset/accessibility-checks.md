---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
"@umstack/mcp": patch
---

Screen readers now get at most one live message a second from components whose text changes quickly: Autocomplete, MultiAutocomplete, CommandPalette, TransferList, TreeSelect, PhoneField, MoneyField, NaturalDateInput, Carousel, SnapRow and ChatMessageList. The last message is always spoken, and failures do not wait.

`Announcer`, `useAnnouncer` and `injectAnnouncer` accept `minInterval` and `assertiveMinInterval`, and `announce` accepts `{ immediate: true }`. `Announcer` also has `clear()`.

Built-in error texts now say how to fix the problem, for example "This date is unavailable. Choose another date." Change your tests if they compare the old English texts.

Core exports helpers for checking your own texts: `checkLabelInName`, `labelInNameMatches`, `normalizeAccessibleText`, `checkErrorMessage` and `formatErrorMessage`.
