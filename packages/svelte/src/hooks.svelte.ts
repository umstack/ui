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
  observeElementSize,
  observeInteractOutside,
  parseStoredPreference,
  serializeStoredPreference,
} from '@umstack/core'
import type {
  AnnounceOptions,
  AnnouncementPoliteness,
  AnnouncerOptions,
  CopyState,
  ElementSize,
  StoredPreferenceOptions,
  StoredPreferenceStore,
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
