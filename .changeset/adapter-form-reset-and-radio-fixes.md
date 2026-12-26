---
"@umstack/vue": patch
"@umstack/svelte": patch
"@umstack/solid": patch
---

Restore initial values on native form reset in Vue `Input`/`Textarea` and Svelte `Input`/`Textarea`/`Upload`, restore rejected controlled edits in Vue `Input`/`Textarea`, and keep Solid `RadioGroup`/`Radio` DOM selection synchronized on controlled rejection without triggering uncommitted-input warnings.
