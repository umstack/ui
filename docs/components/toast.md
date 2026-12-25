# Toast

Available from `@umstack/react/toast`, `@umstack/vue/toast`, `@umstack/svelte/toast`, `@umstack/solid/toast`, `@umstack/angular/toast`, `@umstack/remix/toast`, `@umstack/web/toast`, and the main package exports. Styles are available at `@umstack/core/css/toast`. Import `@umstack/web` to register `um-toast`, `um-toast-region`, and `um-toaster`.

## Web Components

```html
<um-toast-region placement="top-right" label="Notifications"></um-toast-region>
```

```ts
import type { UmToastRegion } from '@umstack/web'

const region = document.querySelector<UmToastRegion>('um-toast-region')!
const toast = region.addToast({
  title: 'Saved',
  description: 'Your changes are safe.',
  color: 'success',
  duration: 5000,
})
```

`addToast(options)` accepts `title`, `description`, `color`, `variant`, `duration`, and `closeable`, and returns the created `UmToast`. Added toasts are closeable by default. Declarative `<um-toast title="Saved" closeable duration="5000">` uses the same behavior; the `closeable` attribute controls its close button. Region contents and toasts persist across reconnects, and toasts appended to the region host are adopted into its positioned wrapper.

A close button or timeout dispatches a cancelable, bubbling `um-dismiss` event with `{ reason: 'close' | 'timeout' }`. An uncanceled request removes the toast. Use `event.preventDefault()` when the application owns removal or an exit animation. Dismissal stops the current countdown; changing `duration` starts a new one. Calling `toast.dismiss()` requests the same close behavior.

If a close removes the focused toast, focus moves to another toast's close button when available, or back to the element from which focus entered the toast. Close buttons are `type="button"` and do not submit enclosing forms.

### Toast queue (`createToastQueue`, `defaultToastQueue`, `<um-toaster>`)

`<um-toaster>` subscribes to a `@umstack/core` toast queue via its `queue` property (defaulting to `defaultToastQueue`) and accepts `placement` and `label` attributes.

```html
<um-toaster placement="top-right" label="Notifications"></um-toaster>
```

```ts
import '@umstack/web'
import { createToastQueue, type UmToaster } from '@umstack/web'

const appToasts = createToastQueue({ maxVisible: 3 })
const toaster = document.querySelector<UmToaster>('um-toaster')!
toaster.queue = appToasts

appToasts.add({
  title: 'Saved',
  description: 'Your changes are safe.',
  color: 'success',
})
```

String values for `title`, `description`, `icon`, and `action` are always written as text (`textContent`), never parsed as HTML; pass a DOM `Node` when an interactive action element is needed. `<um-toaster>` promotes waiting toasts by `maxVisible`, restarts timers and `.toast-progress` on `timerRevision` changes, pauses timers cleanly across disconnect/reconnect, and restores focus to the next close button or the previously focused element on dismissal.

## Remix

```tsx
import type { Handle } from '@remix-run/component'
import { Toast, ToastRegion } from '@umstack/remix'

export function SaveNotice(handle: Handle) {
  let visible = true
  return () => (
    <ToastRegion setup={{ placement: 'top-right' }}>
      {visible && <Toast setup={{ color: 'success', closeable: true }}
        title="Saved" duration={5000}
        onClose={() => { visible = false; handle.update() }}>
        Your changes are safe.
      </Toast>}
    </ToastRegion>
  )
}
```

Remix calls the current `onClose` callback and leaves removal and focus restoration to the parent. `duration`, `title`, `icon`, `action`, `color`, `variant`, `closeable`, `children`, `class`, and `onClose` are render props (`color`, `variant`, and `closeable` also work in `setup`). `ToastRegion` accepts `placement` and `label` render props, defaulting `label` to `Notifications`.

### Toast queue (`createToastQueue`, `Toaster`, `useToast`)

```tsx
import { on, type Handle } from '@remix-run/component'
import { createToastQueue, Toaster, useToast } from '@umstack/remix'

export const appToasts = createToastQueue({ maxVisible: 3 })

export function SaveButton(handle: Handle) {
  const toast = useToast(handle)
  return () => (
    <button
      type="button"
      mix={on('click', () => {
        void toast.promise(fetch('/api/save', { method: 'POST' }), {
          loading: 'Saving...',
          success: 'Saved',
          error: 'Could not save changes',
        })
      })}
    >
      Save
    </button>
  )
}

export function App() {
  return () => (
    <Toaster queue={appToasts} placement="top-right" label="Notifications">
      <SaveButton />
    </Toaster>
  )
}
```

`<Toaster>` starts from the empty server snapshot for SSR safety, subscribes on the client via `handle.queueTask()`, provides its active queue via Remix context to descendant `useToast(handle)` calls (`useToast()` without arguments returns `defaultToastQueue`, and `useToast(queue)` returns an explicit queue), restarts timers and progress indicators on `timerRevision`, and restores focus to the next close button or previously focused element on dismissal.

## React

Standalone `Toast` and `ToastRegion` run the shared `ToastTimer` / `bindToastTimer` lifecycle whenever `duration > 0` (pausing on hover, focus, and hidden page; restarting on duration change; stopping on unmount; calling `onClose` at most once). Leaving `duration` omitted or `<= 0` keeps a standalone React `Toast` persistent so existing applications do not change. `ToastRegion` sets `role="region"` and accepts `label` (default `Notifications`).

### Toast queue (`createToastQueue`, `Toaster` / `UmToaster`, `useToast` / `injectToast`)

> **Adapter availability:** `Toaster` and `useToast` are available in `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, and `@umstack/solid`; `UmToaster`, `injectToast`, and `provideToastQueue` in `@umstack/angular`; `<um-toaster>` (`UmToaster`, `createToastQueue`, `defaultToastQueue`) in `@umstack/web`. The underlying framework-free `createToastQueue()` store lives in `@umstack/core`.

`createToastQueue({ maxVisible = 5, defaultDuration = 5000 })` creates an external queue usable outside UI components (for example in API clients or routers). Render `<Toaster queue={queue} />` / `<um-toaster [queue]="queue" />` (or omit `queue` to share the default queue with `useToast()` / `injectToast()`). React subscribes via `useSyncExternalStore`; Solid and Angular initialize from `getServerSnapshot()` and subscribe on client render for SSR safety.

```tsx
import { createToastQueue, Toaster, useToast } from '@umstack/react'

export const appToasts = createToastQueue({ maxVisible: 3 })

// Outside React:
export function notifySaved() {
  return appToasts.add({
    title: 'Saved',
    description: 'Your changes are safe.',
    color: 'success',
  })
}

export function SaveButton() {
  const toast = useToast(appToasts)
  return (
    <button
      type="button"
      onClick={() => {
        void toast.promise(fetch('/api/save', { method: 'POST' }), {
          loading: 'Saving...',
          success: 'Saved',
          error: 'Could not save changes',
        })
      }}
    >
      Save
    </button>
  )
}

export function App() {
  return (
    <>
      <SaveButton />
      <Toaster queue={appToasts} placement="top-right" label="Notifications" />
    </>
  )
}
```

- `add({ title, description, icon, action, color, variant, duration, closeable, onClose })` returns a string `id`. Queued toasts default to `duration: 5000` and `closeable: true`. Items beyond `maxVisible` wait in FIFO order and promote as visible toasts dismiss.
- `update(id, patch)` updates a visible or waiting toast in place without changing its position.
- `dismiss(id)` removes a toast and invokes its `onClose` once; `clear()` dismisses all visible and waiting toasts.
- `promise(target, { loading, success, error })` creates one persistent loading toast (`duration: 0`), updates it in place on settlement (`color: 'success'` or `'danger'`, default 5000ms), and returns the original promise without swallowing rejections.
- Closing a focused toast in `<Toaster>` moves focus to the next toast's close button, or restores focus back to the element that held focus before entering the region.

## Solid

Standalone Solid `Toast` and `ToastRegion` run the shared `ToastTimer` / `bindToastTimer` lifecycle whenever `duration > 0` and leave an omitted or `<= 0` `duration` persistent. `<Toaster>` and `useToast()` work identically to React:

```tsx
import { createToastQueue, Toaster, useToast } from '@umstack/solid'

export const appToasts = createToastQueue({ maxVisible: 3 })

export function SaveButton() {
  const toast = useToast(appToasts)
  return (
    <button type="button" onClick={() => toast.add({ title: 'Saved', color: 'success' })}>
      Save
    </button>
  )
}

export function App() {
  return (
    <>
      <SaveButton />
      <Toaster queue={appToasts} placement="top-right" label="Notifications" />
    </>
  )
}
```

## Angular

Standalone Angular `UmToast` and `UmToastRegion` run the shared `ToastTimer` / `bindToastTimer` lifecycle whenever `duration > 0` and leave an omitted or `<= 0` `duration` persistent. `UmToaster`, `createToastQueue`, `injectToast`, and `provideToastQueue` expose the same queue lifecycle with Angular DI:

```ts
import { Component } from '@angular/core'
import { createToastQueue, injectToast, UmToaster } from '@umstack/angular'

export const appToasts = createToastQueue({ maxVisible: 3 })

@Component({
  selector: 'app-save-notice',
  standalone: true,
  imports: [UmToaster],
  template: `
    <button type="button" (click)="toast.add({ title: 'Saved', color: 'success' })">Save</button>
    <um-toaster [queue]="queue" placement="top-right" label="Notifications" />
  `,
})
export class SaveNotice {
  readonly queue = appToasts
  readonly toast = injectToast(appToasts)
}
```

## Vue

```vue
<script setup lang="ts">
import { Button, Toaster, createToastQueue, useToast } from '@umstack/vue'

const appToasts = createToastQueue({ maxVisible: 3 })
const toast = useToast(appToasts)
</script>

<template>
  <Button @click="toast.add({ title: 'Saved', color: 'success' })">Save</Button>
  <Toaster :queue="appToasts" placement="top-right" label="Notifications" />
</template>
```

`<Toaster>` starts from the empty server snapshot for hydration safety, subscribes on mount, provides its queue to descendant `useToast()` calls, supports strings, VNodes, or reactive render functions as toast content, and manages focus restoration on dismissal.

## Svelte

```svelte
<script lang="ts">
  import { Button, Toaster, createToastQueue, useToast } from '@umstack/svelte'

  const appToasts = createToastQueue({ maxVisible: 3 })
  const toast = useToast(appToasts)
</script>

<Button onclick={() => toast.add({ title: 'Saved', color: 'success' })}>Save</Button>
<Toaster queue={appToasts} placement="top-right" label="Notifications" />
```

`<Toaster>` starts from the empty server snapshot for hydration safety, subscribes in a client `$effect`, provides its queue via Svelte context to descendant `useToast()` calls, accepts strings or Svelte 5 `Snippet`s as toast content, and manages focus restoration on dismissal.

## Timing and presentation

Web and Remix `Toast` default to 5000 milliseconds; standalone React, Solid, and Angular `Toast` keep an omitted `duration` persistent, while `createToastQueue()` defaults queued items to 5000 milliseconds. Zero, negative, or non-finite durations disable automatic dismissal. Pointer hover, keyboard focus, and hidden documents pause the countdown independently. Clearing one reason does not resume while another is active. Web Component disconnection also pauses, and reconnection resumes remaining time. Remix, React, Solid, and Angular disposal stops the countdown and removes listeners. Changing duration restarts the countdown while retaining active pause reasons.

The progress indicator follows the timeout and pauses with it. Regions support `top-right`, `top-left`, `top-center`, `bottom-right`, `bottom-left`, and `bottom-center`; the default is `bottom-right`. In right-to-left content, `left` and `right` swap sides. `label` names the region. Web and Remix regions use a manual native popover in the browser's top layer so ancestor stacking contexts cannot put page headers over the notifications. Toast content uses the existing alert semantics.

## Verification boundary

The playground demonstrates timed and persistent notifications. Unit and Chromium tests cover insertion, current callbacks, duration changes, independent pause reasons, removal, cancellation, cleanup, and keyboard focus. Queue adoption in the other adapters, exit transitions, and the broader HeroUI toast surface remain part of the parity backlog.
