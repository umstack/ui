import { onMount, untrack } from 'svelte'
import type { Attachment } from 'svelte/attachments'
import { readonly, writable } from 'svelte/store'
import type { Readable } from 'svelte/store'
import {
  Announcer,
  bindHotkey,
  CopyController,
  createStoredPreference,
  Debouncer,
  initialDragState,
  lockScroll,
  observeDrag,
  observeElementSize,
  observeInteractOutside,
  observeLongPress,
  observePageDrop,
  observePasteImage,
  observeRovingFocus,
  observeSwipe,
  observeVisualViewport,
  parseStoredPreference,
  PresenceController,
  RowSelection,
  serializeStoredPreference,
  SERVER_VISUAL_VIEWPORT,
  trapFocus,
} from '@umstack/core'
import { useI18n } from './i18n.svelte.js'
import type {
  AnnounceOptions,
  AnnouncementPoliteness,
  AnnouncerOptions,
  CopyState,
  DragOptions,
  DragState,
  ElementSize,
  FocusTrapOptions,
  LongPressOptions,
  PageDropOptions,
  PasteImageOptions,
  PresenceSnapshot,
  PresenceState,
  RowSelectionOptions,
  RowSelectionSnapshot,
  RovingFocusOptions,
  ScrollLockOptions,
  StoredPreferenceOptions,
  StoredPreferenceStore,
  SwipeDirection,
  SwipeOptions,
  VisualViewportOptions,
  VisualViewportState,
} from '@umstack/core'

export type MaybeGetter<T> = T | (() => T)

function resolve<T>(value: MaybeGetter<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

export interface UseDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface Disclosure extends Readable<boolean> {
  readonly isOpen: Readable<boolean>
  open: () => void
  close: () => void
  toggle: () => void
  setOpen: (value: boolean) => void
}

/** Manage boolean disclosure state as a readable Svelte store with action helpers. */
export function useDisclosure(options?: MaybeGetter<UseDisclosureOptions>): Disclosure {
  let current = Boolean(untrack(() => resolve(options)?.defaultOpen))
  const store = writable(current)
  const isOpen = readonly(store)
  const setOpen = (next: boolean) => {
    if (next === current) return
    current = next
    store.set(next)
    resolve(options)?.onOpenChange?.(next)
  }
  return {
    subscribe: isOpen.subscribe,
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!current),
    setOpen,
  }
}

export interface UseCopyOptions {
  resetDelay?: number
  disabled?: boolean
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface CopyStore extends Readable<CopyState> {
  readonly state: Readable<CopyState>
  copy: () => void
}

/** Copy text to the clipboard with timed feedback and unmount cleanup. */
export function useCopy(text: MaybeGetter<string>, options?: MaybeGetter<UseCopyOptions>): CopyStore {
  const store = writable<CopyState>('idle')
  const state = readonly(store)
  let controller: CopyController | undefined

  onMount(() => {
    controller = new CopyController({
      text: () => resolve(text),
      disabled: () => Boolean(resolve(options)?.disabled),
      resetDelay: () => resolve(options)?.resetDelay ?? 2000,
      onStateChange: (next) => store.set(next),
      onCopy: (copied) => resolve(options)?.onCopy?.(copied),
      onCopyError: (error, failed) => resolve(options)?.onCopyError?.(error, failed),
    })
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })

  $effect(() => {
    resolve(text)
    resolve(options)?.disabled
    controller?.sync()
  })

  return {
    subscribe: state.subscribe,
    state,
    copy: () => controller?.copy(),
  }
}

/** Publish the latest value from a reactive getter after it stays unchanged for `delay` ms. */
export function useDebouncedValue<T>(value: () => T, delay: MaybeGetter<number> = 300): Readable<T> {
  let last = untrack(value)
  const store = writable<T>(last)
  let debouncer: Debouncer<T> | undefined

  onMount(() => {
    debouncer = new Debouncer<T>(
      () => resolve(delay),
      (next) => {
        last = next
        store.set(next)
      },
    )
    const current = untrack(value)
    if (!Object.is(current, last)) debouncer.push(current)
    return () => {
      debouncer?.cancel()
      debouncer = undefined
    }
  })

  $effect(() => {
    const next = value()
    if (!debouncer) return
    if (Object.is(next, last)) {
      debouncer.cancel()
      return
    }
    debouncer.push(next)
  })

  return readonly(store)
}

export interface UseHotkeyOptions {
  target?: MaybeGetter<EventTarget | null | undefined>
  disabled?: MaybeGetter<boolean>
  preventDefault?: boolean
  allowInInput?: boolean
}

/** Bind a keyboard shortcut after mount and remove it on destroy. */
export function useHotkey(
  hotkey: MaybeGetter<string>,
  listener: (event: KeyboardEvent) => void,
  options?: MaybeGetter<UseHotkeyOptions>,
): void {
  $effect(() => {
    const combo = resolve(hotkey)
    const opts = resolve(options)
    const target = opts?.target !== undefined ? resolve(opts.target) : undefined
    if (opts?.target !== undefined && !target) return
    return bindHotkey(combo, (event) => listener(event), {
      target: target ?? undefined,
      disabled: () => Boolean(resolve(resolve(options)?.disabled)),
      preventDefault: opts?.preventDefault,
      allowInInput: opts?.allowInInput,
    })
  })
}

export type InteractOutsideTarget = Element | null | undefined
export type InteractOutsideTargets = MaybeGetter<InteractOutsideTarget | Iterable<InteractOutsideTarget>>

export interface UseInteractOutsideOptions {
  disabled?: MaybeGetter<boolean>
}

/** Call `listener` after a completed pointer press outside all given elements. */
export function useInteractOutside(
  targets: InteractOutsideTargets,
  listener: (event: PointerEvent) => void,
  options?: MaybeGetter<UseInteractOutsideOptions>,
): void {
  $effect(() => {
    if (resolve(resolve(options)?.disabled)) return
    return observeInteractOutside(
      () => {
        const value = resolve(targets)
        if (!value) return []
        if (typeof Element !== 'undefined' && value instanceof Element) return [value]
        return Symbol.iterator in Object(value)
          ? (value as Iterable<InteractOutsideTarget>)
          : [value as InteractOutsideTarget]
      },
      (event) => {
        if (!resolve(resolve(options)?.disabled)) listener(event)
      },
    )
  })
}

export interface ElementSizeStore extends Readable<ElementSize> {
  attach: Attachment<Element>
}

/** Track an element's border-box size via a getter or `{@attach size.attach}`. */
export function useElementSize(target?: () => Element | null | undefined): ElementSizeStore {
  const store = writable<ElementSize>({ width: 0, height: 0 })
  const size = readonly(store)

  if (target) {
    $effect(() => {
      const element = target()
      if (!element) {
        store.set({ width: 0, height: 0 })
        return
      }
      return observeElementSize(element, (next) => store.set(next))
    })
  }

  const attach: Attachment<Element> = (element) => {
    const stop = observeElementSize(element, (next) => store.set(next))
    return () => {
      stop()
      store.set({ width: 0, height: 0 })
    }
  }

  return {
    subscribe: size.subscribe,
    attach,
  }
}

export interface AnnouncerHandle {
  /** Pass `{ immediate: true }` for a message that must not wait for the minimum interval. */
  announce: (message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => void
}

/**
 * Announce status updates to assistive technology and clean up live regions on destroy.
 * `options` limits how often messages are spoken, for example `{ minInterval: 1000 }`. It is read once.
 */
export function useAnnouncer(options?: AnnouncerOptions): AnnouncerHandle {
  let announcer: Announcer | undefined

  onMount(() => {
    announcer = new Announcer(options)
    return () => {
      announcer?.dispose()
      announcer = undefined
    }
  })

  return {
    announce(message: string, politeness?: AnnouncementPoliteness, messageOptions?: AnnounceOptions) {
      announcer?.announce(message, politeness, messageOptions)
    },
  }
}

export interface StoredPreference<T> extends Readable<T> {
  value: T
  set: (next: T | ((previous: T) => T)) => void
  update: (updater: (previous: T) => T) => void
  remove: () => void
}

const UNSET = Symbol('unset')

/**
 * Hydration-stable preference synced across components and browser tabs,
 * tolerating blocked storage and damaged values. Exposes both the Svelte
 * writable store contract (`$pref`) and a reactive `.value` property while
 * keeping parsed object identity stable until the stored text changes.
 */
export function useStoredPreference<T>(
  key: MaybeGetter<string>,
  options: MaybeGetter<StoredPreferenceOptions<T>>,
): StoredPreference<T> {
  const initialOptions = untrack(() => resolve(options))
  let lastPublished = initialOptions.defaultValue
  let current = $state.raw<T>(lastPublished)
  const store = writable<T>(lastPublished)

  let activeKey = untrack(() => resolve(key))
  let activeStore: StoredPreferenceStore = createStoredPreference(activeKey)
  let lastRaw: string | null = null
  let hasCached = false
  let cachedParsed: T | typeof UNSET = UNSET

  function publish(next: T) {
    if (Object.is(lastPublished, next)) return
    lastPublished = next
    current = next
    store.set(next)
  }

  function syncFromRaw(raw: string | null, opts: StoredPreferenceOptions<T>, forceKeyChange = false) {
    if (!hasCached || forceKeyChange || raw !== lastRaw) {
      lastRaw = raw
      hasCached = true
      cachedParsed = parseStoredPreference<T | typeof UNSET>(raw, UNSET, opts.parse)
    }
    publish(cachedParsed === UNSET ? opts.defaultValue : (cachedParsed as T))
  }

  function ensureStore(): StoredPreferenceStore {
    const resolvedKey = resolve(key)
    if (resolvedKey !== activeKey) {
      activeKey = resolvedKey
      activeStore = createStoredPreference(resolvedKey)
      hasCached = false
    }
    return activeStore
  }

  $effect(() => {
    const nextKey = resolve(key)
    const opts = untrack(() => resolve(options))
    if (nextKey !== activeKey) {
      activeKey = nextKey
      activeStore = createStoredPreference(nextKey)
      hasCached = false
    }
    const prefStore = activeStore
    syncFromRaw(prefStore.getSnapshot(), opts, true)
    return prefStore.subscribe(() => {
      syncFromRaw(prefStore.getSnapshot(), untrack(() => resolve(options)))
    })
  })

  $effect(() => {
    const fallback = resolve(options).defaultValue
    if (hasCached && cachedParsed === UNSET) {
      publish(fallback)
    }
  })

  function setValue(next: T | ((previous: T) => T)) {
    const prefStore = ensureStore()
    const opts = untrack(() => resolve(options))
    const resolved = typeof next === 'function'
      ? (next as (previous: T) => T)(parseStoredPreference(prefStore.getSnapshot(), opts.defaultValue, opts.parse))
      : next
    prefStore.set(serializeStoredPreference(resolved, opts.serialize))
  }

  function remove() {
    ensureStore().remove()
  }

  return {
    subscribe: store.subscribe,
    get value() {
      return current
    },
    set value(next: T) {
      setValue(next)
    },
    set: setValue,
    update: (updater) => setValue(updater),
    remove,
  }
}

export interface RovingFocusHandle {
  attach: Attachment<HTMLElement>
}

/** Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function useRovingFocus(
  target?: () => HTMLElement | null | undefined,
  options?: MaybeGetter<RovingFocusOptions | undefined>,
): RovingFocusHandle {
  if (target) {
    $effect(() => {
      const element = target()
      if (!element) return
      return observeRovingFocus(element, () => untrack(() => resolve(options)) ?? {})
    })
  }

  const attach: Attachment<HTMLElement> = (element) => {
    return observeRovingFocus(element, () => untrack(() => resolve(options)) ?? {})
  }

  return { attach }
}

export interface UseFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: MaybeGetter<boolean | undefined>
}

export interface FocusTrapHandle {
  attach: Attachment<HTMLElement>
}

/** Trap Tab focus inside a non-modal container and restore focus when deactivated. */
export function useFocusTrap(
  target?: () => HTMLElement | null | undefined,
  options?: MaybeGetter<UseFocusTrapOptions | undefined>,
): FocusTrapHandle {
  let attached = $state.raw<HTMLElement | null>(null)
  // Derived, so another option that changes does not restart the trap and move focus.
  const active = $derived(Boolean(resolve(resolve(options)?.active) ?? true))

  $effect(() => {
    const element = target ? target() : attached
    if (!element || !active) return
    return trapFocus(element, () => untrack(() => resolve(options)) ?? {})
  })

  const attach: Attachment<HTMLElement> = (element) => {
    attached = element
    return () => {
      if (untrack(() => attached) === element) attached = null
    }
  }

  return { attach }
}

export interface DragStore extends Readable<DragState> {
  attach: Attachment<HTMLElement>
}

/** Mouse, touch, and keyboard dragging with live-region announcements. */
export function useDrag(
  target?: () => HTMLElement | null | undefined,
  options?: MaybeGetter<DragOptions | undefined>,
): DragStore {
  const store = writable<DragState>(initialDragState())
  const contextI18n = useI18n(target)
  const state = readonly(store)

  const bind = (element: HTMLElement) => observeDrag(element, () => {
    const opts = untrack(() => resolve(options)) ?? {}
    return {
      ...opts,
      i18n: opts.i18n ?? untrack(() => contextI18n.current),
      onStateChange: (next) => {
        store.set(next)
        opts.onStateChange?.(next)
      },
    }
  })

  if (target) {
    $effect(() => {
      const element = target()
      if (!element) return
      return bind(element)
    })
  }

  const attach: Attachment<HTMLElement> = (element) => bind(element)

  return {
    subscribe: state.subscribe,
    attach,
  }
}

export interface UsePresenceOptions {
  onExitComplete?: () => void
}

export interface PresenceStore extends Readable<PresenceSnapshot> {
  readonly present: Readable<boolean>
  readonly state: Readable<PresenceState>
  attach: Attachment<Element>
}

/** Keep an element mounted until its closing CSS animation or transition ends. */
export function usePresence(
  open: () => boolean,
  options?: MaybeGetter<UsePresenceOptions | undefined>,
): PresenceStore {
  const initialOpen = Boolean(untrack(open))
  const initialSnapshot: PresenceSnapshot = { present: initialOpen, state: initialOpen ? 'open' : 'closed' }
  const snapshotStore = writable<PresenceSnapshot>(initialSnapshot)
  const presentStore = writable<boolean>(initialSnapshot.present)
  const stateStore = writable<PresenceState>(initialSnapshot.state)
  let attached: Element | null = null
  let controller: PresenceController | undefined

  const publish = (next: PresenceSnapshot) => {
    snapshotStore.set(next)
    presentStore.set(next.present)
    stateStore.set(next.state)
  }

  onMount(() => {
    controller = new PresenceController({
      open: Boolean(untrack(open)),
      onChange: publish,
      onExitComplete: () => untrack(() => resolve(options))?.onExitComplete?.(),
    })
    controller.setElement(attached)
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })

  $effect(() => {
    const nextOpen = Boolean(open())
    controller?.setElement(attached)
    controller?.setOpen(nextOpen)
  })

  const attach: Attachment<Element> = (element) => {
    attached = element
    controller?.setElement(element)
    return () => {
      if (attached === element) attached = null
      controller?.setElement(null)
    }
  }

  return {
    subscribe: readonly(snapshotStore).subscribe,
    present: readonly(presentStore),
    state: readonly(stateStore),
    attach,
  }
}

export interface RowSelectionStore<K extends string | number = string> extends Readable<RowSelectionSnapshot<K>> {
  isSelected: (key: K) => boolean
  isDisabled: (key: K) => boolean
  toggle: (key: K, options?: { shiftKey?: boolean }) => K[]
  selectRange: (from: K, to: K) => K[]
  toggleAll: () => K[]
  selectAll: () => K[]
  clear: () => K[]
  setSelectedKeys: (keys: Iterable<K>) => K[]
}

/** Multi-row selection with Shift ranges, select-all/indeterminate state, and changing data. */
export function useRowSelection<K extends string | number = string>(
  options: MaybeGetter<RowSelectionOptions<K>>,
): RowSelectionStore<K> {
  const selection = new RowSelection(untrack(() => resolve(options)))
  let current = $state.raw(selection.snapshot)
  const store = writable(selection.snapshot)
  const publish = (next: RowSelectionSnapshot<K>) => {
    current = next
    store.set(next)
  }

  onMount(() => selection.subscribe(publish))

  $effect(() => {
    selection.sync(resolve(options))
    publish(selection.snapshot)
  })

  return {
    subscribe: readonly(store).subscribe,
    // Both read the current snapshot, so a template that calls them updates.
    isSelected: (key: K) => current.selectedSet.has(key),
    isDisabled: (key: K) => {
      void current
      return selection.isDisabled(key)
    },
    toggle: (key: K, opts?: { shiftKey?: boolean }) => selection.toggle(key, opts),
    selectRange: (from: K, to: K) => selection.selectRange(from, to),
    toggleAll: () => selection.toggleAll(),
    selectAll: () => selection.selectAll(),
    clear: () => selection.clear(),
    setSelectedKeys: (keys: Iterable<K>) => selection.setSelectedKeys(keys),
  }
}

/** Lock page scroll without layout jump, reference-counted across concurrent locks and safe on iOS Safari. */
export function useScrollLock(
  locked: MaybeGetter<boolean>,
  options?: MaybeGetter<ScrollLockOptions | undefined>,
): void {
  $effect(() => {
    if (!resolve(locked)) return
    return lockScroll(resolve(options))
  })
}

/** Track `window.visualViewport` dimensions and on-screen keyboard inset safely across SSR and hydration. */
export function useVisualViewport(
  options?: MaybeGetter<VisualViewportOptions | undefined>,
): Readable<VisualViewportState> {
  const store = writable<VisualViewportState>(SERVER_VISUAL_VIEWPORT)

  onMount(() => observeVisualViewport(
    (next) => store.set(next),
    () => untrack(() => resolve(options)) ?? {},
  ))

  return readonly(store)
}

export interface LongPressStore extends Readable<boolean> {
  readonly pressing: Readable<boolean>
  attach: Attachment<HTMLElement>
}

/** Detect sustained pointer or keyboard hold with move cancellation and click suppression. */
export function useLongPress(
  target?: () => HTMLElement | null | undefined,
  options?: MaybeGetter<LongPressOptions | undefined>,
): LongPressStore {
  const store = writable(false)
  const pressing = readonly(store)

  const bind = (element: HTMLElement) => observeLongPress(element, () => {
    const opts = untrack(() => resolve(options)) ?? {}
    return {
      ...opts,
      onPressingChange: (next) => {
        store.set(next)
        opts.onPressingChange?.(next)
      },
    }
  })

  if (target) {
    $effect(() => {
      const element = target()
      if (!element) {
        store.set(false)
        return
      }
      return bind(element)
    })
  }

  const attach: Attachment<HTMLElement> = (element) => bind(element)

  return {
    subscribe: pressing.subscribe,
    pressing,
    attach,
  }
}

export interface SwipeSnapshot {
  swiping: boolean
  direction: SwipeDirection | null
}

export interface SwipeStore extends Readable<SwipeSnapshot> {
  attach: Attachment<HTMLElement>
}

/** Detect swipe direction using passive listeners without breaking native scroll. */
export function useSwipe(
  target?: () => HTMLElement | null | undefined,
  options?: MaybeGetter<SwipeOptions | undefined>,
): SwipeStore {
  let current: SwipeSnapshot = { swiping: false, direction: null }
  const store = writable<SwipeSnapshot>(current)

  const set = (next: SwipeSnapshot) => {
    current = next
    store.set(next)
  }

  const bind = (element: HTMLElement) => observeSwipe(element, () => {
    const opts = untrack(() => resolve(options)) ?? {}
    return {
      ...opts,
      onSwipeStart: (event) => {
        set({ ...current, swiping: true })
        opts.onSwipeStart?.(event)
      },
      onSwipeMove: (detail) => {
        set({ swiping: true, direction: detail.direction })
        opts.onSwipeMove?.(detail)
      },
      onSwipe: (detail) => {
        set({ swiping: false, direction: detail.direction })
        opts.onSwipe?.(detail)
      },
      onSwipeCancel: () => {
        set({ ...current, swiping: false })
        opts.onSwipeCancel?.()
      },
    }
  })

  if (target) {
    $effect(() => {
      const element = target()
      if (!element) return
      return bind(element)
    })
  }

  const attach: Attachment<HTMLElement> = (element) => bind(element)

  return {
    subscribe: readonly(store).subscribe,
    attach,
  }
}

export interface PageDropStore extends Readable<boolean> {
  readonly dragging: Readable<boolean>
}

/** Listen for file drops anywhere on the page with file validation and visible overlay state. */
export function usePageDrop(options?: MaybeGetter<PageDropOptions | undefined>): PageDropStore {
  const store = writable(false)
  const dragging = readonly(store)

  const target = $derived(resolve(options)?.target)
  $effect(() => {
    return observePageDrop(() => {
      const opts = untrack(() => resolve(options)) ?? {}
      return {
        ...opts,
        target,
        onDraggingChange: (next) => {
          store.set(next)
          opts.onDraggingChange?.(next)
        },
      }
    })
  })

  return {
    subscribe: dragging.subscribe,
    dragging,
  }
}

/** Intercept pasted clipboard images while leaving plain-text pastes untouched. */
export function usePasteImage(options?: MaybeGetter<PasteImageOptions | undefined>): void {
  const target = $derived(resolve(options)?.target)
  $effect(() => {
    return observePasteImage(() => ({
      ...untrack(() => resolve(options)),
      target,
    }))
  })
}
