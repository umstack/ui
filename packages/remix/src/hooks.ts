import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  Announcer,
  CopyController,
  Debouncer,
  PresenceController,
  RowSelection,
  SERVER_VISUAL_VIEWPORT,
  bindHotkey,
  createStoredPreference,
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
  serializeStoredPreference,
  trapFocus,
} from '@umstack/core'
import { useI18n, type I18nHandle } from './i18n.js'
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
  SelectAllState,
  StoredPreferenceOptions,
  SwipeDirection,
  SwipeOptions,
  VisualViewportOptions,
  VisualViewportState,
} from '@umstack/core'

export { useMediaQuery, useReducedMotion } from './media-query.js'
export * from './state-hooks.js'
export type { StoredPreferenceOptions }

export type HookHandle = Pick<Handle, 'queueTask' | 'signal' | 'update'>

type MaybeAccessor<T> = T | (() => T)

function read<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

export interface UseDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface DisclosureResult {
  isOpen: () => boolean
  open: () => void
  close: () => void
  toggle: () => void
  setOpen: (next: boolean) => void
}

/** Call during setup and read `isOpen()` in the render closure. */
export function useDisclosure(handle: HookHandle, options: UseDisclosureOptions = {}): DisclosureResult {
  let opened = Boolean(options.defaultOpen)

  const setOpen = (next: boolean) => {
    const value = Boolean(next)
    if (handle.signal.aborted || opened === value) return
    opened = value
    options.onOpenChange?.(opened)
    void handle.update()
  }

  return {
    isOpen: () => opened,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!opened),
    setOpen,
  }
}

export interface UseCopyOptions {
  resetDelay?: MaybeAccessor<number>
  disabled?: MaybeAccessor<boolean>
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface CopyResult {
  state: () => CopyState
  copy: () => void
}

/** Call during setup, pass changing inputs as accessors, and read `state()` in the render closure. */
export function useCopy(
  handle: HookHandle,
  text: MaybeAccessor<string>,
  options: UseCopyOptions = {},
): CopyResult {
  const controller = new CopyController({
    text: () => read(text),
    disabled: () => Boolean(read(options.disabled)),
    resetDelay: () => read(options.resetDelay) ?? 2000,
    onStateChange: () => {
      if (!handle.signal.aborted) void handle.update()
    },
    onCopy: copiedText => options.onCopy?.(copiedText),
    onCopyError: (error, attemptedText) => options.onCopyError?.(error, attemptedText),
  })

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) {
      controller.dispose()
      return
    }
    signal.addEventListener('abort', () => controller.dispose(), { once: true })
  })

  return {
    state: () => controller.sync(false),
    copy: () => {
      if (!handle.signal.aborted) controller.copy()
    },
  }
}

/** Call during setup and read the returned accessor in the render closure. */
export function useDebouncedValue<T>(
  handle: HookHandle,
  value: () => T,
  delay: MaybeAccessor<number> = 300,
): () => T {
  let committed = value()
  let lastSeen = committed

  const debouncer = new Debouncer<T>(
    () => read(delay),
    next => {
      if (handle.signal.aborted || Object.is(committed, next)) return
      committed = next
      void handle.update()
    },
  )

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) {
      debouncer.cancel()
      return
    }
    signal.addEventListener('abort', () => debouncer.cancel(), { once: true })
  })

  return () => {
    const next = value()
    if (!Object.is(next, lastSeen)) {
      lastSeen = next
      if (!handle.signal.aborted) {
        handle.queueTask(() => {
          if (!handle.signal.aborted) debouncer.push(lastSeen)
        })
      }
    }
    return committed
  }
}

export interface UseHotkeyOptions {
  target?: EventTarget | null | undefined | (() => EventTarget | null | undefined)
  disabled?: MaybeAccessor<boolean>
  preventDefault?: boolean
  allowInInput?: boolean
}

/** Bind a keyboard shortcut on mount and release it when the component disposes. */
export function useHotkey(
  handle: HookHandle,
  hotkey: string,
  listener: (event: KeyboardEvent) => void,
  options: UseHotkeyOptions = {},
): void {
  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) return

    const target = typeof options.target === 'function' ? options.target() : options.target
    const stop = bindHotkey(
      hotkey,
      event => {
        if (!signal.aborted) listener(event)
      },
      {
        target: target ?? undefined,
        disabled: options.disabled === undefined ? undefined : () => Boolean(read(options.disabled)),
        preventDefault: options.preventDefault,
        allowInInput: options.allowInInput,
      },
    )
    signal.addEventListener('abort', stop, { once: true })
  })
}

export type ElementTargets =
  | Element
  | null
  | undefined
  | Iterable<Element | null | undefined>
  | (() => Element | null | undefined | Iterable<Element | null | undefined>)

export interface UseInteractOutsideOptions {
  disabled?: MaybeAccessor<boolean>
}

function normalizeTargets(targets: ElementTargets): Iterable<Element | null | undefined> {
  const value = typeof targets === 'function' ? targets() : targets
  if (value == null) return []
  if (typeof Element !== 'undefined' && value instanceof Element) return [value]
  if (Symbol.iterator in Object(value)) return value as Iterable<Element | null | undefined>
  return [value as Element]
}

/** Run `listener` on a completed pointer press outside all given elements. */
export function useInteractOutside(
  handle: HookHandle,
  targets: ElementTargets,
  listener: (event: PointerEvent) => void,
  options: UseInteractOutsideOptions = {},
): void {
  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) return

    const stop = observeInteractOutside(
      () => normalizeTargets(targets),
      event => {
        if (signal.aborted || read(options.disabled)) return
        listener(event)
      },
    )
    signal.addEventListener('abort', stop, { once: true })
  })
}

export interface ElementSizeResult {
  size: () => ElementSize
  mix: MixValue<Element>
}

/** Measure an element via `mix` or a target accessor, updating when its border-box size changes. */
export function useElementSize(
  handle: HookHandle,
  target?: Element | null | undefined | (() => Element | null | undefined),
): ElementSizeResult {
  let current: ElementSize = { width: 0, height: 0 }

  const observe = (element: Element, localSignal?: AbortSignal) => {
    const handleSignal = handle.signal
    if (handleSignal.aborted || localSignal?.aborted) return

    const stop = observeElementSize(element, next => {
      if (handleSignal.aborted || localSignal?.aborted) return
      if (current.width === next.width && current.height === next.height) return
      current = next
      void handle.update()
    })

    const cleanup = () => {
      stop()
      localSignal?.removeEventListener('abort', cleanup)
      handleSignal.removeEventListener('abort', cleanup)
    }
    localSignal?.addEventListener('abort', cleanup, { once: true })
    handleSignal.addEventListener('abort', cleanup, { once: true })
  }

  if (target !== undefined) {
    handle.queueTask(() => {
      if (handle.signal.aborted) return
      const element = typeof target === 'function' ? target() : target
      if (element) observe(element)
    })
  }

  const measureMix = ref((node: Element, signal: AbortSignal) => {
    observe(node, signal)
  })

  return {
    size: () => current,
    mix: measureMix,
  }
}

export interface AnnouncerResult {
  /** Pass `{ immediate: true }` for a message that must not wait for the minimum interval. */
  announce: (message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => void
}

/**
 * Announce status updates to assistive technologies and remove the live region on unmount.
 * `options` limits how often messages are spoken, for example `{ minInterval: 1000 }`. It is read once.
 */
export function useAnnouncer(handle: HookHandle, options?: AnnouncerOptions): AnnouncerResult {
  let announcer: Announcer | undefined
  const dispose = () => {
    announcer?.dispose()
    announcer = undefined
  }

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) {
      dispose()
      return
    }
    signal.addEventListener('abort', dispose, { once: true })
  })

  return {
    announce: (message: string, politeness: AnnouncementPoliteness = 'polite', messageOptions?: AnnounceOptions) => {
      if (handle.signal.aborted || typeof document === 'undefined') return
      announcer ??= new Announcer(options)
      announcer.announce(message, politeness, messageOptions)
    },
  }
}

const UNSET = Symbol('unset')

export interface StoredPreferenceResult<T> {
  value: () => T
  setValue: (next: T | ((previous: T) => T)) => void
  remove: () => void
}

/**
 * Hydration-stable preference synced across components and browser tabs,
 * tolerating blocked storage and damaged values. Call during setup and read
 * `value()` in the render closure; parsed objects keep identity until stored text changes.
 */
export function useStoredPreference<T>(
  handle: HookHandle,
  key: MaybeAccessor<string>,
  options: MaybeAccessor<StoredPreferenceOptions<T>>,
): StoredPreferenceResult<T> {
  let currentKey = read(key)
  let store = createStoredPreference(currentKey)
  let hydrated = false
  let raw: string | null = store.getServerSnapshot()
  let parsedValid = false
  let parsedKey: string | undefined
  let parsedRaw: string | null = null
  let parsedValue: T | typeof UNSET = UNSET
  let stop: (() => void) | undefined
  let abortBound = false

  const unsubscribe = () => {
    stop?.()
    stop = undefined
  }

  const subscribeCurrent = () => {
    unsubscribe()
    const boundKey = currentKey
    const boundStore = store
    stop = boundStore.subscribe(() => {
      if (handle.signal.aborted || currentKey !== boundKey) return
      const nextRaw = boundStore.getSnapshot()
      if (nextRaw === raw) return
      raw = nextRaw
      parsedValid = false
      void handle.update()
    })
  }

  const syncKey = () => {
    const nextKey = read(key)
    if (nextKey === currentKey) return
    currentKey = nextKey
    store = createStoredPreference(currentKey)
    parsedValid = false
    if (hydrated) {
      raw = store.getSnapshot()
      if (!handle.signal.aborted) subscribeCurrent()
    } else {
      raw = store.getServerSnapshot()
    }
  }

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    if (!abortBound) {
      abortBound = true
      handle.signal.addEventListener('abort', unsubscribe, { once: true })
    }
    hydrated = true
    syncKey()
    subscribeCurrent()
    const nextRaw = store.getSnapshot()
    if (nextRaw !== raw) {
      raw = nextRaw
      parsedValid = false
      void handle.update()
    }
  })

  return {
    value: () => {
      syncKey()
      const currentOptions = read(options)
      if (!hydrated) return currentOptions.defaultValue
      if (!parsedValid || parsedKey !== currentKey || parsedRaw !== raw) {
        parsedValue = parseStoredPreference<T | typeof UNSET>(raw, UNSET, currentOptions.parse)
        parsedKey = currentKey
        parsedRaw = raw
        parsedValid = true
      }
      return parsedValue === UNSET ? currentOptions.defaultValue : (parsedValue as T)
    },
    setValue: (next: T | ((previous: T) => T)) => {
      if (handle.signal.aborted) return
      syncKey()
      const currentOptions = read(options)
      const resolved = typeof next === 'function'
        ? (next as (previous: T) => T)(
            parseStoredPreference(store.getSnapshot(), currentOptions.defaultValue, currentOptions.parse),
          )
        : next
      store.set(serializeStoredPreference(resolved, currentOptions.serialize))
    },
    remove: () => {
      if (handle.signal.aborted) return
      syncKey()
      store.remove()
    },
  }
}

export type ElementTarget<T extends Element = HTMLElement> = T | null | undefined | (() => T | null | undefined)

export interface RovingFocusResult {
  mix: MixValue<HTMLElement>
}

/** Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function useRovingFocus(
  handle: HookHandle,
  target?: ElementTarget<HTMLElement>,
  options: MaybeAccessor<RovingFocusOptions> = {},
): RovingFocusResult {
  const bind = (node: HTMLElement, localSignal?: AbortSignal) => {
    const handleSignal = handle.signal
    if (handleSignal.aborted || localSignal?.aborted) return
    const stop = observeRovingFocus(node, () => read(options))
    const cleanup = () => {
      stop()
      localSignal?.removeEventListener('abort', cleanup)
      handleSignal.removeEventListener('abort', cleanup)
    }
    localSignal?.addEventListener('abort', cleanup, { once: true })
    handleSignal.addEventListener('abort', cleanup, { once: true })
  }

  if (target !== undefined) {
    handle.queueTask(() => {
      if (handle.signal.aborted) return
      const node = typeof target === 'function' ? target() : target
      if (node) bind(node)
    })
  }

  return {
    mix: ref((node: HTMLElement, signal: AbortSignal) => {
      bind(node, signal)
    }),
  }
}

export interface UseFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: MaybeAccessor<boolean>
}

export interface FocusTrapResult {
  readonly mix: MixValue<HTMLElement>
  sync: () => void
}

/** Trap Tab focus inside a non-modal container and restore focus when deactivated. */
export function useFocusTrap(
  handle: HookHandle,
  target?: ElementTarget<HTMLElement>,
  options: MaybeAccessor<UseFocusTrapOptions> = {},
): FocusTrapResult {
  let boundNode: HTMLElement | undefined
  let release: (() => void) | undefined
  let queued = false

  const resolveNode = (): HTMLElement | undefined => {
    if (boundNode) return boundNode
    if (target === undefined) return undefined
    return (typeof target === 'function' ? target() : target) ?? undefined
  }

  const apply = () => {
    queued = false
    if (handle.signal.aborted) {
      release?.()
      release = undefined
      return
    }
    const opts = read(options)
    const active = opts.active === undefined ? true : Boolean(read(opts.active))
    const node = resolveNode()
    if (!active || !node) {
      release?.()
      release = undefined
      return
    }
    if (!release) {
      release = trapFocus(node, () => read(options))
    }
  }

  const scheduleSync = () => {
    if (queued || handle.signal.aborted) return
    queued = true
    handle.queueTask(apply)
  }

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    handle.signal.addEventListener('abort', () => {
      release?.()
      release = undefined
    }, { once: true })
    apply()
  })

  const trapMix = ref((node: HTMLElement, signal: AbortSignal) => {
    boundNode = node
    apply()
    signal.addEventListener('abort', () => {
      if (boundNode === node) boundNode = undefined
      release?.()
      release = undefined
    }, { once: true })
  })

  return {
    get mix() {
      scheduleSync()
      return trapMix
    },
    sync: scheduleSync,
  }
}

export interface DragResult {
  state: () => DragState
  mix: MixValue<HTMLElement>
}

/** Mouse, touch, and keyboard dragging with live-region announcements. */
export function useDrag(
  handle: I18nHandle,
  target?: ElementTarget<HTMLElement>,
  options: MaybeAccessor<DragOptions> = {},
): DragResult {
  let current = initialDragState()
  const contextI18n = useI18n(handle)

  const bind = (node: HTMLElement, localSignal?: AbortSignal) => {
    const handleSignal = handle.signal
    if (handleSignal.aborted || localSignal?.aborted) return
    const stop = observeDrag(node, () => {
      const opts = read(options)
      return {
        ...opts,
        i18n: opts.i18n ?? contextI18n(),
        onStateChange: next => {
          if (handleSignal.aborted || localSignal?.aborted) return
          current = next
          opts.onStateChange?.(next)
          void handle.update()
        },
      }
    })
    const cleanup = () => {
      stop()
      localSignal?.removeEventListener('abort', cleanup)
      handleSignal.removeEventListener('abort', cleanup)
    }
    localSignal?.addEventListener('abort', cleanup, { once: true })
    handleSignal.addEventListener('abort', cleanup, { once: true })
  }

  if (target !== undefined) {
    handle.queueTask(() => {
      if (handle.signal.aborted) return
      const node = typeof target === 'function' ? target() : target
      if (node) bind(node)
    })
  }

  return {
    state: () => current,
    mix: ref((node: HTMLElement, signal: AbortSignal) => {
      bind(node, signal)
    }),
  }
}

export interface UsePresenceOptions {
  onExitComplete?: () => void
}

export interface PresenceResult {
  present: () => boolean
  state: () => PresenceState
  mix: MixValue<Element>
}

/** Keep an element mounted until its closing CSS animation or transition ends. */
export function usePresence(
  handle: HookHandle,
  open: MaybeAccessor<boolean>,
  options: MaybeAccessor<UsePresenceOptions> = {},
): PresenceResult {
  let syncing = false
  const controller = new PresenceController({
    open: Boolean(read(open)),
    onChange: () => {
      if (!syncing && !handle.signal.aborted) void handle.update()
    },
    onExitComplete: () => {
      const notify = () => {
        if (!handle.signal.aborted) read(options).onExitComplete?.()
      }
      // Without motion the close ends while the component renders, when the owner must not update yet.
      if (syncing) handle.queueTask(notify)
      else notify()
    },
  })

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) {
      controller.dispose()
      return
    }
    signal.addEventListener('abort', () => controller.dispose(), { once: true })
  })

  const sync = () => {
    if (handle.signal.aborted) return
    syncing = true
    try {
      controller.setOpen(Boolean(read(open)))
    } finally {
      syncing = false
    }
  }

  const presenceMix = ref((node: Element, signal: AbortSignal) => {
    controller.setElement(node)
    signal.addEventListener('abort', () => {
      controller.setElement(null)
    }, { once: true })
  })

  return {
    present: () => {
      sync()
      return controller.snapshot.present
    },
    state: () => {
      sync()
      return controller.snapshot.state
    },
    mix: presenceMix,
  }
}

export interface RowSelectionResult<K extends string | number = string> {
  snapshot: () => RowSelectionSnapshot<K>
  selectedKeys: () => readonly K[]
  selectedCount: () => number
  selectAllState: () => SelectAllState
  isAllSelected: () => boolean
  isIndeterminate: () => boolean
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
  handle: HookHandle,
  options: MaybeAccessor<RowSelectionOptions<K>>,
): RowSelectionResult<K> {
  const selection = new RowSelection(read(options))
  const stop = selection.subscribe(() => {
    if (!handle.signal.aborted) void handle.update()
  })

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) {
      stop()
      return
    }
    signal.addEventListener('abort', stop, { once: true })
  })

  const sync = () => {
    selection.sync(read(options))
    return selection.snapshot
  }

  return {
    snapshot: () => sync(),
    selectedKeys: () => sync().selectedKeys,
    selectedCount: () => sync().selectedCount,
    selectAllState: () => sync().selectAllState,
    isAllSelected: () => sync().isAllSelected,
    isIndeterminate: () => sync().isIndeterminate,
    isSelected: (key: K) => {
      sync()
      return selection.isSelected(key)
    },
    isDisabled: (key: K) => {
      sync()
      return selection.isDisabled(key)
    },
    toggle: (key: K, opts?: { shiftKey?: boolean }) => {
      sync()
      return selection.toggle(key, opts)
    },
    selectRange: (from: K, to: K) => {
      sync()
      return selection.selectRange(from, to)
    },
    toggleAll: () => {
      sync()
      return selection.toggleAll()
    },
    selectAll: () => {
      sync()
      return selection.selectAll()
    },
    clear: () => {
      sync()
      return selection.clear()
    },
    setSelectedKeys: (keys: Iterable<K>) => {
      sync()
      return selection.setSelectedKeys(keys)
    },
  }
}

export interface ScrollLockResult {
  sync: () => void
}

/** Lock page scroll without layout jump, reference-counted across concurrent locks and safe on iOS Safari. */
export function useScrollLock(
  handle: HookHandle,
  locked: MaybeAccessor<boolean>,
  options: MaybeAccessor<ScrollLockOptions> = {},
): ScrollLockResult {
  let release: (() => void) | undefined
  let queued = false

  const apply = () => {
    queued = false
    if (handle.signal.aborted) {
      release?.()
      release = undefined
      return
    }
    const wantLock = Boolean(read(locked))
    if (wantLock && !release) {
      release = lockScroll(read(options))
    } else if (!wantLock && release) {
      release()
      release = undefined
    }
  }

  const sync = () => {
    if (queued || handle.signal.aborted) return
    queued = true
    handle.queueTask(apply)
  }

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    handle.signal.addEventListener('abort', () => {
      release?.()
      release = undefined
    }, { once: true })
    apply()
  })

  return { sync }
}

/** Track `window.visualViewport` dimensions and on-screen keyboard inset safely across SSR and hydration. */
export function useVisualViewport(
  handle: HookHandle,
  options: MaybeAccessor<VisualViewportOptions> = {},
): () => VisualViewportState {
  let current: VisualViewportState = SERVER_VISUAL_VIEWPORT

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) return
    const stop = observeVisualViewport(
      next => {
        if (signal.aborted) return
        current = next
        void handle.update()
      },
      () => read(options),
    )
    signal.addEventListener('abort', stop, { once: true })
  })

  return () => current
}

export interface LongPressResult {
  pressing: () => boolean
  mix: MixValue<HTMLElement>
}

/** Detect sustained pointer or keyboard hold with move cancellation and click suppression. */
export function useLongPress(
  handle: HookHandle,
  target?: ElementTarget<HTMLElement>,
  options: MaybeAccessor<LongPressOptions> = {},
): LongPressResult {
  let pressing = false

  const bind = (node: HTMLElement, localSignal?: AbortSignal) => {
    const handleSignal = handle.signal
    if (handleSignal.aborted || localSignal?.aborted) return
    const stop = observeLongPress(node, () => {
      const opts = read(options)
      return {
        ...opts,
        onPressingChange: next => {
          if (handleSignal.aborted || localSignal?.aborted) return
          pressing = next
          opts.onPressingChange?.(next)
          void handle.update()
        },
      }
    })
    const cleanup = () => {
      stop()
      localSignal?.removeEventListener('abort', cleanup)
      handleSignal.removeEventListener('abort', cleanup)
    }
    localSignal?.addEventListener('abort', cleanup, { once: true })
    handleSignal.addEventListener('abort', cleanup, { once: true })
  }

  if (target !== undefined) {
    handle.queueTask(() => {
      if (handle.signal.aborted) return
      const node = typeof target === 'function' ? target() : target
      if (node) bind(node)
    })
  }

  return {
    pressing: () => pressing,
    mix: ref((node: HTMLElement, signal: AbortSignal) => {
      bind(node, signal)
    }),
  }
}

export interface SwipeResult {
  swiping: () => boolean
  direction: () => SwipeDirection | null
  mix: MixValue<HTMLElement>
}

/** Detect swipe direction using passive listeners without breaking native scroll. */
export function useSwipe(
  handle: HookHandle,
  target?: ElementTarget<HTMLElement>,
  options: MaybeAccessor<SwipeOptions> = {},
): SwipeResult {
  let swiping = false
  let direction: SwipeDirection | null = null

  const bind = (node: HTMLElement, localSignal?: AbortSignal) => {
    const handleSignal = handle.signal
    if (handleSignal.aborted || localSignal?.aborted) return
    const stop = observeSwipe(node, () => {
      const opts = read(options)
      return {
        ...opts,
        onSwipeStart: event => {
          if (handleSignal.aborted || localSignal?.aborted) return
          swiping = true
          opts.onSwipeStart?.(event)
          void handle.update()
        },
        onSwipeMove: detail => {
          if (handleSignal.aborted || localSignal?.aborted) return
          opts.onSwipeMove?.(detail)
          if (direction === detail.direction) return
          direction = detail.direction
          void handle.update()
        },
        onSwipe: detail => {
          if (handleSignal.aborted || localSignal?.aborted) return
          swiping = false
          direction = detail.direction
          opts.onSwipe?.(detail)
          void handle.update()
        },
        onSwipeCancel: () => {
          if (handleSignal.aborted || localSignal?.aborted) return
          swiping = false
          opts.onSwipeCancel?.()
          void handle.update()
        },
      }
    })
    const cleanup = () => {
      stop()
      localSignal?.removeEventListener('abort', cleanup)
      handleSignal.removeEventListener('abort', cleanup)
    }
    localSignal?.addEventListener('abort', cleanup, { once: true })
    handleSignal.addEventListener('abort', cleanup, { once: true })
  }

  if (target !== undefined) {
    handle.queueTask(() => {
      if (handle.signal.aborted) return
      const node = typeof target === 'function' ? target() : target
      if (node) bind(node)
    })
  }

  return {
    swiping: () => swiping,
    direction: () => direction,
    mix: ref((node: HTMLElement, signal: AbortSignal) => {
      bind(node, signal)
    }),
  }
}

export interface PageDropResult {
  dragging: () => boolean
}

/** Listen for file drops anywhere on the page with file validation and visible overlay state. */
export function usePageDrop(
  handle: HookHandle,
  options: MaybeAccessor<PageDropOptions> = {},
): PageDropResult {
  let dragging = false

  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) return
    const stop = observePageDrop(() => {
      const opts = read(options)
      return {
        ...opts,
        onDraggingChange: next => {
          if (signal.aborted) return
          dragging = next
          opts.onDraggingChange?.(next)
          void handle.update()
        },
      }
    })
    signal.addEventListener('abort', stop, { once: true })
  })

  return {
    dragging: () => dragging,
  }
}

/** Intercept pasted clipboard images while leaving plain-text pastes untouched. */
export function usePasteImage(
  handle: HookHandle,
  options: MaybeAccessor<PasteImageOptions> = {},
): void {
  handle.queueTask(() => {
    const signal = handle.signal
    if (signal.aborted) return
    const stop = observePasteImage(() => read(options))
    signal.addEventListener('abort', stop, { once: true })
  })
}

export type {
  DragOptions,
  DragState,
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
  SelectAllState,
  SwipeDirection,
  SwipeOptions,
  VisualViewportOptions,
  VisualViewportState,
}
