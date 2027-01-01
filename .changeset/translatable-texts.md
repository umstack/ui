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

Every built-in text now follows the language of the provider, also when it changes while the component is open: charts, pickers, editors, media fields, navigation, `useUnsavedChanges`, `useDictation`, `useSpeechSynthesis`, and more. The English, Ukrainian, Polish, and German packs have the new texts. An own pack made with `defineLocale` needs the new keys; `definePartialLocale` shows English for them. `createPasswordRules` takes `i18n`, and `cookieCategories(i18n)` is new.
