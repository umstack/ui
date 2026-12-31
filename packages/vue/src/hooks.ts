import {
  computed,
  onMounted,
  onUnmounted,
  readonly,
  ref,
  shallowRef,
  toValue,
  unref,
  watch,
} from 'vue'
import type { MaybeRef, MaybeRefOrGetter, Ref, WatchStopHandle, WritableComputedRef } from 'vue'
import {
  Announcer,
  CopyController,
  Debouncer,
  PresenceController,
  RowSelection,
  SERVER_VISUAL_VIEWPORT,
  bindHotkey,
  createMediaQuery,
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
  reducedMotionQuery,
  serializeStoredPreference,
  trapFocus,
} from '@umstack/core'
import { useI18n } from './i18n.js'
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
  StoredPreferenceStore,
  SwipeDirection,
  SwipeOptions,
  VisualViewportOptions,
  VisualViewportState,
} from '@umstack/core'

export type {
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
}
export * from './state-hooks.js'

export interface UseDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface UseDisclosureReturn {
  isOpen: Readonly<Ref<boolean>>
  open: () => void
  close: () => void
  toggle: () => void
  setOpen: (value: boolean) => void
}

export interface UseCopyOptions {
  resetDelay?: MaybeRefOrGetter<number | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface UseCopyReturn {
  state: Readonly<Ref<CopyState>>
  copy: () => void
}

export interface UseHotkeyOptions {
  target?: MaybeRefOrGetter<EventTarget | null | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  preventDefault?: MaybeRefOrGetter<boolean | undefined>
  allowInInput?: MaybeRefOrGetter<boolean | undefined>
}

export type InteractOutsideTarget =
  | MaybeRefOrGetter<Element | null | undefined>
  | MaybeRefOrGetter<Iterable<MaybeRefOrGetter<Element | null | undefined>> | null | undefined>

export interface UseInteractOutsideOptions {
  disabled?: MaybeRefOrGetter<boolean | undefined>
}

export interface UseElementSizeReturn {
  width: Readonly<Ref<number>>
  height: Readonly<Ref<number>>
}

/** Call in setup to observe a media query while the component is mounted. */
export function useMediaQuery(query: MaybeRefOrGetter<string>, fallback = false): Readonly<Ref<boolean>> {
  const matches = ref(fallback)
  let stopWatch: WatchStopHandle | undefined
  let stopQuery: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => toValue(query),
      next => {
        stopQuery?.()
        stopQuery = createMediaQuery(next, fallback).subscribe(value => { matches.value = value })
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopQuery?.()
    stopQuery = undefined
  })
  return readonly(matches)
}

export function useReducedMotion(): Readonly<Ref<boolean>> {
  return useMediaQuery(reducedMotionQuery, true)
}

export function useDisclosure(options: UseDisclosureOptions = {}): UseDisclosureReturn {
  // Plain copy for the actions, so an effect that opens the disclosure does not track it.
  let current = Boolean(options.defaultOpen)
  const state = ref(current)
  const setOpen = (next: boolean) => {
    const value = Boolean(next)
    if (current === value) return
    current = value
    state.value = value
    options.onOpenChange?.(value)
  }
  return {
    isOpen: readonly(state),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!current),
    setOpen,
  }
}

export function useCopy(text: MaybeRefOrGetter<string>, options: UseCopyOptions = {}): UseCopyReturn {
  const state = ref<CopyState>('idle')
  let controller: CopyController | undefined
  let stopWatch: WatchStopHandle | undefined
  onMounted(() => {
    controller = new CopyController({
      text: () => toValue(text),
      disabled: () => Boolean(toValue(options.disabled)),
      resetDelay: () => toValue(options.resetDelay) ?? 2000,
      onStateChange: next => { state.value = next },
      onCopy: copied => options.onCopy?.(copied),
      onCopyError: (error, attempted) => options.onCopyError?.(error, attempted),
    })
    stopWatch = watch(
      () => [toValue(text), Boolean(toValue(options.disabled))] as const,
      () => { controller?.sync() },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    controller?.dispose()
    controller = undefined
  })
  return {
    state: readonly(state),
    copy: () => { controller?.copy() },
  }
}

export function useDebouncedValue<T>(
  value: MaybeRefOrGetter<T>,
  delay: MaybeRefOrGetter<number> = 300,
): Readonly<Ref<T>> {
  const debounced = shallowRef<T>(toValue(value))
  let debouncer: Debouncer<T> | undefined
  let stopWatch: WatchStopHandle | undefined
  onMounted(() => {
    debounced.value = toValue(value)
    debouncer = new Debouncer<T>(
      () => toValue(delay),
      next => { debounced.value = next },
    )
    stopWatch = watch(
      () => toValue(value),
      next => { debouncer?.push(next) },
      { flush: 'sync' },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    debouncer?.cancel()
    debouncer = undefined
  })
  return computed(() => debounced.value)
}

export function useHotkey(
  hotkey: MaybeRefOrGetter<string>,
  listener: MaybeRef<(event: KeyboardEvent) => void>,
  options: UseHotkeyOptions = {},
): void {
  const hasCustomTarget = options.target !== undefined
  let stopWatch: WatchStopHandle | undefined
  let unbind: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => [
        toValue(hotkey),
        hasCustomTarget ? toValue(options.target) : undefined,
        toValue(options.preventDefault),
        toValue(options.allowInInput),
      ] as const,
      ([currentHotkey, currentTarget, preventDefault, allowInInput]) => {
        unbind?.()
        unbind = undefined
        if (hasCustomTarget && !currentTarget) return
        unbind = bindHotkey(
          currentHotkey,
          event => { unref(listener)(event) },
          {
            target: currentTarget ?? undefined,
            disabled: () => Boolean(toValue(options.disabled)),
            preventDefault,
            allowInInput,
          },
        )
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    unbind?.()
    unbind = undefined
  })
}

function resolveElements(targets: InteractOutsideTarget): Element[] {
  const value = toValue(targets)
  if (!value) return []
  if (typeof Element !== 'undefined' && value instanceof Element) return [value]
  const elements: Element[] = []
  for (const item of value as Iterable<MaybeRefOrGetter<Element | null | undefined>>) {
    const element = toValue(item)
    if (typeof Element !== 'undefined' && element instanceof Element) elements.push(element)
  }
  return elements
}

export function useInteractOutside(
  targets: InteractOutsideTarget,
  listener: MaybeRef<(event: PointerEvent) => void>,
  options: UseInteractOutsideOptions = {},
): void {
  let stopWatch: WatchStopHandle | undefined
  let stopObserve: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => Boolean(toValue(options.disabled)),
      disabled => {
        stopObserve?.()
        stopObserve = undefined
        if (disabled) return
        stopObserve = observeInteractOutside(
          () => resolveElements(targets),
          event => { unref(listener)(event) },
        )
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserve?.()
    stopObserve = undefined
  })
}

export function useElementSize(target: MaybeRefOrGetter<Element | null | undefined>): UseElementSizeReturn {
  const width = ref(0)
  const height = ref(0)
  let stopWatch: WatchStopHandle | undefined
  let stopObserver: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => toValue(target),
      element => {
        stopObserver?.()
        stopObserver = undefined
        if (!element) {
          width.value = 0
          height.value = 0
          return
        }
        stopObserver = observeElementSize(element, size => {
          width.value = size.width
          height.value = size.height
        })
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserver?.()
    stopObserver = undefined
  })
  return {
    width: readonly(width),
    height: readonly(height),
  }
}

export interface UseAnnouncerReturn {
  /** Pass `{ immediate: true }` for a message that must not wait for the minimum interval. */
  announce: (message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => void
}

/** `options` limits how often messages are spoken, for example `{ minInterval: 1000 }`. It is read once. */
export function useAnnouncer(options?: AnnouncerOptions): UseAnnouncerReturn {
  let announcer: Announcer | undefined
  onMounted(() => {
    announcer = new Announcer(options)
  })
  onUnmounted(() => {
    announcer?.dispose()
    announcer = undefined
  })
  return {
    announce: (message, politeness, options) => { announcer?.announce(message, politeness, options) },
  }
}

export interface UseStoredPreferenceReturn<T> {
  value: WritableComputedRef<T>
  setValue: (next: T | ((previous: T) => T)) => void
  remove: () => void
}

const UNSET = Symbol('unset')

/**
 * Hydration-stable preference synced across components and browser tabs,
 * tolerating blocked storage and damaged values. The parsed value keeps its
 * object identity until the stored text changes.
 */
export function useStoredPreference<T>(
  key: MaybeRefOrGetter<string>,
  options: MaybeRefOrGetter<StoredPreferenceOptions<T>>,
): UseStoredPreferenceReturn<T> {
  let activeKey = toValue(key)
  const storeRef = shallowRef<StoredPreferenceStore>(createStoredPreference(activeKey))
  // Start unset so SSR and initial hydration read defaultValue before reconciling with localStorage.
  const raw = shallowRef<string | null>(null)

  let cachedStore: StoredPreferenceStore | undefined
  let cachedRaw: string | null = null
  let hasCached = false
  let cachedParsed: T | typeof UNSET = UNSET

  function resolveStore(): StoredPreferenceStore {
    const nextKey = toValue(key)
    if (nextKey !== activeKey) {
      activeKey = nextKey
      storeRef.value = createStoredPreference(nextKey)
    }
    return storeRef.value
  }

  const parsed = computed<T | typeof UNSET>(() => {
    const currentStore = storeRef.value
    const currentRaw = raw.value
    if (hasCached && currentStore === cachedStore && currentRaw === cachedRaw) {
      return cachedParsed
    }
    cachedStore = currentStore
    cachedRaw = currentRaw
    hasCached = true
    cachedParsed = parseStoredPreference<T | typeof UNSET>(currentRaw, UNSET, toValue(options).parse)
    return cachedParsed
  })

  function setValue(next: T | ((previous: T) => T)) {
    const store = resolveStore()
    const { defaultValue, parse, serialize } = toValue(options)
    const resolved = typeof next === 'function'
      ? (next as (previous: T) => T)(parseStoredPreference(store.getSnapshot(), defaultValue, parse))
      : next
    store.set(serializeStoredPreference(resolved, serialize))
  }

  function remove() {
    resolveStore().remove()
  }

  const value = computed<T>({
    get: () => (parsed.value === UNSET ? toValue(options).defaultValue : (parsed.value as T)),
    set: (next) => { setValue(next) },
  })

  let stopWatch: WatchStopHandle | undefined
  let stopStore: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(key),
      (nextKey) => {
        stopStore?.()
        if (nextKey !== activeKey) {
          activeKey = nextKey
          storeRef.value = createStoredPreference(nextKey)
        }
        const store = storeRef.value
        raw.value = store.getSnapshot()
        stopStore = store.subscribe(() => {
          raw.value = store.getSnapshot()
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopStore?.()
    stopStore = undefined
  })

  return { value, setValue, remove }
}

/** Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function useRovingFocus(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<RovingFocusOptions | undefined>,
): void {
  let stopWatch: WatchStopHandle | undefined
  let stopRoving: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => toValue(target),
      element => {
        stopRoving?.()
        stopRoving = undefined
        if (!element) return
        stopRoving = observeRovingFocus(element, () => toValue(options) ?? {})
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopRoving?.()
    stopRoving = undefined
  })
}

export interface UseFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: MaybeRefOrGetter<boolean | undefined>
}

/** Trap Tab focus inside a non-modal container and restore focus when deactivated. */
export function useFocusTrap(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<UseFocusTrapOptions | undefined>,
): void {
  let stopWatch: WatchStopHandle | undefined
  let release: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      // Two sources, so another option that changes does not restart the trap and move focus.
      [() => toValue(target), () => Boolean(toValue(toValue(options)?.active) ?? true)],
      ([element, active]) => {
        release?.()
        release = undefined
        if (!element || !active) return
        release = trapFocus(element, () => toValue(options) ?? {})
      },
      // After the DOM update: a panel that the same change shows can take focus only then.
      { immediate: true, flush: 'post' },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    release?.()
    release = undefined
  })
}

/** Mouse, touch, and keyboard dragging with live-region announcements. */
export function useDrag(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<DragOptions | undefined>,
): Readonly<Ref<DragState>> {
  const state = shallowRef<DragState>(initialDragState())
  const contextI18n = useI18n()
  let stopWatch: WatchStopHandle | undefined
  let stopDrag: (() => void) | undefined
  onMounted(() => {
    stopWatch = watch(
      () => toValue(target),
      element => {
        stopDrag?.()
        stopDrag = undefined
        if (!element) return
        stopDrag = observeDrag(element, () => {
          const opts = toValue(options) ?? {}
          return {
            ...opts,
            i18n: opts.i18n ?? contextI18n.value,
            onStateChange: next => {
              state.value = next
              opts.onStateChange?.(next)
            },
          }
        })
      },
      { immediate: true },
    )
  })
  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopDrag?.()
    stopDrag = undefined
  })
  return computed(() => state.value)
}

export interface UsePresenceOptions {
  onExitComplete?: () => void
}

export interface UsePresenceReturn {
  present: Readonly<Ref<boolean>>
  state: Readonly<Ref<PresenceState>>
}

/** Keep an element mounted until its closing CSS animation or transition ends. */
export function usePresence(
  open: MaybeRefOrGetter<boolean>,
  target: MaybeRefOrGetter<Element | null | undefined>,
  options: UsePresenceOptions = {},
): UsePresenceReturn {
  const initialOpen = Boolean(toValue(open))
  const present = ref(initialOpen)
  const state = ref<PresenceState>(initialOpen ? 'open' : 'closed')
  let controller: PresenceController | undefined
  let stopOpen: WatchStopHandle | undefined
  let stopTarget: WatchStopHandle | undefined

  onMounted(() => {
    controller = new PresenceController({
      open: Boolean(toValue(open)),
      onChange: next => {
        present.value = next.present
        state.value = next.state
      },
      onExitComplete: () => options.onExitComplete?.(),
    })
    stopTarget = watch(
      () => toValue(target),
      element => {
        controller?.setElement(element ?? null)
      },
      { immediate: true, flush: 'post' },
    )
    stopOpen = watch(
      () => Boolean(toValue(open)),
      nextOpen => {
        controller?.setElement(toValue(target) ?? null)
        controller?.setOpen(nextOpen)
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopOpen?.()
    stopTarget?.()
    stopOpen = undefined
    stopTarget = undefined
    controller?.dispose()
    controller = undefined
  })

  return {
    present: readonly(present),
    state: readonly(state),
  }
}

export interface UseRowSelectionReturn<K extends string | number = string> {
  snapshot: Readonly<Ref<RowSelectionSnapshot<K>>>
  selectedKeys: Readonly<Ref<readonly K[]>>
  selectedCount: Readonly<Ref<number>>
  selectAllState: Readonly<Ref<SelectAllState>>
  isAllSelected: Readonly<Ref<boolean>>
  isIndeterminate: Readonly<Ref<boolean>>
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
  options: MaybeRefOrGetter<RowSelectionOptions<K>>,
): UseRowSelectionReturn<K> {
  const selection = new RowSelection(toValue(options))
  const snap = shallowRef<RowSelectionSnapshot<K>>(selection.snapshot)

  const stopSub = selection.subscribe(next => {
    snap.value = next
  })

  const stopWatch = watch(
    // Copy the lists, so an array that the owner changes in place, such as with `push`, is tracked too.
    () => {
      const { keys, disabledKeys, selectedKeys, ...rest } = toValue(options)
      return {
        ...rest,
        keys: [...keys],
        disabledKeys: disabledKeys && [...disabledKeys],
        selectedKeys: selectedKeys && [...selectedKeys],
      }
    },
    nextOpts => {
      selection.sync(nextOpts)
      snap.value = selection.snapshot
    },
    { flush: 'sync' },
  )

  onUnmounted(() => {
    stopWatch()
    stopSub()
  })

  return {
    snapshot: computed(() => snap.value),
    selectedKeys: computed(() => snap.value.selectedKeys),
    selectedCount: computed(() => snap.value.selectedCount),
    selectAllState: computed(() => snap.value.selectAllState),
    isAllSelected: computed(() => snap.value.isAllSelected),
    isIndeterminate: computed(() => snap.value.isIndeterminate),
    isSelected: (key: K) => snap.value.selectedSet.has(key),
    isDisabled: (key: K) => {
      // The snapshot is replaced whenever the options change, which makes this read reactive.
      void snap.value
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
  locked: MaybeRefOrGetter<boolean>,
  options?: MaybeRefOrGetter<ScrollLockOptions | undefined>,
): void {
  let stopWatch: WatchStopHandle | undefined
  let release: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      [() => Boolean(toValue(locked)), () => toValue(options)],
      ([isLocked, opts]) => {
        release?.()
        release = undefined
        if (!isLocked) return
        release = lockScroll(opts)
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    release?.()
    release = undefined
  })
}

/** Track `window.visualViewport` dimensions and on-screen keyboard inset safely across SSR and hydration. */
export function useVisualViewport(
  options?: MaybeRefOrGetter<VisualViewportOptions | undefined>,
): Readonly<Ref<VisualViewportState>> {
  const state = shallowRef<VisualViewportState>(SERVER_VISUAL_VIEWPORT)
  let stopObserve: (() => void) | undefined

  onMounted(() => {
    stopObserve = observeVisualViewport(
      next => { state.value = next },
      () => toValue(options) ?? {},
    )
  })

  onUnmounted(() => {
    stopObserve?.()
    stopObserve = undefined
  })

  return computed(() => state.value)
}

export interface UseLongPressReturn {
  pressing: Readonly<Ref<boolean>>
}

/** Detect sustained pointer or keyboard hold with move cancellation and click suppression. */
export function useLongPress(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<LongPressOptions | undefined>,
): UseLongPressReturn {
  const pressing = ref(false)
  let stopWatch: WatchStopHandle | undefined
  let stopObserve: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(target),
      element => {
        stopObserve?.()
        stopObserve = undefined
        pressing.value = false
        if (!element) return
        stopObserve = observeLongPress(element, () => {
          const opts = toValue(options) ?? {}
          return {
            ...opts,
            onPressingChange: next => {
              pressing.value = next
              opts.onPressingChange?.(next)
            },
          }
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserve?.()
    stopObserve = undefined
  })

  return { pressing: readonly(pressing) }
}

export interface UseSwipeReturn {
  swiping: Readonly<Ref<boolean>>
  direction: Readonly<Ref<SwipeDirection | null>>
}

/** Detect swipe direction using passive listeners without breaking native scroll. */
export function useSwipe(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<SwipeOptions | undefined>,
): UseSwipeReturn {
  const swiping = ref(false)
  const direction = ref<SwipeDirection | null>(null)
  let stopWatch: WatchStopHandle | undefined
  let stopObserve: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(target),
      element => {
        stopObserve?.()
        stopObserve = undefined
        swiping.value = false
        if (!element) return
        stopObserve = observeSwipe(element, () => {
          const opts = toValue(options) ?? {}
          return {
            ...opts,
            onSwipeStart: event => {
              swiping.value = true
              opts.onSwipeStart?.(event)
            },
            onSwipeMove: detail => {
              direction.value = detail.direction
              opts.onSwipeMove?.(detail)
            },
            onSwipe: detail => {
              swiping.value = false
              direction.value = detail.direction
              opts.onSwipe?.(detail)
            },
            onSwipeCancel: () => {
              swiping.value = false
              opts.onSwipeCancel?.()
            },
          }
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserve?.()
    stopObserve = undefined
  })

  return {
    swiping: readonly(swiping),
    direction: readonly(direction),
  }
}

export interface UsePageDropReturn {
  dragging: Readonly<Ref<boolean>>
}

/** Listen for file drops anywhere on the page with file validation and visible overlay state. */
export function usePageDrop(options?: MaybeRefOrGetter<PageDropOptions | undefined>): UsePageDropReturn {
  const dragging = ref(false)
  let stopWatch: WatchStopHandle | undefined
  let stopObserve: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(options)?.target,
      target => {
        stopObserve?.()
        stopObserve = undefined
        stopObserve = observePageDrop(() => {
          const opts = toValue(options) ?? {}
          return {
            ...opts,
            target,
            onDraggingChange: next => {
              dragging.value = next
              opts.onDraggingChange?.(next)
            },
          }
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserve?.()
    stopObserve = undefined
  })

  return { dragging: readonly(dragging) }
}

/** Intercept pasted clipboard images while leaving plain-text pastes untouched. */
export function usePasteImage(options?: MaybeRefOrGetter<PasteImageOptions | undefined>): void {
  let stopWatch: WatchStopHandle | undefined
  let stopObserve: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(options)?.target,
      target => {
        stopObserve?.()
        stopObserve = undefined
        stopObserve = observePasteImage(() => ({
          ...toValue(options),
          target,
        }))
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    stopObserve?.()
    stopObserve = undefined
  })
}
