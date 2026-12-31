# Bars, bubbles and gestures

Ten parts for the moments around the main content: a question next to a button, a bar for selected rows, a warning before the session ends. They are in every adapter from the main export and their own subpath, such as `@umstack/react/confirm-popover` (`um-confirm-popover` in Web Components, `UmConfirmPopover` in Angular). Side panels, movable windows and the queue of dialogs are described in [Dialogs](dialogs.md).

| Part | Use it for |
| --- | --- |
| [ConfirmPopover](confirm-popover/AGENTS.md) | A question next to the button that asks it |
| [SelectionBar](selection-bar/AGENTS.md) | Actions for the rows that are selected |
| [UnsavedChangesBar](unsaved-changes-bar/AGENTS.md) | Save or discard, always in view |
| [ConnectionBar](connection-bar/AGENTS.md) | The connection is lost, and later that it is back |
| [ShortcutSheet](shortcut-sheet/AGENTS.md) | The list of keyboard shortcuts, opened with `?` |
| [SessionWarning](session-warning/AGENTS.md) | The time that is left before people are signed out |
| [CookieConsent](cookie-consent/AGENTS.md) | The choice of optional cookies |
| [NotificationCenter](notification-center/AGENTS.md) | Messages that people come back to |
| [SwipeActions](swipe-actions/AGENTS.md) | Row actions on a swipe and in a menu |
| [PullToRefresh](pull-to-refresh/AGENTS.md) | New data after a pull or a button |

## Names in each framework

Options have the same names everywhere. Web Components take texts, numbers and switches as attributes in kebab-case, and lists and functions as properties. Every text has an English default and an option that replaces it: translate all of them.

| | React, Remix, Vue, Svelte, Solid | Angular | Web |
| --- | --- | --- | --- |
| Something happened | `onClear` | `(clear)` | `onClear` property and `um-clear` event |
| An action that takes time | `onSave` returns a promise | `[saveAction]` returns a promise; `(save)` only tells you | `onSave` property returns a promise |
| Visibility | `open`, `defaultOpen`, `onOpenChange` (`v-model:open`, `bind:open`) | `[open]`, `(openChange)` | `open` attribute, cancelable `um-open-change` |

## Actions that take time

`onConfirm`, `onSave`, `onRetry`, `onExtend`, `onSignOut` and `onRefresh` may return a promise. The part stays open and busy until the promise settles, a second press does nothing, and focus does not move. When the promise rejects, people see `failedLabel` and can try again. Handle the error itself in your own code.

Angular outputs return nothing, so there is an input next to each of them: `confirmAction`, `saveAction`, `retryAction`, `extendAction`, `signOutAction` and `refreshAction`.

## ConfirmPopover

Put one button inside. The part opens the bubble next to it, focuses the safe answer, and gives focus back after closing. Escape and a press outside mean “no”. Use [AlertDialog](dialogs.md) when the loss is large.

## SelectionBar and UnsavedChangesBar

`placement` is `bottom`, `top` or `inline`. The first two stay at the edge of the window, and the page gets scroll padding so that a focused field is not hidden behind them. Show only one bar at the same edge: they would cover each other.

Escape clears the selection unless someone types or another overlay is open; `dismissOnEscape={false}` turns that off. “Select all” appears when you handle `onSelectAll` (Angular: `showSelectAll`, Web: the property or `show-select-all`).

`dirty` shows the bar for unsaved changes. Set it to `false` after saving, and the bar says “Changes saved”. The bar does not stop people from leaving the page: add your own `beforeunload` or router guard.

## ConnectionBar

Without `status` the bar follows the browser. A browser only knows whether the device has a network, so pass `checkConnection` when your server matters: it returns `true` when the server answers. A break shorter than `offlineDelay` (one second) is not shown. The retry button appears when you pass `onRetry` or `checkConnection` (Angular: also `showRetry`, Web: also `show-retry`).

## ShortcutSheet

`?` opens and closes the list on every keyboard layout, but not while someone types or while another dialog is open. Change it with `hotkey`, or pass `false` to turn it off. Phones have no `?` key, so offer a button too. The search ignores letter case and the form of the apostrophe.

## SessionWarning

Your server ends the session; this part only tells people about it. Open it with `remainingSeconds`, and pass a new value when the server gives more time. The countdown follows the clock, so it is right after a computer slept.

- `onExtend` asks the server for more time. If the answer is late, the session gets up to ten more seconds before `onExpire`.
- The warning opens over any other dialog, and dialogs in the queue wait for it.
- Escape does not close it. Close it by setting `open` to `false`.

## CookieConsent

Accept and reject are one press each and look the same. Optional categories start switched off. With `storageKey` the choice is kept in `localStorage`, and the window asks again when you add a category.

```ts
import { readCookieConsent } from '@umstack/core'

if (readCookieConsent('cookie-choice')?.analytics) startAnalytics()
```

Load optional scripts only after this check. To change the choice later, set `open` from a “Cookie settings” link. The component does not decide which law applies to you: check your texts and categories with a lawyer.

## NotificationCenter

Pass messages as `items`. When you handle `onMarkRead`, `onMarkAllRead` or `onDismiss`, change `items` yourself; without a handler the part remembers the change until the page closes. Web and Angular always leave `items` to you. Messages that arrive close together are announced once. Format times yourself in `timestamp`, and give the exact time in `dateTime`.

## SwipeActions and PullToRefresh

A gesture is never the only way. Swipe actions are also in a menu behind a button; name it after the row with `menuLabel`, such as “Actions for Invoice 12”. The refresh button is always visible for a mouse and appears on keyboard focus; `showRefreshButton` shows it on touch screens too.

Swipes follow the reading direction and leave vertical scrolling to the browser. A pull works only when the list and the page are at the top. Neither reacts to a mouse, which selects text instead.
