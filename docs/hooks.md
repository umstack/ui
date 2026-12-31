# Hooks

Use these hooks for stateful interaction, browser observers, accessibility announcements, and media queries. Shared behavior lives in `@umstack/core` primitives; framework packages bind those primitives to their own lifecycle and release listeners, timers, observers, and live regions on unmount.

- **Naming:** React, Remix, Solid, Vue, and Svelte export `use*` hooks. Angular exports `inject*` functions that must be called in an injection context (such as a component field initializer) and return signals. Remix hooks take the component `handle` as their first argument and are called during setup; read returned accessors in the render closure.
- **SSR safety:** Every hook is safe to call during server rendering; browser listeners, `ResizeObserver`, `matchMedia`, and live regions only attach on the client.
- **Latest callbacks:** Listeners always invoke the latest callback without resubscribing.
- **Targets that come and go:** Hooks follow an element that is mounted later, removed, or replaced. In Remix, give an element with a hook `mix` a `key` when it is rendered conditionally. Without a key, Remix can reuse a neighbour of the same type, and the hook stays on that neighbour.

| Purpose | Core primitive | Hook (`use*` / Angular `inject*`) |
| --- | --- | --- |
| Open/close state | — | `useDisclosure` / `injectDisclosure` |
| Clipboard copy with status reset | `CopyController` | `useCopy` / `injectCopy` |
| Debounced values | `Debouncer` | `useDebouncedValue` / `injectDebouncedValue` |
| Keyboard shortcuts | `bindHotkey` | `useHotkey` / `injectHotkey` |
| Outside pointer presses | `observeInteractOutside` | `useInteractOutside` / `injectInteractOutside` |
| Border-box size measurement | `observeElementSize` | `useElementSize` / `injectElementSize` |
| Screen-reader announcements | `Announcer` | `useAnnouncer` / `injectAnnouncer` |
| Media queries & reduced motion | `createMediaQuery` | `useMediaQuery`, `useReducedMotion` / `injectMediaQuery`, `injectReducedMotion` |
| Stored preferences | `createStoredPreference` | `useStoredPreference` (React, Remix, Vue, Svelte, Solid) / `injectStoredPreference` (Angular) |
| Unsaved form leave guard | `UnsavedChangesController` / `createUnsavedChanges` | `useUnsavedChanges` / `injectUnsavedChanges` |
| Versioned form drafts | `FormDraftController` / `createFormDraft` | `useFormDraft` / `injectFormDraft` |
| Single-flight async action | `AsyncActionController` / `createAsyncAction` | `useAsyncAction` / `injectAsyncAction` |
| Delayed minimum-duration spinner | `DelayedLoadingController` / `createDelayedLoading` | `useDelayedLoading` / `injectDelayedLoading` |
| Undo and redo history | `UndoRedoController` / `createUndoRedo` | `useUndoRedo` / `injectUndoRedo` |
| Table sort/filter/page in URL | `TableUrlStateController` / `createTableUrlState` | `useTableUrlState` / `injectTableUrlState` |
| Connection speed & offline status | `NetworkStatusController` / `createNetworkStatus` | `useNetworkStatus` / `injectNetworkStatus` |
| Element visibility on screen | `InViewportController` / `observeInViewport` | `useInViewport` / `injectInViewport` |
| Scroll position and direction | `ScrollPositionController` / `observeScrollPosition` | `useScrollPosition` / `injectScrollPosition` |
| Full-screen mode | `FullscreenController` / `createFullscreen` | `useFullscreen` / `injectFullscreen` |
| Tab hidden or visible | `PageVisibilityController` / `observePageVisibility` | `usePageVisibility` / `injectPageVisibility` |
| User idle detection | `IdleController` / `createIdle` | `useIdle` / `injectIdle` |
| Sleep-resilient wall-clock countdown | `CountdownTimerController` / `createCountdownTimer` | `useCountdown` / `injectCountdown` |
| Shared state across browser tabs | `CrossTabStateController` / `createCrossTabState` | `useCrossTabState` / `injectCrossTabState` |
| System share menu with copy fallback | `ShareController` / `createShare` | `useShare` / `injectShare` |
| Print one section of a page | `PrintSectionController` / `printElement` | `usePrintSection` / `injectPrintSection` |
| Throttled callback (leading/trailing) | `Throttler` / `createThrottle` | `useThrottledCallback` / `injectThrottledCallback` |
| Auto-revoked object URL previews | `ObjectUrlController` / `ObjectUrlPool` | `useObjectUrl` / `injectObjectUrl` |
| Speak text aloud with language voices | `SpeechSynthesisController` / `createSpeechSynthesis` | `useSpeechSynthesis` / `injectSpeechSynthesis` |
| Privacy-gated speech dictation | `DictationController` / `createDictation` | `useDictation` / `injectDictation` |
| Multi-row Shift-range selection | `RowSelection` | `useRowSelection` / `injectRowSelection` |
| Roving focus (single Tab stop) | `observeRovingFocus` | `useRovingFocus` / `injectRovingFocus` |
| Non-modal focus trap | `trapFocus` | `useFocusTrap` / `injectFocusTrap` |
| Stacked page scroll lock | `lockScroll` | `useScrollLock` / `injectScrollLock` |
| Visual viewport & mobile keyboard | `observeVisualViewport` | `useVisualViewport` / `injectVisualViewport` |
| Long press (pointer & keyboard) | `observeLongPress` | `useLongPress` / `injectLongPress` |
| Scroll-safe swipe direction | `observeSwipe` | `useSwipe` / `injectSwipe` |
| Accessible pointer & keyboard drag | `observeDrag` | `useDrag` / `injectDrag` |
| Page-wide file drop | `observePageDrop` | `usePageDrop` / `injectPageDrop` |
| Clipboard image paste | `observePasteImage` | `usePasteImage` / `injectPasteImage` |
| Closing animation presence | `PresenceController` | `usePresence` / `injectPresence` |

---

## State and clipboard

### Disclosure (`useDisclosure` / `injectDisclosure`)

Manages open/closed state with `{ isOpen, open, close, toggle, setOpen }`. Accepts `{ defaultOpen?: boolean, onOpenChange?: (open: boolean) => void }`.

#### React

```tsx
import { useDisclosure } from '@umstack/react'

export function DetailsToggle() {
  const { isOpen, toggle } = useDisclosure({ defaultOpen: false })
  return <button type="button" aria-expanded={isOpen} onClick={toggle}>{isOpen ? 'Hide' : 'Show'}</button>
}
```

#### Remix

```tsx
import { on, type Handle } from '@remix-run/component'
import { useDisclosure } from '@umstack/remix'

export function DetailsToggle(handle: Handle) {
  const { isOpen, toggle } = useDisclosure(handle)
  return () => (
    <button type="button" aria-expanded={isOpen()} mix={on('click', toggle)}>
      {isOpen() ? 'Hide' : 'Show'}
    </button>
  )
}
```

#### Solid

```tsx
import { useDisclosure } from '@umstack/solid'

export function DetailsToggle() {
  const { isOpen, toggle } = useDisclosure()
  return <button type="button" aria-expanded={isOpen()} onClick={toggle}>{isOpen() ? 'Hide' : 'Show'}</button>
}
```

#### Vue

```vue
<script setup lang="ts">
import { useDisclosure } from '@umstack/vue'

const { isOpen, toggle } = useDisclosure()
</script>

<template>
  <button type="button" :aria-expanded="isOpen" @click="toggle">{{ isOpen ? 'Hide' : 'Show' }}</button>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useDisclosure } from '@umstack/svelte'

  const disclosure = useDisclosure()
</script>

<button type="button" aria-expanded={$disclosure} onclick={disclosure.toggle}>
  {$disclosure ? 'Hide' : 'Show'}
</button>
```

The returned object is a readable Svelte store (`$disclosure`) and also exposes `disclosure.isOpen`.

#### Angular

```ts
import { Component } from '@angular/core'
import { injectDisclosure } from '@umstack/angular'

@Component({
  selector: 'app-details-toggle',
  template: '<button type="button" [attr.aria-expanded]="disclosure.isOpen()" (click)="disclosure.toggle()">{{ disclosure.isOpen() ? "Hide" : "Show" }}</button>',
})
export class DetailsToggle {
  readonly disclosure = injectDisclosure()
}
```

### Clipboard copy (`useCopy` / `injectCopy`)

Wraps `CopyController` to copy text and expose `CopyState` (`'idle' | 'pending' | 'copied' | 'error'`) with automatic reset (`resetDelay` defaults to `2000` ms), `disabled`, `onCopy`, and `onCopyError`.

#### Web Components and vanilla JavaScript

```ts
import { CopyController } from '@umstack/core'

export function bindCopy(button: HTMLButtonElement, text: () => string) {
  const controller = new CopyController({
    text,
    disabled: () => button.disabled,
    onStateChange: state => { button.textContent = state === 'copied' ? 'Copied' : 'Copy' },
  })
  const onClick = () => controller.copy()
  button.addEventListener('click', onClick)
  return () => {
    button.removeEventListener('click', onClick)
    controller.dispose()
  }
}
```

#### React

```tsx
import { useCopy } from '@umstack/react'

export function InviteCopy({ code }: { code: string }) {
  const { state, copy } = useCopy(code, { resetDelay: 2000 })
  return <button type="button" onClick={copy}>{state === 'copied' ? 'Copied' : 'Copy code'}</button>
}
```

#### Remix

```tsx
import { on, type Handle } from '@remix-run/component'
import { useCopy } from '@umstack/remix'

export function InviteCopy(handle: Handle<{ code: string }>) {
  const { state, copy } = useCopy(handle, () => handle.props.code)
  return () => (
    <button type="button" mix={on('click', copy)}>
      {state() === 'copied' ? 'Copied' : 'Copy code'}
    </button>
  )
}
```

#### Solid

```tsx
import { useCopy } from '@umstack/solid'

export function InviteCopy(props: { code: string }) {
  const { state, copy } = useCopy(() => props.code)
  return <button type="button" onClick={copy}>{state() === 'copied' ? 'Copied' : 'Copy code'}</button>
}
```

#### Vue

```vue
<script setup lang="ts">
import { useCopy } from '@umstack/vue'

const props = defineProps<{ code: string }>()
const { state, copy } = useCopy(() => props.code)
</script>

<template>
  <button type="button" @click="copy">{{ state === 'copied' ? 'Copied' : 'Copy code' }}</button>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useCopy } from '@umstack/svelte'

  let { code }: { code: string } = $props()
  const clipboard = useCopy(() => code)
</script>

<button type="button" onclick={clipboard.copy}>{$clipboard === 'copied' ? 'Copied' : 'Copy code'}</button>
```

#### Angular

```ts
import { Component, input } from '@angular/core'
import { injectCopy } from '@umstack/angular'

@Component({
  selector: 'app-invite-copy',
  template: '<button type="button" (click)="clipboard.copy()">{{ clipboard.state() === "copied" ? "Copied" : "Copy code" }}</button>',
})
export class InviteCopy {
  readonly code = input.required<string>()
  readonly clipboard = injectCopy(this.code)
}
```

### Debounced value (`useDebouncedValue` / `injectDebouncedValue`)

Wraps `Debouncer` and publishes only the latest value after updates pause for `delay` ms. `delay` defaults to `300` ms.

#### Web Components and vanilla JavaScript

```ts
import { Debouncer } from '@umstack/core'

export function bindDebouncedSearch(input: HTMLInputElement, onSearch: (query: string) => void) {
  const debouncer = new Debouncer<string>(() => 200, onSearch)
  const onInput = () => debouncer.push(input.value)
  input.addEventListener('input', onInput)
  return () => {
    input.removeEventListener('input', onInput)
    debouncer.cancel()
  }
}
```

#### React

```tsx
import { useState } from 'react'
import { useDebouncedValue } from '@umstack/react'

export function CourseFilter() {
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query, 200)
  return (
    <>
      <input value={query} onChange={event => setQuery(event.target.value)} />
      <output>{debounced}</output>
    </>
  )
}
```

#### Remix

```tsx
import { on, type Handle } from '@remix-run/component'
import { useDebouncedValue } from '@umstack/remix'

export function CourseFilter(handle: Handle) {
  let query = ''
  const debounced = useDebouncedValue(handle, () => query, 200)
  return () => (
    <>
      <input value={query} mix={on('input', event => { query = event.currentTarget.value; handle.update() })} />
      <output>{debounced()}</output>
    </>
  )
}
```

#### Solid

```tsx
import { createSignal } from 'solid-js'
import { useDebouncedValue } from '@umstack/solid'

export function CourseFilter() {
  const [query, setQuery] = createSignal('')
  const debounced = useDebouncedValue(query, 200)
  return (
    <>
      <input value={query()} onInput={event => setQuery(event.currentTarget.value)} />
      <output>{debounced()}</output>
    </>
  )
}
```

#### Vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useDebouncedValue } from '@umstack/vue'

const query = ref('')
const debounced = useDebouncedValue(query, 200)
</script>

<template>
  <input v-model="query" />
  <output>{{ debounced }}</output>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useDebouncedValue } from '@umstack/svelte'

  let query = $state('')
  const debounced = useDebouncedValue(() => query, 200)
</script>

<input bind:value={query} />
<output>{$debounced}</output>
```

#### Angular

```ts
import { Component, signal } from '@angular/core'
import { injectDebouncedValue } from '@umstack/angular'

@Component({
  selector: 'app-course-filter',
  template: '<input [value]="query()" (input)="query.set($any($event.target).value)" /><output>{{ debounced() }}</output>',
})
export class CourseFilter {
  readonly query = signal('')
  readonly debounced = injectDebouncedValue(this.query, 200)
}
```

---

## Keyboard and pointer interaction

### Keyboard shortcuts (`useHotkey` / `injectHotkey`)

Wraps `bindHotkey` for combinations such as `mod+k`, `shift+enter`, `escape`, or `?`. `mod` maps to Command on Apple platforms and Control elsewhere. When a non-Latin keyboard layout (such as Ukrainian) produces a non-ASCII letter, `bindHotkey` falls back to the physical key code so `mod+k` keeps working. Single keys ignore editable fields unless `allowInInput` is set; modifier shortcuts and `escape` always fire. Options: `target`, `disabled`, `preventDefault` (defaults to `true`), `allowInInput`.

#### Web Components and vanilla JavaScript

```ts
import { bindHotkey } from '@umstack/core'

export function mountCommandShortcut(openPalette: () => void) {
  return bindHotkey('mod+k', () => openPalette())
}
```

#### React

```tsx
import { useDisclosure, useHotkey } from '@umstack/react'

export function CommandLauncher() {
  const { isOpen, open } = useDisclosure()
  useHotkey('mod+k', () => open())
  return <output>{isOpen ? 'Palette open' : 'Press Mod+K'}</output>
}
```

#### Remix

```tsx
import type { Handle } from '@remix-run/component'
import { useDisclosure, useHotkey } from '@umstack/remix'

export function CommandLauncher(handle: Handle) {
  const { isOpen, open } = useDisclosure(handle)
  useHotkey(handle, 'mod+k', () => open())
  return () => <output>{isOpen() ? 'Palette open' : 'Press Mod+K'}</output>
}
```

#### Solid

```tsx
import { useDisclosure, useHotkey } from '@umstack/solid'

export function CommandLauncher() {
  const { isOpen, open } = useDisclosure()
  useHotkey('mod+k', () => open())
  return <output>{isOpen() ? 'Palette open' : 'Press Mod+K'}</output>
}
```

#### Vue

```vue
<script setup lang="ts">
import { useDisclosure, useHotkey } from '@umstack/vue'

const { isOpen, open } = useDisclosure()
useHotkey('mod+k', () => open())
</script>

<template>
  <output>{{ isOpen ? 'Palette open' : 'Press Mod+K' }}</output>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useDisclosure, useHotkey } from '@umstack/svelte'

  const palette = useDisclosure()
  useHotkey('mod+k', () => palette.open())
</script>

<output>{$palette ? 'Palette open' : 'Press Mod+K'}</output>
```

#### Angular

```ts
import { Component } from '@angular/core'
import { injectDisclosure, injectHotkey } from '@umstack/angular'

@Component({
  selector: 'app-command-launcher',
  template: '<output>{{ palette.isOpen() ? "Palette open" : "Press Mod+K" }}</output>',
})
export class CommandLauncher {
  readonly palette = injectDisclosure()
  constructor() {
    injectHotkey('mod+k', () => this.palette.open())
  }
}
```

### Outside press detection (`useInteractOutside` / `injectInteractOutside`)

Wraps `observeInteractOutside`. Reports a completed pointer press (`pointerdown` followed by `pointerup`) outside every given element, ignoring touch scrolls and presses that start or end inside. Pass both the panel and its toggle button so clicking the trigger can still toggle cleanly. Accepts `{ disabled?: boolean }`.

#### Web Components and vanilla JavaScript

```ts
import { observeInteractOutside } from '@umstack/core'

export function dismissOnOutsidePress(panel: HTMLElement, trigger: HTMLElement, close: () => void) {
  return observeInteractOutside(() => [panel, trigger], () => close())
}
```

#### React

```tsx
import { useRef } from 'react'
import { useDisclosure, useInteractOutside } from '@umstack/react'

export function QuickPanel() {
  const { isOpen, toggle, close } = useDisclosure()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useInteractOutside([panelRef, triggerRef], close, { disabled: !isOpen })
  return (
    <>
      <button ref={triggerRef} type="button" onClick={toggle}>Filters</button>
      <div ref={panelRef} hidden={!isOpen}>Panel content</div>
    </>
  )
}
```

#### Remix

```tsx
import { on, ref, type Handle } from '@remix-run/component'
import { useDisclosure, useInteractOutside } from '@umstack/remix'

export function QuickPanel(handle: Handle) {
  const { isOpen, toggle, close } = useDisclosure(handle)
  let trigger: HTMLButtonElement | null = null
  let panel: HTMLDivElement | null = null
  useInteractOutside(handle, () => [panel, trigger], close, { disabled: () => !isOpen() })
  return () => (
    <>
      <button type="button" mix={[ref(node => { trigger = node }), on('click', toggle)]}>Filters</button>
      <div hidden={!isOpen()} mix={ref(node => { panel = node })}>Panel content</div>
    </>
  )
}
```

#### Solid

```tsx
import { useDisclosure, useInteractOutside } from '@umstack/solid'

export function QuickPanel() {
  const { isOpen, toggle, close } = useDisclosure()
  let trigger: HTMLButtonElement | undefined
  let panel: HTMLDivElement | undefined
  useInteractOutside(() => [panel, trigger], close, { disabled: () => !isOpen() })
  return (
    <>
      <button ref={trigger} type="button" onClick={toggle}>Filters</button>
      <div ref={panel} hidden={!isOpen()}>Panel content</div>
    </>
  )
}
```

#### Vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useDisclosure, useInteractOutside } from '@umstack/vue'

const { isOpen, toggle, close } = useDisclosure()
const triggerRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLDivElement | null>(null)
useInteractOutside([panelRef, triggerRef], close, { disabled: () => !isOpen.value })
</script>

<template>
  <button ref="triggerRef" type="button" @click="toggle">Filters</button>
  <div ref="panelRef" :hidden="!isOpen">Panel content</div>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useDisclosure, useInteractOutside } from '@umstack/svelte'

  const panelState = useDisclosure()
  let trigger: HTMLButtonElement | undefined
  let panel: HTMLDivElement | undefined
  useInteractOutside(() => [panel, trigger], panelState.close, { disabled: () => !$panelState })
</script>

<button bind:this={trigger} type="button" onclick={panelState.toggle}>Filters</button>
<div bind:this={panel} hidden={!$panelState}>Panel content</div>
```

#### Angular

```ts
import { Component, ElementRef, viewChild } from '@angular/core'
import { injectDisclosure, injectInteractOutside } from '@umstack/angular'

@Component({
  selector: 'app-quick-panel',
  template: `
    <button #trigger type="button" (click)="panelState.toggle()">Filters</button>
    <div #panel [hidden]="!panelState.isOpen()">Panel content</div>
  `,
})
export class QuickPanel {
  readonly panelState = injectDisclosure()
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger')
  private readonly panel = viewChild<ElementRef<HTMLDivElement>>('panel')

  constructor() {
    injectInteractOutside([this.panel, this.trigger], () => this.panelState.close(), {
      disabled: () => !this.panelState.isOpen(),
    })
  }
}
```

---

## Layout measurement and announcements

### Element size (`useElementSize` / `injectElementSize`)

Wraps `observeElementSize` (`ResizeObserver` on the element's border box), starting at `{ width: 0, height: 0 }` before the first measurement and disconnecting on unmount.

#### Web Components and vanilla JavaScript

```ts
import { observeElementSize } from '@umstack/core'

export function trackBoxSize(box: HTMLElement, output: HTMLOutputElement) {
  return observeElementSize(box, ({ width, height }) => {
    output.value = `${Math.round(width)}x${Math.round(height)}`
  })
}
```

#### React

```tsx
import { useElementSize } from '@umstack/react'

export function MeasuredCard() {
  const { ref, width, height } = useElementSize<HTMLDivElement>()
  return <div ref={ref}>{width}x{height}</div>
}
```

React returns a callback `ref` along with `width` and `height`.

#### Remix

```tsx
import type { Handle } from '@remix-run/component'
import { useElementSize } from '@umstack/remix'

export function MeasuredCard(handle: Handle) {
  const { size, mix } = useElementSize(handle)
  return () => <div mix={mix}>{size().width}x{size().height}</div>
}
```

Attach `mix={mix}` to the element or pass an element/accessor as the second argument.

#### Solid

```tsx
import { useElementSize } from '@umstack/solid'

export function MeasuredCard() {
  let box: HTMLDivElement | undefined
  const size = useElementSize(() => box)
  return <div ref={box}>{size().width}x{size().height}</div>
}
```

#### Vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useElementSize } from '@umstack/vue'

const box = ref<HTMLDivElement | null>(null)
const { width, height } = useElementSize(box)
</script>

<template>
  <div ref="box">{{ width }}x{{ height }}</div>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useElementSize } from '@umstack/svelte'

  const size = useElementSize()
</script>

<div {@attach size.attach}>{$size.width}x{$size.height}</div>
```

You can also pass a target getter (`useElementSize(() => box)`) instead of `{@attach size.attach}`.

#### Angular

```ts
import { Component, ElementRef, viewChild } from '@angular/core'
import { injectElementSize } from '@umstack/angular'

@Component({
  selector: 'app-measured-card',
  template: '<div #box>{{ size().width }}x{{ size().height }}</div>',
})
export class MeasuredCard {
  private readonly box = viewChild<ElementRef<HTMLDivElement>>('box')
  readonly size = injectElementSize(this.box)
}
```

### Live-region announcements (`useAnnouncer` / `injectAnnouncer`)

Wraps `Announcer` to announce `'polite'` (default, `role="status"`) or `'assertive'` (`role="alert"`) messages to screen readers. When focus is inside an open modal `<dialog>`, `Announcer` moves its live region into that dialog so it is not made inert. Live regions are removed on unmount.

Pass `{ minInterval: 1000 }` when messages can follow each other quickly, such as result counts while a person types. At most one message a second is then spoken, and the last one is never lost. `announce(message, politeness, { immediate: true })` skips the wait. `assertiveMinInterval` does the same for `'assertive'` messages. The options are read once.

#### Web Components and vanilla JavaScript

```ts
import { Announcer } from '@umstack/core'

export function bindSaveAnnouncement(button: HTMLButtonElement) {
  const announcer = new Announcer()
  const onClick = () => announcer.announce('Saved', 'polite')
  button.addEventListener('click', onClick)
  return () => {
    button.removeEventListener('click', onClick)
    announcer.dispose()
  }
}
```

#### React

```tsx
import { useEffect } from 'react'
import { useAnnouncer } from '@umstack/react'

export function SaveAction() {
  const { announce } = useAnnouncer()
  return <button type="button" onClick={() => announce('Saved')}>Save</button>
}

export function ResultCount({ count }: { count: number }) {
  const { announce } = useAnnouncer({ minInterval: 1000 })
  useEffect(() => { announce(`${count} results`) }, [announce, count])
  return null
}
```

#### Remix

```tsx
import { on, type Handle } from '@remix-run/component'
import { useAnnouncer } from '@umstack/remix'

export function SaveAction(handle: Handle) {
  const { announce } = useAnnouncer(handle)
  return () => <button type="button" mix={on('click', () => announce('Saved'))}>Save</button>
}
```

#### Solid

```tsx
import { useAnnouncer } from '@umstack/solid'

export function SaveAction() {
  const { announce } = useAnnouncer()
  return <button type="button" onClick={() => announce('Saved')}>Save</button>
}
```

#### Vue

```vue
<script setup lang="ts">
import { useAnnouncer } from '@umstack/vue'

const { announce } = useAnnouncer()
</script>

<template>
  <button type="button" @click="announce('Saved')">Save</button>
</template>
```

#### Svelte

```svelte
<script lang="ts">
  import { useAnnouncer } from '@umstack/svelte'

  const { announce } = useAnnouncer()
</script>

<button type="button" onclick={() => announce('Saved')}>Save</button>
```

#### Angular

```ts
import { Component } from '@angular/core'
import { injectAnnouncer } from '@umstack/angular'

@Component({
  selector: 'app-save-action',
  template: '<button type="button" (click)="announcer.announce(\'Saved\')">Save</button>',
})
export class SaveAction {
  readonly announcer = injectAnnouncer()
}
```

---

## Media queries and reduced motion

Use these hooks when JavaScript behavior depends on a browser media query. For styling and CSS animations, use `@media` in the stylesheet.

- `useMediaQuery(query, fallback?)` tracks a query such as `(pointer: coarse)` or `(min-width: 48rem)`. The fallback defaults to `false` and is used during server rendering and when `matchMedia` is unavailable. React and Vue also track changes to the query argument.
- `useReducedMotion()` tracks `prefers-reduced-motion: reduce` and defaults to `true` before the browser preference is known. Start optional JavaScript animations only when it returns `false`.
- Framework bindings release their listeners on unmount. The core subscription returns its cleanup function for the caller to use.

### Web Components and vanilla JavaScript

```ts
import { createMediaQuery, reducedMotionQuery } from '@umstack/core'

export function mountMotionStatus(output: HTMLOutputElement) {
  return createMediaQuery(reducedMotionQuery, true).subscribe(reduced => {
    output.value = reduced ? 'Reduced motion' : 'Standard motion'
  })
}
```

`subscribe` reports the current match immediately and on changes. Call the returned function when removing the output. A custom element can run setup in `connectedCallback` and call the cleanup in `disconnectedCallback`. Use `getSnapshot()` for a one-time read.

### React

```tsx
import { useReducedMotion } from '@umstack/react'

export function MotionStatus() {
  const reduced = useReducedMotion()
  return <output>{reduced ? 'Reduced motion' : 'Standard motion'}</output>
}
```

### Remix

```tsx
import type { Handle } from '@remix-run/component'
import { useReducedMotion } from '@umstack/remix'

export function MotionStatus(handle: Handle) {
  const reduced = useReducedMotion(handle)
  return () => <output>{reduced() ? 'Reduced motion' : 'Standard motion'}</output>
}
```

Pass the handle as the first argument to `useMediaQuery(handle, query, fallback?)` as well. Call the hook in setup and read the returned accessor in the render closure.

### Solid

```tsx
import { useReducedMotion } from '@umstack/solid'

export function MotionStatus() {
  const reduced = useReducedMotion()
  return <output>{reduced() ? 'Reduced motion' : 'Standard motion'}</output>
}
```

### Vue

```vue
<script setup lang="ts">
import { useReducedMotion } from '@umstack/vue'

const reduced = useReducedMotion()
</script>

<template>
  <output>{{ reduced ? 'Reduced motion' : 'Standard motion' }}</output>
</template>
```

Read the ref as `reduced.value` from script code.

### Svelte

```svelte
<script lang="ts">
  import { useReducedMotion } from '@umstack/svelte'

  const reduced = useReducedMotion()
</script>

<output>{$reduced ? 'Reduced motion' : 'Standard motion'}</output>
```

### Angular

```ts
import { Component } from '@angular/core'
import { injectReducedMotion } from '@umstack/angular'

@Component({
  selector: 'app-motion-status',
  template: '<output>{{ reduced() ? "Reduced motion" : "Standard motion" }}</output>',
})
export class MotionStatus {
  readonly reduced = injectReducedMotion()
}
```

Call `injectMediaQuery(query, fallback?)` or `injectReducedMotion()` in an Angular injection context, such as a component field initializer.

---

## Stored preferences (`useStoredPreference` / `injectStoredPreference`)

> **Adapter availability:** `useStoredPreference` is available in `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, and `@umstack/solid`; `injectStoredPreference` is available in `@umstack/angular`. `@umstack/web` has no hooks concept: Web Components and vanilla JavaScript applications use the underlying framework-free `createStoredPreference` store from `@umstack/core` directly.

`useStoredPreference(key, { defaultValue, parse?, serialize? })` (and Angular's `injectStoredPreference`) reads and writes a `localStorage`-backed value:

- **Hydration-stable:** server rendering and the initial hydration pass read the server snapshot (`defaultValue`), then reconcile with `localStorage` on the client without mismatch warnings.
- **Synchronized:** updates propagate immediately to all components sharing `key` in the same tab and across browser tabs via `storage` events (including `localStorage.clear()`).
- **Resilient:** tolerates blocked or throwing `localStorage` by falling back to an in-memory store, and falls back to `defaultValue` when stored values are damaged or `parse` throws.
- **Functional updates:** `setValue(previous => next)` reads the latest stored value synchronously, so back-to-back updates compose cleanly.
- **Stable values:** a parsed object keeps its identity until the stored text changes. Changing only `parse` does not re-read the current value.

### Web Components and vanilla JavaScript

```ts
import { createStoredPreference, parseStoredPreference, serializeStoredPreference } from '@umstack/core'

const store = createStoredPreference('sidebar-collapsed')
const stop = store.subscribe(() => {
  const collapsed = parseStoredPreference(store.getSnapshot(), false, raw => raw === 'true')
  document.documentElement.dataset.sidebarCollapsed = String(collapsed)
})
store.set(serializeStoredPreference(true, String))
stop()
```

### React

```tsx
import { useStoredPreference } from '@umstack/react'

export function SidebarToggle() {
  const [collapsed, setCollapsed] = useStoredPreference('sidebar-collapsed', {
    defaultValue: false,
    parse: raw => raw === 'true',
    serialize: value => String(value),
  })
  return (
    <button type="button" onClick={() => setCollapsed(prev => !prev)}>
      {collapsed ? 'Expand' : 'Collapse'}
    </button>
  )
}
```

### Remix

```tsx
import { on, type Handle } from '@remix-run/component'
import { useStoredPreference } from '@umstack/remix'

export function SidebarToggle(handle: Handle) {
  const collapsed = useStoredPreference(handle, 'sidebar-collapsed', {
    defaultValue: false,
    parse: raw => raw === 'true',
    serialize: value => String(value),
  })
  return () => (
    <button type="button" mix={on('click', () => collapsed.setValue(prev => !prev))}>
      {collapsed.value() ? 'Expand' : 'Collapse'}
    </button>
  )
}
```

Call `useStoredPreference(handle, key, options)` during setup (both `key` and `options` accept values or accessors) and read `value()` in the render closure. Parsed objects keep their identity until the stored text changes; `setValue(prev => next)` performs synchronous functional updates and `remove()` clears the stored key. During SSR it renders `defaultValue` without touching `window` or `localStorage`, then reconciles on the client via `handle.queueTask()`.

### Solid

```tsx
import { useStoredPreference } from '@umstack/solid'

export function SidebarToggle() {
  const [collapsed, setCollapsed] = useStoredPreference('sidebar-collapsed', {
    defaultValue: false,
    parse: raw => raw === 'true',
    serialize: value => String(value),
  })
  return (
    <button type="button" onClick={() => setCollapsed(prev => !prev)}>
      {collapsed() ? 'Expand' : 'Collapse'}
    </button>
  )
}
```

### Angular

```ts
import { Component } from '@angular/core'
import { injectStoredPreference } from '@umstack/angular'

@Component({
  selector: 'app-sidebar-toggle',
  template: '<button type="button" (click)="collapsed.set(!collapsed.value())">{{ collapsed.value() ? "Expand" : "Collapse" }}</button>',
})
export class SidebarToggle {
  readonly collapsed = injectStoredPreference('sidebar-collapsed', {
    defaultValue: false,
    parse: raw => raw === 'true',
    serialize: value => String(value),
  })
}
```

### Vue

```vue
<script setup lang="ts">
import { useStoredPreference } from '@umstack/vue'

const { value: collapsed, setValue: setCollapsed } = useStoredPreference('sidebar-collapsed', {
  defaultValue: false,
  parse: raw => raw === 'true',
  serialize: value => String(value),
})
</script>

<template>
  <button type="button" @click="setCollapsed(prev => !prev)">
    {{ collapsed ? 'Expand' : 'Collapse' }}
  </button>
</template>
```

`value` is a writable computed ref that keeps parsed object identity until the stored text changes; `setValue(prev => next)` performs synchronous functional updates and `remove()` clears the stored key.

### Svelte

```svelte
<script lang="ts">
  import { useStoredPreference } from '@umstack/svelte'

  const collapsed = useStoredPreference('sidebar-collapsed', {
    defaultValue: false,
    parse: raw => raw === 'true',
    serialize: value => String(value),
  })
</script>

<button type="button" onclick={() => collapsed.update(prev => !prev)}>
  {$collapsed ? 'Expand' : 'Collapse'}
</button>
```

The returned object implements Svelte's writable store contract (`$collapsed`, `set`, `update`, `remove`) and exposes a reactive `.value` property backed by `$state.raw` so parsed objects preserve identity until the stored text changes.

---

## Form workflows and async state

Every hook below is safe to call during server rendering and releases listeners, timers, observers, and object URLs on unmount. Each framework adapter exports the matching `use*` hook (Remix takes `handle` as its first argument; Svelte returns readable stores; Vue returns computed refs; Solid returns accessors) and `@umstack/angular` exports the matching `inject*` function returning Angular signals.

- **First render:** the server and the first browser render use the same neutral values (online, tab visible, no draft, table defaults). Real browser values arrive right after the first render, so hydration never disagrees with the server's HTML.
- **Bundle size:** the hooks are independent. An application that imports only one of them does not ship the others.
- **Changing options:** React follows a changed draft `key`, `scope`, or `version`. In the other adapters options are read once, so recreate the component (for example with a `key`) when the signed-in user or the edited record changes.

### Unsaved changes guard (`useUnsavedChanges` / `injectUnsavedChanges`)

Wraps `UnsavedChangesController` (`createUnsavedChanges`). Asks before the page closes only while `dirty` is `true`, and provides `confirmLeave(message?)`, `guardNavigation(navigate, message?)`, and optional `interceptLinks: true` for navigation inside the application.

- **Links:** `interceptLinks` asks before a plain click on a same-origin link. After the person agrees, the same click is repeated, so a client-side router still handles it. Links to `mailto:`, `tel:`, another site, a new tab, a download, or a place on the same page are left alone.
- **Navigation from code:** `router.push()` is not a link click. Wrap it in `guardNavigation()`, or call `confirmLeave()` in the router's own "before leave" hook. That hook is also the only place to catch the browser's Back button inside a single-page application.
- **After saving:** call `markClean()` **before** you navigate away. Otherwise the person is asked about text that is already saved.
- **Browser notes:** browsers show their own text when the page closes. `message` is used only by `confirm` or `window.confirm`.

```ts
// Vanilla / Web Components
import { createUnsavedChanges } from '@umstack/core'

const guard = createUnsavedChanges({ message: 'Leave without saving?', interceptLinks: true })
form.addEventListener('input', () => guard.markDirty())

async function onSaved() {
  guard.markClean()
  await router.push('/courses')
}
cancelButton.addEventListener('click', () => guard.guardNavigation(() => router.push('/courses')))
// Later: guard.dispose()
```

```tsx
// React (Remix: useUnsavedChanges(handle, opts); Angular: injectUnsavedChanges(opts))
import { useUnsavedChanges } from '@umstack/react'

const unsaved = useUnsavedChanges({ message: 'You have unsaved edits.' })
```

### Versioned form drafts (`useFormDraft` / `injectFormDraft`)

Wraps `FormDraftController` (`createFormDraft`) and `extractSafeFormValues` / `sanitizeFormDraft`. Keeps a form that was not sent and offers it later through `hasDraft`, `restore()`, `discard()`, and `clear()`.

- **Never stored:** password and file inputs, `File`/`FileList`/`Blob` values, every `cc-*` autocomplete field, one-time codes, `[data-draft-ignore]` elements, hidden inputs, and fields whose name looks secret (`csrfToken`, `card_number`, `pin`). `excludeFields` and `excludePatterns` add to this list. `includeFields` allows a field that the list would skip by its name or because it is hidden; password inputs, files, and `cc-*` fields stay out.
- **Whose draft:** drafts stay in this browser and are readable by anyone who uses it. Pass `scope` with the user and the record (`` scope: `${userId}:${courseId}` ``), so another person or another form never gets this draft. Call `clear()` when the person signs out.
- **How long:** a draft expires after `maxAgeMs`, 7 days by default. `Infinity` keeps it. A draft with another `version` is removed.
- **When it is written:** `save()` waits for `debounceMs`. The waiting text is written when the page is hidden or the component goes away. After a successful submit call `clear()`: it also drops the waiting text.
- **An offered draft is safe:** until the person chooses `restore()` or `discard()`, new typing does not replace it.
- **Storage problems:** full storage gives `storageStatus: 'full'`, blocked storage gives `'blocked'`. Neither throws.

```ts
// Vanilla / Web Components
import { createFormDraft } from '@umstack/core'

const draft = createFormDraft({ key: 'course-form', scope: `${userId}:${courseId}`, version: 2 })
if (draft.getSnapshot().hasDraft) {
  const restored = draft.restore()
}
form.addEventListener('input', () => draft.saveForm(form))
// After the server accepted the form: draft.clear()
// Later: draft.dispose()
```

### Single-flight async action (`useAsyncAction` / `injectAsyncAction`)

Wraps `AsyncActionController` (`createAsyncAction`). Runs an async function once at a time with `{ status, busy, data, error, runCount }`, ignoring overlapping double clicks while `busy` and ignoring late answers after `cancel()`, `reset()`, or unmount.

`signal()` returns an `AbortSignal` that is aborted by `cancel()`, `reset()`, and unmount. Read it at the start of the action and pass it to `fetch`. Without it a late answer is still ignored, but the request itself goes on. The server may already have done the work, so cancelling is not an undo.

```tsx
import { useAsyncAction } from '@umstack/react'

const publish = useAsyncAction(async (id: string) =>
  fetch(`/api/courses/${id}/publish`, { method: 'POST', signal: publish.signal() }))
```

### Delayed minimum-duration loading (`useDelayedLoading` / `injectDelayedLoading`)

Wraps `DelayedLoadingController` (`createDelayedLoading`). Waits `delayMs` (default `200` ms) before returning `true`, and once visible keeps returning `true` for at least `minDurationMs` (default `400` ms) so spinners never blink on fast requests.

```tsx
import { useDelayedLoading } from '@umstack/react'

const showSpinner = useDelayedLoading(action.busy, { delayMs: 200, minDurationMs: 400 })
```

### Undo and redo (`useUndoRedo` / `injectUndoRedo`)

Wraps `UndoRedoController` (`createUndoRedo`). Bounded history stack (`limit`, default `100`) that groups consecutive changes within `groupWindowMs` (default `500` ms) and supports `commitGroup()`, `undo()`, `redo()`, `reset()`, and `clearHistory()`.

### Table state in the URL (`useTableUrlState` / `injectTableUrlState`)

Wraps `TableUrlStateController` (`createTableUrlState`, `parseTableUrlState`, `serializeTableUrlState`). Keeps `sort`, `filters`, `page`, and `pageSize` in `window.location.search`, follows the Back button, keeps other query parameters, and ignores malformed, out-of-range, or disallowed values.

- **History:** `historyMode: 'replace'` (default) adds no Back steps. `'push'` adds one for each change.
- **Defaults:** default values are left out of the address. When the person turns off a default sort or filter, the address keeps an empty parameter (`?sort=`), so a reload or a shared link does not bring it back.
- **With a router:** a router that changes the address itself sends no `popstate` event. Call `syncFromLocation()` after its navigation.
- **Two tables on one page** need different `paramNames`.
- **Values from the address are input from a stranger.** List `sortableColumns` and `filterKeys`, and check them on the server too.

---

## Browser environment, timing, and tabs

### Network status (`useNetworkStatus` / `injectNetworkStatus`)

Wraps `NetworkStatusController` (`createNetworkStatus`). Tracks `navigator.onLine` (`online`/`offline` events) and `navigator.connection` where available.

- **Browser notes:** Safari and Firefox do not expose `navigator.connection` (Network Information API). There `connectionSupported` is `false` and `quality` is `'unknown'` while online.
- `saveData` tells that the person wants to spend less traffic. It does not make `quality` slow.
- `online: true` means only that the device has a network, not that your server answers.

### Element in viewport (`useInViewport` / `injectInViewport`)

Wraps `InViewportController` (`observeInViewport`) using `IntersectionObserver`, with optional `root`, `rootMargin`, `threshold`, `once`, and `fallback`. With `once: true` the answer stays `true` after the element was seen, even when the framework replaces the element.

- **Browser notes:** During SSR or when `IntersectionObserver` is absent, reports `{ inView: fallback, supported: false }` without throwing.

### Scroll position and direction (`useScrollPosition` / `injectScrollPosition`)

Wraps `ScrollPositionController` (`observeScrollPosition`) with a passive `scroll` listener, optional `threshold` and `throttleMs`, tracking `{ x, y, directionX, directionY, atTop, atBottom }` on `window` or a scrollable element. Without a target it follows the page. When you pass a target and it is missing, nothing is measured: the page is not used in its place.

### Full-screen mode (`useFullscreen` / `injectFullscreen`)

Wraps `FullscreenController` (`createFullscreen`) with `enter()`, `exit()`, `toggle()`, and `{ isFullscreen, supported, error }`.

- **Browser notes:** iOS Safari does not support `Element.prototype.requestFullscreen` on arbitrary elements (`supported` is `false`). Entering fullscreen must be triggered from a user gesture.

### Page visibility (`usePageVisibility` / `injectPageVisibility`)

Wraps `PageVisibilityController` (`observePageVisibility`), reporting `{ visible, hidden, state }` and defaulting to visible during SSR.

### User idle detection (`useIdle` / `injectIdle`)

Wraps `IdleController` (`createIdle`). Listens passively for pointer, keyboard, wheel, touch, and scroll events and checks elapsed wall-clock time on `visibilitychange`.

### Sleep-resilient countdown (`useCountdown` / `injectCountdown`)

Wraps `CountdownTimerController` (`createCountdownTimer`). Computes `remainingMs` from `targetTime - Date.now()` and re-syncs on `visibilitychange`, staying accurate after computer sleep or throttled background tabs.

### Cross-tab synchronized state (`useCrossTabState` / `injectCrossTabState`)

Wraps `CrossTabStateController` (`createCrossTabState`). Uses `BroadcastChannel` (including `sync-request`/`sync-response` for newly opened tabs), falls back to `localStorage` `storage` events when `BroadcastChannel` is unavailable, and syncs same-tab instances via an in-memory bus. With blocked storage and no `BroadcastChannel` the value still works inside the page (`transport: 'memory'`).

The latest write wins in every tab, and a received value is never sent on again. Any script of the same site can read these values, so keep secrets out and use `parse` to reject values of a wrong shape.

### Throttled callback (`useThrottledCallback` / `injectThrottledCallback`)

Wraps `Throttler` (`createThrottle`) with configurable `intervalMs`, `leading` (default `true`), and `trailing` (default `true`), plus `flush()`, `cancel()`, and `pending()`.

### Auto-revoked object URLs (`useObjectUrl` / `injectObjectUrl`)

Wraps `ObjectUrlController` (`createObjectUrl`; `ObjectUrlPool` for collections). Creates an object URL for a `Blob`/`File`/`MediaSource`, revokes the previous URL on replacement, and frees memory automatically on unmount. Returns `null` during SSR.

---

## Device actions and speech

### System share menu with copy fallback (`useShare` / `injectShare`)

Wraps `ShareController` (`createShare`). Invokes `navigator.share(payload)` when supported (mapping `AbortError` to `status: 'cancelled'`), and falls back to clipboard copy (`status: 'copied'`) where Web Share is unavailable (for example desktop Firefox and Linux browsers).

### Print one section (`usePrintSection` / `injectPrintSection`)

Wraps `PrintSectionController` (`printElement`). Hides the rest of the page with a scoped `@media print` rule, so live inputs, canvases, and custom properties stay intact, and calls `window.print()`. The page and `document.title` are restored on `afterprint`, or on the next click or key press in browsers that do not send that event. The rule is added through `adoptedStyleSheets`, so a strict Content Security Policy does not block it.

### Speak text aloud (`useSpeechSynthesis` / `injectSpeechSynthesis`)

Wraps `SpeechSynthesisController` (`createSpeechSynthesis`, `matchVoicesForLanguage`, `selectVoiceForLanguage`). Tracks `voiceschanged`, matches voices to the requested BCP 47 `lang` (exact tag then primary subtag, returning `selectedVoice: null` instead of reading in an unrelated language), and exposes `available: false` / `status: 'unavailable'` when Web Speech Synthesis is missing.

- **Browser notes:** Voice availability depends on the operating system and installed language packs; headless environments and some Linux setups have no voices or no `window.speechSynthesis`.

### Privacy-gated dictation (`useDictation` / `injectDictation`)

Wraps `DictationController` (`createDictation`). Uses `SpeechRecognition` / `webkitSpeechRecognition` where supported and exposes `onDevice` and `processingLocation` (`'on-device' | 'cloud' | 'unknown'`).

- **Where the sound goes:** most browsers send the sound to a server of the browser's maker (`processingLocation: 'cloud'`). Firefox has no dictation (`supported: false`). During a recording these fields describe that recording.
- **Consent:** while `requiresDisclosure` is `true`, `start()` does not open the microphone and gives `status: 'consent-required'`. Tell the person where the sound goes, let them agree, then call `acknowledgeDisclosure()`. `revokeDisclosure()` stops a recording that uses a server.
- **On the device only:** `onDeviceOnly: true` refuses recognition on a server completely.
- **Only after an action:** `start()` works from a click, a tap, or a key press. Otherwise it gives the error `'user-action-required'`.
- `stop()` keeps the last words. Unmount closes the microphone.

---

## Selection, focus, and scroll

### Multi-row selection (`useRowSelection` / `injectRowSelection`)

Wraps `RowSelection` for tables and lists that need Shift-range extension/shrinking, Shift-range deselection, select-all/indeterminate state (`'none' | 'some' | 'all'`), disabled row skipping, controlled or uncontrolled ownership, and safe pruning (or `preserveHiddenSelection: true`) when rows change. `isSelected(key)` and `isDisabled(key)` are reactive in every framework, so a template can call them.

#### Web Components and vanilla JavaScript

```ts
import { RowSelection } from '@umstack/core'

const selection = new RowSelection({
  keys: ['row-1', 'row-2', 'row-3', 'row-4'],
  disabledKeys: ['row-2'],
})
selection.toggle('row-1')
selection.toggle('row-4', { shiftKey: true }) // selects row-1, row-3, row-4
```

#### React / Solid / Vue / Svelte / Remix / Angular

- **React:** `const sel = useRowSelection({ keys, disabledKeys, selectedKeys, onSelectionChange })` -> `{ selectedKeys, selectedCount, selectAllState, isAllSelected, isIndeterminate, isSelected, toggle, toggleAll, selectRange, clear }`
- **Remix:** `const sel = useRowSelection(handle, () => ({ keys }))` -> accessors `sel.selectedKeys()`, `sel.selectAllState()`, `sel.toggle(key, { shiftKey })`, `sel.toggleAll()`
- **Solid:** `const sel = useRowSelection(() => ({ keys: rows() }))` -> accessors `sel.selectedKeys()`, `sel.selectAllState()`, `sel.toggle(...)`
- **Vue:** `const sel = useRowSelection(() => ({ keys: rows.value }))` -> refs `sel.selectedKeys`, `sel.selectAllState`, `sel.isIndeterminate`, `sel.toggle(...)`
- **Svelte:** `const sel = useRowSelection(() => ({ keys: rows }))` -> readable store `$sel.selectedKeys`, `$sel.selectAllState`, plus `sel.toggle(...)`
- **Angular:** `readonly sel = injectRowSelection(() => ({ keys: this.rows() }))` -> signals `sel.selectedKeys()`, `sel.selectAllState()`, plus `sel.toggle(...)`

### Roving focus (`useRovingFocus` / `injectRovingFocus`)

Wraps `observeRovingFocus` so a group of controls occupies one Tab stop (`tabindex="0"` on the active item, `tabindex="-1"` on the rest) while arrow keys, `Home`, and `End` move focus. Supports `'horizontal'`, `'vertical'`, and `'both'` orientations (with optional `columns` for 2D grids), RTL via `inlineArrowStep`, disabled/hidden item skipping, nested group isolation, and dynamic DOM mutations. The selected, checked, or current item is the first Tab stop, or else the first enabled item. Cleanup gives every item its original `tabindex` back.

#### Web Components and vanilla JavaScript

```ts
import { observeRovingFocus } from '@umstack/core'

export function mountToolbar(toolbar: HTMLElement) {
  return observeRovingFocus(toolbar, { orientation: 'horizontal', loop: true })
}
```

#### Framework bindings

- **React:** `useRovingFocus(toolbarRef, { orientation: 'horizontal' })`
- **Remix:** `const roving = useRovingFocus(handle, undefined, { orientation: 'horizontal' })` then `<div mix={roving.mix}>`
- **Solid:** `useRovingFocus(toolbarEl, { orientation: 'horizontal' })`
- **Vue:** `useRovingFocus(toolbarRef, { orientation: 'horizontal' })`
- **Svelte:** `const roving = useRovingFocus()` then `<div {@attach roving.attach}>`
- **Angular:** `injectRovingFocus(this.toolbarEl, { orientation: 'horizontal' })`

### Non-modal focus trap (`useFocusTrap` / `injectFocusTrap`)

Wraps `trapFocus` (and `tabbableElements`) to confine `Tab` / `Shift+Tab` inside a non-modal region (such as a pinned drawer, popover, or tour step) and restore focus when deactivated. Supports stacked traps so only the topmost trap handles `Tab`, outside `focusin`, and `Escape`. Traps may close in any order. For native modal dialogs, prefer `<dialog>.showModal()`; a trap steps aside while such a dialog is open above it.

- `Escape` is only handled when `onEscape` is set. A widget inside the trap, such as an open list, can keep the key for itself with `preventDefault()` or `stopPropagation()`.
- Changing any option except `active` or the target neither restarts the trap nor moves focus.
- The trap does not hide the page from a screen reader. Give the region a role and a name.

#### Web Components and vanilla JavaScript

```ts
import { trapFocus } from '@umstack/core'

const release = trapFocus(panel, {
  initialFocus: '[data-autofocus]',
  onEscape: () => closePanel(),
})
// Call release() when closing to restore focus.
```

#### Framework bindings

- **React:** `useFocusTrap(panelRef, { active: isOpen, onEscape: close })`
- **Remix:** `const trap = useFocusTrap(handle, undefined, { active: () => isOpen(), onEscape: close })` then `<div mix={trap.mix}>`
- **Solid:** `useFocusTrap(panelEl, { active: isOpen, onEscape: close })`
- **Vue:** `useFocusTrap(panelRef, { active: isOpen, onEscape: close })`
- **Svelte:** `const trap = useFocusTrap(undefined, () => ({ active: isOpen, onEscape: close }))` then `<div {@attach trap.attach}>`
- **Angular:** `injectFocusTrap(this.panelEl, { active: this.isOpen, onEscape: () => this.close() })`

### Scroll lock (`useScrollLock` / `injectScrollLock`)

Wraps `lockScroll` (and `isScrollLocked`) to freeze background scrolling without a horizontal layout jump by compensating the scrollbar gap with logical `padding-inline-end` and `--um-scrollbar-width`. Give fixed elements at the inline end the same padding. Pages with `scrollbar-gutter: stable` get no padding, because their width does not change. Locks are reference-counted per `Document` so concurrent overlays stay locked until the last one releases. On iOS/iPadOS Safari (`strategy: 'auto'`), uses a fixed-body lock and restores scroll position cleanly on release.

The lock stops the document. An application shell that scrolls an inner element follows it with its own rule:

```css
.app-main { overflow-y: auto; scrollbar-gutter: stable; }
html[data-um-scroll-locked] .app-main { overflow-y: hidden; }
```

#### Web Components and vanilla JavaScript

```ts
import { lockScroll } from '@umstack/core'

const unlock = lockScroll()
// Safe to stack multiple calls; call unlock() when closing.
```

#### Framework bindings

- **React:** `useScrollLock(isOpen)`
- **Remix:** `const scrollLock = useScrollLock(handle, () => isOpen())` (call `scrollLock.sync()` in the render closure)
- **Solid:** `useScrollLock(isOpen)`
- **Vue:** `useScrollLock(isOpen)`
- **Svelte:** `useScrollLock(() => isOpen)`
- **Angular:** `injectScrollLock(this.isOpen)`

### Visual viewport (`useVisualViewport` / `injectVisualViewport`)

Wraps `observeVisualViewport` and `getVisualViewportState` to track `window.visualViewport` (`width`, `height`, `offsetTop`, `offsetLeft`, `pageTop`, `pageLeft`, `scale`, `keyboardInset`, `keyboardOpen`). Ignores pinch-zoom shrinkage when computing `keyboardOpen` and renders `SERVER_VISUAL_VIEWPORT` during SSR to avoid hydration mismatch.

#### Web Components and vanilla JavaScript

```ts
import { observeVisualViewport } from '@umstack/core'

const stop = observeVisualViewport(vp => {
  composer.style.paddingBlockEnd = `${vp.keyboardInset}px`
})
```

#### Framework bindings

- **React:** `const vp = useVisualViewport({ keyboardThreshold: 120 })`
- **Remix:** `const vp = useVisualViewport(handle)` (read `vp()` in render)
- **Solid:** `const vp = useVisualViewport()` (read `vp()`)
- **Vue:** `const vp = useVisualViewport()` (read `vp.value`)
- **Svelte:** `const vp = useVisualViewport()` (read `$vp`)
- **Angular:** `readonly vp = injectVisualViewport()` (read `vp()`)

---

## Gestures, drag, files, and exit motion

### Long press (`useLongPress` / `injectLongPress`)

Wraps `observeLongPress` to detect sustained presses (`delay` defaults to `500` ms) from mouse, touch, pen, or keyboard (holding `Space` or `Enter`). Cancels automatically when pointer travel exceeds `threshold` (defaults to `10` px), on early release, blur, or `Escape`, and suppresses the trailing `click` and touch `contextmenu` once fired. A short press still clicks, also with `Enter` and `Space`. Text fields inside the element keep their own keys and touches. `touchOnly` ignores a held mouse button.

A long press is hard to discover, so offer the same action in a visible place too, for example in a menu. On iOS, add `-webkit-touch-callout: none; user-select: none` to the element to stop the system callout and text selection.

#### Web Components and vanilla JavaScript

```ts
import { observeLongPress } from '@umstack/core'

const stop = observeLongPress(button, {
  delay: 500,
  onLongPress: () => archiveItem(),
})
```

#### Framework bindings

- **React:** `const { pressing } = useLongPress(btnRef, { delay: 500, onLongPress })`
- **Remix:** `const lp = useLongPress(handle, undefined, { delay: 500, onLongPress })` (`lp.mix`, `lp.pressing()`)
- **Solid:** `const { pressing } = useLongPress(btnEl, { delay: 500, onLongPress })`
- **Vue:** `const { pressing } = useLongPress(btnRef, { delay: 500, onLongPress })`
- **Svelte:** `const lp = useLongPress(undefined, { delay: 500, onLongPress })` (`{@attach lp.attach}`, `$lp`)
- **Angular:** `readonly lp = injectLongPress(this.btnEl, { delay: 500, onLongPress })` (`lp.pressing()`)

### Swipe direction (`useSwipe` / `injectSwipe`)

Wraps `observeSwipe` using passive pointer listeners so native scrolling stays smooth. Defaults to `axis: 'horizontal'`, yielding immediately to vertical page scrolling or nested scrollable containers.

A browser ends a touch gesture as soon as it scrolls, so the helper sets inline `touch-action` (`pan-y` for a horizontal swipe) while it is active. It leaves the element alone when the page already sets `touch-action`. Offer buttons for the same action, because a swipe has no keyboard equivalent.

#### Web Components and vanilla JavaScript

```ts
import { observeSwipe } from '@umstack/core'

const stop = observeSwipe(card, {
  axis: 'horizontal',
  threshold: 40,
  onSwipe: ({ direction }) => handleSwipe(direction),
})
```

#### Framework bindings

- **React:** `const { swiping, direction } = useSwipe(cardRef, { axis: 'horizontal', onSwipe })`
- **Remix:** `const swipe = useSwipe(handle, undefined, { axis: 'horizontal', onSwipe })` (`swipe.mix`, `swipe.direction()`)
- **Solid:** `const { swiping, direction } = useSwipe(cardEl, { axis: 'horizontal', onSwipe })`
- **Vue:** `const { swiping, direction } = useSwipe(cardRef, { axis: 'horizontal', onSwipe })`
- **Svelte:** `const swipe = useSwipe(undefined, { axis: 'horizontal', onSwipe })` (`{@attach swipe.attach}`, `$swipe.direction`)
- **Angular:** `readonly swipe = injectSwipe(this.cardEl, { axis: 'horizontal', onSwipe })` (`swipe.direction()`)

### Accessible drag (`useDrag` / `injectDrag`)

Wraps `observeDrag` for mouse, touch, and keyboard dragging with live-region announcements (`Announcer`). Pointer drags require `threshold` px movement (defaults to `5` px) and swallow the trailing `click`. Keyboard users press `Space` or `Enter` to lift, RTL-aware arrow keys (with `Shift` for 4x step) to move, `Space`/`Enter` to drop, and `Escape` to cancel.

- The element must be focusable for keyboard dragging: use a button or add `tabindex="0"`.
- `delta` counts from the start of the current drag. Add it to your own position in `onEnd`.
- A finger on the element drags it and does not scroll the page. In a long list, pass `handle` so that the rest of the element still scrolls.
- Announcements follow the [language of the page](components/localization.md). `labels` replaces single texts.
- Always add buttons that make the same move with single clicks, such as “Move up” or a “Move to…” menu. Some people cannot drag, and the keyboard does not help them on a phone (WCAG 2.5.7).

#### Web Components and vanilla JavaScript

```ts
import { observeDrag } from '@umstack/core'

const stop = observeDrag(card, {
  label: 'Sprint card',
  keyboardStep: 16,
  onMove: ({ delta }) => { card.style.translate = `${delta.x}px ${delta.y}px` },
})
```

#### Framework bindings

- **React:** `const drag = useDrag(cardRef, { label: 'Sprint card', onEnd })`
- **Remix:** `const drag = useDrag(handle, undefined, { label: 'Sprint card', onEnd })` (`drag.mix`, `drag.state()`)
- **Solid:** `const drag = useDrag(cardEl, { label: 'Sprint card', onEnd })` (`drag().delta`)
- **Vue:** `const drag = useDrag(cardRef, { label: 'Sprint card', onEnd })` (`drag.value.delta`)
- **Svelte:** `const drag = useDrag(undefined, { label: 'Sprint card', onEnd })` (`{@attach drag.attach}`, `$drag.delta`)
- **Angular:** `readonly drag = injectDrag(this.cardEl, { label: 'Sprint card', onEnd })` (`drag().delta`)

### Page file drop (`usePageDrop` / `injectPageDrop`)

Wraps `observePageDrop` to accept files dragged anywhere onto the page, ignoring non-file drags, validating files with `selectUploadFiles` (`accept`, `multiple`, `maxFiles`, `maxSize`), and reporting `dragging` so the UI can render a visible drop target overlay.

A drop zone inside the page, such as `FileUpload`, keeps the files dropped on it, and the overlay still closes. Dragging needs a mouse, so always offer a file input too.

#### Web Components and vanilla JavaScript

```ts
import { observePageDrop } from '@umstack/core'

const stop = observePageDrop({
  accept: 'image/*,.pdf',
  maxSize: 5 * 1024 * 1024,
  onDraggingChange: active => { overlay.hidden = !active },
  onDrop: files => uploadFiles(files),
  onReject: rejected => showRejection(rejected),
})
```

#### Framework bindings

- **React:** `const { dragging } = usePageDrop({ accept: 'image/*,.pdf', onDrop, onReject })`
- **Remix:** `const drop = usePageDrop(handle, { accept: 'image/*,.pdf', onDrop, onReject })` (`drop.dragging()`)
- **Solid:** `const { dragging } = usePageDrop({ accept: 'image/*,.pdf', onDrop, onReject })`
- **Vue:** `const { dragging } = usePageDrop({ accept: 'image/*,.pdf', onDrop, onReject })`
- **Svelte:** `const drop = usePageDrop({ accept: 'image/*,.pdf', onDrop, onReject })` (`$drop`)
- **Angular:** `readonly drop = injectPageDrop({ accept: 'image/*,.pdf', onDrop, onReject })` (`drop.dragging()`)

### Clipboard image paste (`usePasteImage` / `injectPasteImage`)

Wraps `observePasteImage` (and `extractClipboardImages`) to extract pasted images from the clipboard and validate them with `accept`, `maxSize`, and `maxFiles`. Plain-text pastes pass through untouched without calling `preventDefault`. Office apps copy text together with a picture of it: a text field receives the text, and an image is taken anywhere else on the page.

#### Web Components and vanilla JavaScript

```ts
import { observePasteImage } from '@umstack/core'

const stop = observePasteImage({
  accept: 'image/png,image/jpeg,image/webp',
  onPaste: files => attachScreenshots(files),
})
```

#### Framework bindings

- **React:** `usePasteImage({ onPaste, onReject })`
- **Remix:** `usePasteImage(handle, { onPaste, onReject })`
- **Solid:** `usePasteImage({ onPaste, onReject })`
- **Vue:** `usePasteImage({ onPaste, onReject })`
- **Svelte:** `usePasteImage({ onPaste, onReject })`
- **Angular:** `injectPasteImage({ onPaste, onReject })`

### Closing animation presence (`usePresence` / `injectPresence`)

Wraps `PresenceController` to keep an element mounted until its closing CSS animation or transition finishes (`state: 'open' | 'closing' | 'closed'`). Unmounts at once when `prefers-reduced-motion: reduce` is active, two frames later when nothing animates, and cleanly cancels exit cleanup if `open` turns back to `true` mid-close.

The hook waits for the finite animations and transitions of the element itself, not of its children, and needs the closing styles on that element:

```css
.notice[data-state='open'] { animation: var(--um-animation-appearance-in); }
.notice[data-state='closing'] { animation: var(--um-animation-appearance-out); }
```

#### Web Components and vanilla JavaScript

```ts
import { PresenceController } from '@umstack/core'

export function mountNotice(slot: HTMLElement, notice: HTMLElement) {
  const presence = new PresenceController({
    open: false,
    onChange: ({ present, state }) => {
      notice.dataset.state = state
      if (present) slot.append(notice)
      else notice.remove()
    },
  })
  presence.setElement(notice)
  // Call setOpen(true) or setOpen(false), and dispose() when the slot goes away.
  return presence
}
```

#### Framework bindings

- **React:** `const { present, state, ref } = usePresence(open)` -> `{present && <div ref={ref} data-state={state} />}`
- **Remix:** `const presence = usePresence(handle, () => open)` -> `{presence.present() && <div mix={presence.mix} data-state={presence.state()} />}`
- **Solid:** `const presence = usePresence(open, el)` -> `<Show when={presence.present()}><div ref={setEl} data-state={presence.state()} /></Show>`
- **Vue:** `const { present, state } = usePresence(open, elRef)` -> `<div v-if="present" ref="elRef" :data-state="state" />`
- **Svelte:** `const presence = usePresence(() => open)` -> `{#if $presence.present}<div {@attach presence.attach} data-state={$presence.state} />{/if}`
- **Angular:** `readonly presence = injectPresence(this.open, this.el)` -> `@if (presence.present()) { <div #el [attr.data-state]="presence.state()" /> }`
