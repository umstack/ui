import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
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
  SwipeDirection,
  SwipeOptions,
  VisualViewportOptions,
  VisualViewportState,
} from '@umstack/core'

export { useMediaQuery, useReducedMotion } from './media-query.js'
export * from './state-hooks.js'
export type { StoredPreferenceOptions }

export interface UseDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface DisclosureResult {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
  setOpen: (next: boolean | ((previous: boolean) => boolean)) => void
}

export function useDisclosure(options?: UseDisclosureOptions): DisclosureResult {
  const initial = Boolean(options?.defaultOpen)
  const [isOpen, setIsOpen] = useState(initial)
  const openRef = useRef(initial)
  const onOpenChangeRef = useRef(options?.onOpenChange)

  useEffect(() => {
    onOpenChangeRef.current = options?.onOpenChange
  })

  const setOpen = useCallback((next: boolean | ((previous: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(openRef.current) : next
    if (resolved === openRef.current) return
    openRef.current = resolved
    setIsOpen(resolved)
    onOpenChangeRef.current?.(resolved)
  }, [])

  const open = useCallback(() => setOpen(true), [setOpen])
  const close = useCallback(() => setOpen(false), [setOpen])
  const toggle = useCallback(() => setOpen(previous => !previous), [setOpen])

  return { isOpen, open, close, toggle, setOpen }
}

export interface UseCopyOptions {
  resetDelay?: number
  disabled?: boolean
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface CopyResult {
  state: CopyState
  copy: () => void
}

export function useCopy(text: string, options?: UseCopyOptions): CopyResult {
  const [state, setState] = useState<CopyState>('idle')
  const latestRef = useRef({ text, options })
  const controllerRef = useRef<CopyController | undefined>(undefined)

  useEffect(() => {
    latestRef.current = { text, options }
    controllerRef.current?.sync()
  })

  useEffect(() => {
    const controller = new CopyController({
      text: () => latestRef.current.text,
      disabled: () => Boolean(latestRef.current.options?.disabled),
      resetDelay: () => latestRef.current.options?.resetDelay ?? 2000,
      onStateChange: setState,
      onCopy: copied => latestRef.current.options?.onCopy?.(copied),
      onCopyError: (error, copied) => latestRef.current.options?.onCopyError?.(error, copied),
    })
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = undefined
    }
  }, [])

  const copy = useCallback(() => {
    controllerRef.current?.copy()
  }, [])

  return { state, copy }
}

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  const delayRef = useRef(delay)
  const debouncerRef = useRef<Debouncer<T> | undefined>(undefined)
  const valueRef = useRef(value)
  const mountedRef = useRef(false)

  useEffect(() => {
    delayRef.current = delay
  })

  useEffect(() => {
    const debouncer = new Debouncer<T>(() => delayRef.current, setDebounced)
    debouncerRef.current = debouncer
    return () => {
      debouncer.cancel()
      debouncerRef.current = undefined
    }
  }, [])

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      valueRef.current = value
      return
    }
    if (Object.is(valueRef.current, value)) return
    valueRef.current = value
    debouncerRef.current?.push(value)
  }, [value])

  return debounced
}

export interface UseHotkeyOptions {
  target?: EventTarget | RefObject<EventTarget | null> | null
  disabled?: boolean
  preventDefault?: boolean
  allowInInput?: boolean
}

export function useHotkey(
  hotkey: string,
  listener: (event: KeyboardEvent) => void,
  options?: UseHotkeyOptions,
): void {
  const listenerRef = useRef(listener)
  const disabledRef = useRef(Boolean(options?.disabled))

  useEffect(() => {
    listenerRef.current = listener
    disabledRef.current = Boolean(options?.disabled)
  })

  const targetOption = options?.target
  const preventDefault = options?.preventDefault
  const allowInInput = options?.allowInInput

  useEffect(() => {
    const target = targetOption && 'current' in targetOption
      ? targetOption.current ?? undefined
      : targetOption ?? undefined
    if (targetOption !== undefined && !target) return
    return bindHotkey(hotkey, event => listenerRef.current(event), {
      target,
      disabled: () => disabledRef.current,
      preventDefault,
      allowInInput,
    })
  }, [hotkey, targetOption, preventDefault, allowInInput])
}

export type InteractOutsideTarget = RefObject<Element | null> | Element | null | undefined

export interface UseInteractOutsideOptions {
  disabled?: boolean
}

export function useInteractOutside(
  targets: readonly InteractOutsideTarget[],
  listener: (event: PointerEvent) => void,
  options?: UseInteractOutsideOptions,
): void {
  const targetsRef = useRef(targets)
  const listenerRef = useRef(listener)

  useEffect(() => {
    targetsRef.current = targets
    listenerRef.current = listener
  })

  const disabled = Boolean(options?.disabled)

  useEffect(() => {
    if (disabled) return
    return observeInteractOutside(
      () => targetsRef.current.map(target => (target && 'current' in target ? target.current : target)),
      event => listenerRef.current(event),
    )
  }, [disabled])
}

export interface ElementSizeResult<T extends Element = HTMLElement> extends ElementSize {
  ref: (node: T | null) => (() => void) | void
}

export function useElementSize<T extends Element = HTMLElement>(): ElementSizeResult<T> {
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 })

  const ref = useCallback((node: T | null) => {
    if (!node) return
    const stop = observeElementSize(node, setSize)
    return () => {
      stop()
    }
  }, [])

  return { ref, width: size.width, height: size.height }
}

export interface AnnouncerResult {
  /** Pass `{ immediate: true }` for a message that must not wait for the minimum interval. */
  announce: (message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => void
}

/** `options` limits how often messages are spoken, for example `{ minInterval: 1000 }`. It is read once. */
export function useAnnouncer(options?: AnnouncerOptions): AnnouncerResult {
  const [initialOptions] = useState(options)
  const announcerRef = useRef<Announcer | undefined>(undefined)

  useEffect(() => {
    const announcer = new Announcer(initialOptions)
    announcerRef.current = announcer
    return () => {
      announcer.dispose()
      announcerRef.current = undefined
    }
  }, [])

  const announce = useCallback((message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => {
    announcerRef.current?.announce(message, politeness, options)
  }, [])

  return { announce }
}

const UNSET = Symbol('unset')

/**
 * Hydration-stable preference synced across components and browser tabs,
 * tolerating blocked storage and damaged values. The parsed value keeps its
 * identity until the stored text changes, so objects are safe effect dependencies.
 */
export function useStoredPreference<T>(
  key: string,
  options: StoredPreferenceOptions<T>,
): readonly [T, (next: T | ((previous: T) => T)) => void] {
  const store = useMemo(() => createStoredPreference(key), [key])
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  })

  const raw = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const { parse } = options
  // An inline `parse` is a new function every render, so only the stored text invalidates the value.
  const stored = useMemo(() => parseStoredPreference<T | typeof UNSET>(raw, UNSET, parse), [store, raw])
  const value = stored === UNSET ? options.defaultValue : stored as T

  const setValue = useCallback((next: T | ((previous: T) => T)) => {
    const { defaultValue, parse, serialize } = optionsRef.current
    const resolved = typeof next === 'function'
      ? (next as (previous: T) => T)(parseStoredPreference(store.getSnapshot(), defaultValue, parse))
      : next
    store.set(serializeStoredPreference(resolved, serialize))
  }, [store])

  return [value, setValue] as const
}

export type ElementOrRef<T extends Element = HTMLElement> = RefObject<T | null> | T | null | undefined

/**
 * Bind behavior to the element behind a ref or value. A ref has no change event, so the element is compared after
 * every render: one that mounts later, or is replaced, gets the behavior, and one that goes away is cleaned up.
 */
function useTargetEffect(
  target: ElementOrRef<HTMLElement>,
  bind: (element: HTMLElement) => () => void,
  active = true,
): void {
  const boundRef = useRef<{ element: HTMLElement; stop: () => void } | undefined>(undefined)

  useEffect(() => {
    const element = !active || !target ? undefined : 'current' in target ? target.current : target
    if (boundRef.current?.element === (element ?? undefined)) return
    boundRef.current?.stop()
    boundRef.current = element ? { element, stop: bind(element) } : undefined
  })

  useEffect(() => () => {
    boundRef.current?.stop()
    boundRef.current = undefined
  }, [])
}

/** Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function useRovingFocus(
  target: ElementOrRef<HTMLElement>,
  options?: RovingFocusOptions,
): void {
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  useTargetEffect(target, element => observeRovingFocus(element, () => optionsRef.current ?? {}))
}

export interface UseFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: boolean
}

/** Trap Tab focus inside a non-modal container and restore focus when deactivated. */
export function useFocusTrap(
  target: ElementOrRef<HTMLElement>,
  options?: UseFocusTrapOptions,
): void {
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  useTargetEffect(target, element => trapFocus(element, () => optionsRef.current ?? {}), options?.active ?? true)
}

/** Mouse, touch, and keyboard dragging with live-region announcements. */
export function useDrag(
  target: ElementOrRef<HTMLElement>,
  options?: DragOptions,
): DragState {
  const [state, setState] = useState<DragState>(initialDragState)
  const contextI18n = useI18n()
  const localized = { ...options, i18n: options?.i18n ?? contextI18n }
  const optionsRef = useRef(localized)
  useEffect(() => {
    optionsRef.current = localized
  })

  useTargetEffect(target, element => observeDrag(element, () => ({
    ...optionsRef.current,
    onStateChange: next => {
      setState(next)
      optionsRef.current.onStateChange?.(next)
    },
  })))

  return state
}

export interface UsePresenceOptions {
  onExitComplete?: () => void
}

export interface PresenceResult<T extends Element = HTMLElement> extends PresenceSnapshot {
  ref: (node: T | null) => void
}

/** Keep an element mounted until its closing CSS animation or transition ends. */
export function usePresence<T extends Element = HTMLElement>(
  open: boolean,
  options?: UsePresenceOptions,
): PresenceResult<T> {
  const [snapshot, setSnapshot] = useState<PresenceSnapshot>(() => ({
    present: Boolean(open),
    state: open ? 'open' : 'closed',
  }))
  const onExitCompleteRef = useRef(options?.onExitComplete)
  const nodeRef = useRef<Element | null>(null)
  const controllerRef = useRef<PresenceController | undefined>(undefined)

  useEffect(() => {
    onExitCompleteRef.current = options?.onExitComplete
  })

  useEffect(() => {
    const controller = new PresenceController({
      open: Boolean(open),
      onChange: setSnapshot,
      onExitComplete: () => onExitCompleteRef.current?.(),
    })
    controller.setElement(nodeRef.current)
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = undefined
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.setOpen(Boolean(open))
  }, [open])

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node
    controllerRef.current?.setElement(node)
  }, [])

  if (open) {
    return { present: true, state: 'open' as PresenceState, ref }
  }
  return { present: snapshot.present, state: snapshot.state, ref }
}

export interface RowSelectionResult<K extends string | number = string> extends RowSelectionSnapshot<K> {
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
  options: RowSelectionOptions<K>,
): RowSelectionResult<K> {
  const selectionRef = useRef<RowSelection<K> | undefined>(undefined)
  if (!selectionRef.current) {
    selectionRef.current = new RowSelection(options)
  } else {
    selectionRef.current.sync(options)
  }
  const selection = selectionRef.current
  const [, setVersion] = useState(0)

  useEffect(() => selection.subscribe(() => setVersion(v => v + 1)), [selection])

  const snapshot = selection.snapshot
  return {
    ...snapshot,
    // New functions on every render: a caller (or the React Compiler) that memoizes on them must see a new selection.
    isSelected: key => snapshot.selectedSet.has(key),
    isDisabled: key => selection.isDisabled(key),
    toggle: useCallback((key: K, opts?: { shiftKey?: boolean }) => selection.toggle(key, opts), [selection]),
    selectRange: useCallback((from: K, to: K) => selection.selectRange(from, to), [selection]),
    toggleAll: useCallback(() => selection.toggleAll(), [selection]),
    selectAll: useCallback(() => selection.selectAll(), [selection]),
    clear: useCallback(() => selection.clear(), [selection]),
    setSelectedKeys: useCallback((keys: Iterable<K>) => selection.setSelectedKeys(keys), [selection]),
  }
}

/** Lock page scroll without layout jump, reference-counted across concurrent locks and safe on iOS Safari. */
export function useScrollLock(locked: boolean, options?: ScrollLockOptions): void {
  const strategy = options?.strategy
  const reserveScrollbarGap = options?.reserveScrollbarGap
  const doc = options?.document

  useEffect(() => {
    if (!locked) return
    return lockScroll({ strategy, reserveScrollbarGap, document: doc })
  }, [locked, strategy, reserveScrollbarGap, doc])
}

/** Track `window.visualViewport` dimensions and on-screen keyboard inset safely across SSR and hydration. */
export function useVisualViewport(options?: VisualViewportOptions): VisualViewportState {
  const [state, setState] = useState<VisualViewportState>(SERVER_VISUAL_VIEWPORT)
  const threshold = options?.keyboardThreshold

  useEffect(() => observeVisualViewport(setState, { keyboardThreshold: threshold }), [threshold])

  return state
}

export interface LongPressResult {
  pressing: boolean
}

/** Detect sustained pointer or keyboard hold with move cancellation and click suppression. */
export function useLongPress(
  target: ElementOrRef<HTMLElement>,
  options?: LongPressOptions,
): LongPressResult {
  const [pressing, setPressing] = useState(false)
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  useTargetEffect(target, element => observeLongPress(element, () => ({
    ...optionsRef.current,
    onPressingChange: next => {
      setPressing(next)
      optionsRef.current?.onPressingChange?.(next)
    },
  })))

  return { pressing }
}

export interface SwipeResult {
  swiping: boolean
  direction: SwipeDirection | null
}

/** Detect swipe direction using passive listeners without breaking native scroll. */
export function useSwipe(
  target: ElementOrRef<HTMLElement>,
  options?: SwipeOptions,
): SwipeResult {
  const [state, setState] = useState<SwipeResult>({ swiping: false, direction: null })
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  useTargetEffect(target, element => observeSwipe(element, () => ({
    ...optionsRef.current,
    onSwipeStart: event => {
      setState(prev => ({ ...prev, swiping: true }))
      optionsRef.current?.onSwipeStart?.(event)
    },
    onSwipeMove: detail => {
      setState(prev => (prev.direction === detail.direction && prev.swiping ? prev : { swiping: true, direction: detail.direction }))
      optionsRef.current?.onSwipeMove?.(detail)
    },
    onSwipe: detail => {
      setState({ swiping: false, direction: detail.direction })
      optionsRef.current?.onSwipe?.(detail)
    },
    onSwipeCancel: () => {
      setState(prev => (prev.swiping ? { ...prev, swiping: false } : prev))
      optionsRef.current?.onSwipeCancel?.()
    },
  })))

  return state
}

export interface PageDropResult {
  dragging: boolean
}

/** Listen for file drops anywhere on the page with file validation and visible overlay state. */
export function usePageDrop(options?: PageDropOptions): PageDropResult {
  const [dragging, setDragging] = useState(false)
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const target = options?.target

  useEffect(() => observePageDrop(() => ({
    ...optionsRef.current,
    target,
    onDraggingChange: next => {
      setDragging(next)
      optionsRef.current?.onDraggingChange?.(next)
    },
  })), [target])

  return { dragging }
}

/** Intercept pasted clipboard images while leaving plain-text pastes untouched. */
export function usePasteImage(options?: PasteImageOptions): void {
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const target = options?.target

  useEffect(() => observePasteImage(() => ({
    ...optionsRef.current,
    target,
  })), [target])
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
