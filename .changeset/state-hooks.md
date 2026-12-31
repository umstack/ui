---
"@umstack/core": minor
"@umstack/react": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
---

Add 20 framework-independent state and browser capability primitives to `@umstack/core` with matching `use*` hooks in React, Remix, Vue, Svelte, and Solid and `inject*` functions in Angular:

- Form & async state: `useUnsavedChanges`, `useFormDraft`, `useAsyncAction`, `useDelayedLoading`, `useUndoRedo`, `useTableUrlState`
- Browser & viewport observers: `useNetworkStatus`, `useInViewport`, `useScrollPosition`, `useFullscreen`, `usePageVisibility`, `useIdle`, `useCountdown`, `useCrossTabState`, `useThrottledCallback`, `useObjectUrl`
- Device actions & speech: `useShare`, `usePrintSection`, `useSpeechSynthesis`, `useDictation`

Form drafts never keep passwords, card data, one-time codes, hidden inputs or files, and expire after 7 days unless you set `maxAgeMs`. Dictation does not open the microphone until the person agrees when the browser sends sound to a server. The hooks are independent, so an application ships only the ones it imports.
