---
"@umstack/vue": minor
"@umstack/remix": patch
---

Fix the published types. Vue components were typed as `any` in applications, so wrong props were not reported; TypeScript may now show errors that were hidden. The Remix types also resolve with `moduleResolution: node16` and `nodenext`.
