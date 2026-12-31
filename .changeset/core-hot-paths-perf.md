---
"@umstack/core": patch
"@umstack/web": patch
---

Reduce repeated allocations, text-folding, and linear scans in hot paths across `@umstack/core` and `@umstack/web` by adopting `WeakMap` folded-text caches (`CommandPaletteState`, `AutocompleteState`), `Set` and single-lookup `Map` structures (`interact-outside`, `file-viewer`, `tree-select`, `date-field`, `phone-field`, `money-field`, `chat-message`, `a11y`, `dialog`, and web elements), `TypedArray` flat `Float64Array`/`Int32Array` buffers (`text-diff`), and DOM cleanup on `ChatMessageListController.disconnect()`.
