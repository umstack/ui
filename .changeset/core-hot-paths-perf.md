---
"@umstack/core": patch
---

Reduce repeated allocations, text-folding, and tree/list recomputation in `CommandPaletteState`, `TreeState`, `TransferListState`, `CollectionState`, `CollectionTypeahead`, and `text-diff` hot paths.
