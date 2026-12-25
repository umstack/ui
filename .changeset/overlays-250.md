---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
"@umstack/mcp": minor
---

Add ten parts to every adapter: `ConfirmPopover`, `SelectionBar`, `UnsavedChangesBar`, `ConnectionBar`, `ShortcutSheet`, `SessionWarning`, `CookieConsent`, `NotificationCenter`, `SwipeActions` and `PullToRefresh`.

- `Modal` and `Drawer` accept `nonModal` for a panel that leaves the page usable. `Modal` accepts `movable` and `fullScreenOnMobile`. `Modal`, `Drawer` and `AlertDialog` accept `queue`, so that two dialogs never open at once.
- `CommandPalette` has pages of commands (`children`), recent commands (`showRecent`) and favourites (`allowFavorites`), which `storageKey` keeps between visits.
- `Modal`, `Drawer` and `AlertDialog` stay open when someone cancels the file picker of a field inside them, or presses Escape to cancel text composition.
