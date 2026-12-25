<script lang="ts">
  import { untrack } from 'svelte'
  import {
    ConfirmPopover,
    ConnectionBar,
    CookieConsent,
    NotificationCenter,
    PullToRefresh,
    SelectionBar,
    SessionWarning,
    ShortcutSheet,
    SwipeActions,
    UnsavedChangesBar,
    type ConfirmPopoverProps,
    type ConnectionBarProps,
    type CookieConsentProps,
    type NotificationCenterProps,
    type PullToRefreshProps,
    type SelectionBarProps,
    type SessionWarningProps,
    type ShortcutSheetProps,
    type SwipeActionsProps,
    type UnsavedChangesBarProps,
  } from '../src/index.js'

  let { kind, initial }: { kind: string; initial: unknown } = $props()
  let current = $state.raw<unknown>(untrack(() => initial))

  export function update(next: unknown) {
    current = next
  }
</script>

{#if kind === 'confirmPopover'}
  <ConfirmPopover {...(current as ConfirmPopoverProps)}><button type="button">Delete</button></ConfirmPopover>
{:else if kind === 'selectionBar'}
  <SelectionBar {...(current as SelectionBarProps)} />
{:else if kind === 'unsavedChangesBar'}
  <UnsavedChangesBar {...(current as UnsavedChangesBarProps)} />
{:else if kind === 'connectionBar'}
  <ConnectionBar {...(current as ConnectionBarProps)} />
{:else if kind === 'shortcutSheet'}
  <ShortcutSheet {...(current as ShortcutSheetProps)} />
{:else if kind === 'sessionWarning'}
  <SessionWarning {...(current as SessionWarningProps)} />
{:else if kind === 'cookieConsent'}
  <CookieConsent {...(current as CookieConsentProps)} />
{:else if kind === 'notificationCenter'}
  <NotificationCenter {...(current as NotificationCenterProps)} />
{:else if kind === 'swipeActions'}
  <SwipeActions {...(current as SwipeActionsProps)}><span>Row</span></SwipeActions>
{:else if kind === 'pullToRefresh'}
  <PullToRefresh {...(current as PullToRefreshProps)}><p>Items</p></PullToRefresh>
{/if}
