import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  AsyncActionController,
  CountdownTimerController,
  CrossTabStateController,
  DelayedLoadingController,
  DictationController,
  FormDraftController,
  FullscreenController,
  IdleController,
  InViewportController,
  NetworkStatusController,
  ObjectUrlController,
  PageVisibilityController,
  parseTableUrlState,
  PrintSectionController,
  ScrollPositionController,
  ShareController,
  SpeechSynthesisController,
  TableUrlStateController,
  Throttler,
  UndoRedoController,
  UnsavedChangesController,
} from '@umstack/core'
import type {
  AsyncActionOptions,
  AsyncActionSnapshot,
  CountdownTimerOptions,
  CountdownTimerSnapshot,
  CrossTabStateOptions,
  CrossTabStateSnapshot,
  DelayedLoadingOptions,
  DictationOptions,
  DictationSnapshot,
  DictationStartOptions,
  FormDraftOptions,
  FormDraftSnapshot,
  FullscreenOptions,
  FullscreenSnapshot,
  IdleOptions,
  IdleSnapshot,
  InViewportOptions,
  InViewportSnapshot,
  NetworkStatusOptions,
  NetworkStatusSnapshot,
  ObjectUrlSource,
  PageVisibilitySnapshot,
  PrintSectionOptions,
  PrintSectionSnapshot,
  ScrollPositionOptions,
  ScrollPositionSnapshot,
  ShareOptions,
  SharePayload,
  ShareSnapshot,
  SpeechSpeakOptions,
  SpeechSynthesisOptions,
  SpeechSynthesisSnapshot,
  TableSort,
  TableUrlState,
  TableUrlStateOptions,
  ThrottleOptions,
  UndoRedoOptions,
  UndoRedoSetOptions,
  UndoRedoSnapshot,
  UnsavedChangesOptions,
  UnsavedChangesSnapshot,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type ElementRefInput<T extends Element = Element> = RefObject<T | null> | T | null | undefined

function unwrapElement<T extends Element>(target: ElementRefInput<T>): T | null {
  if (!target) return null
  if (typeof target === 'object' && 'current' in target) return target.current
  return target
}

// 619: Warn before leaving a form with unsaved text
export interface UseUnsavedChangesResult extends UnsavedChangesSnapshot {
  setDirty: (dirty: boolean) => void
  markDirty: () => void
  markClean: () => void
  confirmLeave: (customMessage?: string) => Promise<boolean>
  guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function useUnsavedChanges(options: UnsavedChangesOptions = {}): UseUnsavedChangesResult {
  const i18n = useI18n()
  const [snapshot, setSnapshot] = useState<UnsavedChangesSnapshot>(() => ({
    dirty: Boolean(options.dirty),
    promptActive: false,
  }))
  const controllerRef = useRef<UnsavedChangesController | null>(null)
  const localized = { ...options, i18n: options.i18n ?? i18n }
  const optionsRef = useRef(localized)

  useEffect(() => {
    optionsRef.current = localized
    controllerRef.current?.setI18n(localized.i18n)
    if (options.message !== undefined) controllerRef.current?.setMessage(options.message)
    if (options.dirty !== undefined) controllerRef.current?.setDirty(options.dirty)
  })

  useEffect(() => {
    const controller = new UnsavedChangesController({
      i18n: optionsRef.current.i18n,
      dirty: optionsRef.current.dirty,
      message: optionsRef.current.message,
      confirm: optionsRef.current.confirm ? (msg) => optionsRef.current.confirm!(msg) : undefined,
      interceptLinks: optionsRef.current.interceptLinks,
      target: optionsRef.current.target,
      onBlocked: (reason, dest) => optionsRef.current.onBlocked?.(reason, dest),
    })
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.interceptLinks, options.target])

  const setDirty = useCallback((dirty: boolean) => controllerRef.current?.setDirty(dirty), [])
  const markDirty = useCallback(() => controllerRef.current?.markDirty(), [])
  const markClean = useCallback(() => controllerRef.current?.markClean(), [])
  const confirmLeave = useCallback(
    (customMessage?: string) => controllerRef.current?.confirmLeave(customMessage) ?? Promise.resolve(true),
    [],
  )
  const guardNavigation = useCallback(
    (navigate: () => void | Promise<void>, customMessage?: string) =>
      controllerRef.current?.guardNavigation(navigate, customMessage) ?? Promise.resolve(true),
    [],
  )

  return { ...snapshot, setDirty, markDirty, markClean, confirmLeave, guardNavigation }
}

// 620: Save a form draft and offer it later
export interface UseFormDraftResult<T extends Record<string, unknown>> extends FormDraftSnapshot<T> {
  save: (values: T) => boolean
  saveNow: (values: T) => boolean
  saveForm: (form: HTMLFormElement) => boolean
  flush: () => boolean
  restore: () => T | null
  discard: () => void
  clear: () => void
  refresh: () => FormDraftSnapshot<T>
}

const EMPTY_DRAFT_SNAPSHOT: FormDraftSnapshot<never> = {
  status: 'empty',
  hasDraft: false,
  draft: null,
  savedAt: null,
  storageStatus: 'unavailable',
  error: null,
}

export function useFormDraft<T extends Record<string, unknown> = Record<string, unknown>>(
  options: FormDraftOptions<T>,
): UseFormDraftResult<T> {
  const [snapshot, setSnapshot] = useState<FormDraftSnapshot<T>>(() => EMPTY_DRAFT_SNAPSHOT as FormDraftSnapshot<T>)
  const controllerRef = useRef<FormDraftController<T> | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  })

  useEffect(() => {
    const controller = new FormDraftController<T>(optionsRef.current)
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.key, options.scope, options.version, options.maxAgeMs, options.debounceMs, options.storage])

  const save = useCallback((values: T) => controllerRef.current?.save(values) ?? false, [])
  const saveNow = useCallback((values: T) => controllerRef.current?.saveNow(values) ?? false, [])
  const saveForm = useCallback((form: HTMLFormElement) => controllerRef.current?.saveForm(form) ?? false, [])
  const flush = useCallback(() => controllerRef.current?.flush() ?? false, [])
  const restore = useCallback(() => controllerRef.current?.restore() ?? null, [])
  const discard = useCallback(() => controllerRef.current?.discard(), [])
  const clear = useCallback(() => controllerRef.current?.clear(), [])
  const refresh = useCallback(
    () => controllerRef.current?.refresh() ?? (EMPTY_DRAFT_SNAPSHOT as FormDraftSnapshot<T>),
    [],
  )

  return { ...snapshot, save, saveNow, saveForm, flush, restore, discard, clear, refresh }
}

// 621: Run an action once, with busy and error state
export interface UseAsyncActionResult<TArgs extends unknown[], TResult> extends AsyncActionSnapshot<TResult> {
  run: (...args: TArgs) => Promise<TResult | undefined>
  cancel: () => void
  reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  signal: () => AbortSignal | undefined
}

export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): UseAsyncActionResult<TArgs, TResult> {
  const [snapshot, setSnapshot] = useState<AsyncActionSnapshot<TResult>>({
    status: 'idle',
    busy: false,
    data: undefined,
    error: undefined,
    runCount: 0,
  })
  const latestRef = useRef({ action, options })
  const controllerRef = useRef<AsyncActionController<TArgs, TResult> | null>(null)

  useEffect(() => {
    latestRef.current = { action, options }
    controllerRef.current?.setAction(
      (...args) => latestRef.current.action(...args),
      {
        onSuccess: data => latestRef.current.options.onSuccess?.(data),
        onError: error => latestRef.current.options.onError?.(error),
        onSettled: () => latestRef.current.options.onSettled?.(),
      },
    )
  })

  useEffect(() => {
    const controller = new AsyncActionController<TArgs, TResult>(
      (...args) => latestRef.current.action(...args),
      {
        onSuccess: data => latestRef.current.options.onSuccess?.(data),
        onError: error => latestRef.current.options.onError?.(error),
        onSettled: () => latestRef.current.options.onSettled?.(),
      },
    )
    controllerRef.current = controller
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const run = useCallback(
    (...args: TArgs) => controllerRef.current?.run(...args) ?? Promise.resolve(undefined),
    [],
  )
  const cancel = useCallback(() => controllerRef.current?.cancel(), [])
  const reset = useCallback(() => controllerRef.current?.reset(), [])

  const signal = useCallback(() => controllerRef.current?.signal, [])

  return { ...snapshot, run, cancel, reset, signal }
}

// 622: Show a spinner only after a short delay and then for a minimum time
export function useDelayedLoading(
  loading: boolean,
  options: Omit<DelayedLoadingOptions, 'loading'> = {},
): boolean {
  const delayMs = options.delayMs ?? 200
  const minDurationMs = options.minDurationMs ?? 400
  const [visible, setVisible] = useState(() => Boolean(loading) && delayMs === 0)
  const controllerRef = useRef<DelayedLoadingController | null>(null)
  const latestLoadingRef = useRef(loading)
  const nowRef = useRef(options.now)

  useEffect(() => {
    latestLoadingRef.current = loading
    nowRef.current = options.now
  })

  useEffect(() => {
    const controller = new DelayedLoadingController({
      loading: latestLoadingRef.current,
      delayMs,
      minDurationMs,
      now: nowRef.current,
    })
    controllerRef.current = controller
    setVisible(controller.getSnapshot().visible)
    const unsub = controller.subscribe(() => setVisible(controller.getSnapshot().visible))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [delayMs, minDurationMs])

  useEffect(() => {
    controllerRef.current?.setLoading(loading)
  }, [loading])

  return visible
}

// 623: Undo and redo with limit and grouping
export interface UseUndoRedoResult<T> extends UndoRedoSnapshot<T> {
  set: (next: T | ((previous: T) => T), options?: UndoRedoSetOptions) => void
  undo: () => T
  redo: () => T
  commitGroup: () => void
  reset: (nextValue: T) => void
  clearHistory: () => void
}

export function useUndoRedo<T>(initialValue: T, options: UndoRedoOptions<T> = {}): UseUndoRedoResult<T> {
  const controllerRef = useRef<UndoRedoController<T> | null>(null)
  if (!controllerRef.current) {
    controllerRef.current = new UndoRedoController<T>(initialValue, options)
  }
  const [snapshot, setSnapshot] = useState<UndoRedoSnapshot<T>>(() => controllerRef.current!.getSnapshot())

  useEffect(() => {
    const controller = controllerRef.current!
    setSnapshot(controller.getSnapshot())
    return controller.subscribe(() => setSnapshot(controller.getSnapshot()))
  }, [])

  const set = useCallback(
    (next: T | ((previous: T) => T), setOptions?: UndoRedoSetOptions) => controllerRef.current!.set(next, setOptions),
    [],
  )
  const undo = useCallback(() => controllerRef.current!.undo(), [])
  const redo = useCallback(() => controllerRef.current!.redo(), [])
  const commitGroup = useCallback(() => controllerRef.current!.commitGroup(), [])
  const reset = useCallback((nextValue: T) => controllerRef.current!.reset(nextValue), [])
  const clearHistory = useCallback(() => controllerRef.current!.clearHistory(), [])

  return { ...snapshot, set, undo, redo, commitGroup, reset, clearHistory }
}

// 624: Table state (sort, filter, page) in the address
export interface UseTableUrlStateResult extends TableUrlState {
  setSort: (sort: TableSort | null) => void
  toggleSort: (column: string) => void
  setFilter: (key: string, value: string | null | undefined) => void
  setFilters: (filters: Record<string, string | null | undefined>) => void
  clearFilters: () => void
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  reset: () => void
  /** Read the address again after a client-side router changed it without the back button. */
  syncFromLocation: () => void
}

export function useTableUrlState(options: TableUrlStateOptions = {}): UseTableUrlStateResult {
  const [state, setState] = useState<TableUrlState>(() => parseTableUrlState(options.initialSearch ?? '', options))
  const controllerRef = useRef<TableUrlStateController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  })

  useEffect(() => {
    const controller = new TableUrlStateController(optionsRef.current)
    controllerRef.current = controller
    setState(controller.getSnapshot())
    const unsub = controller.subscribe(() => setState(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.historyMode, options.initialSearch, options.target])

  const setSort = useCallback((sort: TableSort | null) => controllerRef.current?.setSort(sort), [])
  const toggleSort = useCallback((column: string) => controllerRef.current?.toggleSort(column), [])
  const setFilter = useCallback(
    (key: string, value: string | null | undefined) => controllerRef.current?.setFilter(key, value),
    [],
  )
  const setFilters = useCallback(
    (filters: Record<string, string | null | undefined>) => controllerRef.current?.setFilters(filters),
    [],
  )
  const clearFilters = useCallback(() => controllerRef.current?.clearFilters(), [])
  const setPage = useCallback((page: number) => controllerRef.current?.setPage(page), [])
  const setPageSize = useCallback((pageSize: number) => controllerRef.current?.setPageSize(pageSize), [])
  const reset = useCallback(() => controllerRef.current?.reset(), [])

  const syncFromLocation = useCallback(() => controllerRef.current?.syncFromLocation(), [])

  return {
    ...state,
    setSort,
    toggleSort,
    setFilter,
    setFilters,
    clearFilters,
    setPage,
    setPageSize,
    reset,
    syncFromLocation,
  }
}

// 628: Slow or lost connection
const SSR_NETWORK: NetworkStatusSnapshot = {
  online: null,
  quality: 'unknown',
  effectiveType: 'unknown',
  saveData: null,
  downlink: null,
  rtt: null,
  connectionSupported: false,
}

export function useNetworkStatus(options: NetworkStatusOptions = {}): NetworkStatusSnapshot {
  const [snapshot, setSnapshot] = useState<NetworkStatusSnapshot>(SSR_NETWORK)
  const slowRttMs = options.slowRttMs
  const slowDownlinkMbps = options.slowDownlinkMbps

  useEffect(() => {
    const controller = new NetworkStatusController({ slowRttMs, slowDownlinkMbps })
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
    }
  }, [slowRttMs, slowDownlinkMbps])

  return snapshot
}

// 629: Element is on screen
export interface UseInViewportResult<T extends Element = HTMLElement> extends InViewportSnapshot {
  ref: (node: T | null) => void
}

export function useInViewport<T extends Element = HTMLElement>(
  options: InViewportOptions = {},
): UseInViewportResult<T> {
  const fallback = Boolean(options.fallback)
  const [snapshot, setSnapshot] = useState<InViewportSnapshot>(() => ({
    inView: fallback,
    intersectionRatio: fallback ? 1 : 0,
    supported: false,
  }))
  // Inline arrays are new on every render; compare their content.
  const threshold = String(options.threshold)
  const nodeRef = useRef<T | null>(null)
  const controllerRef = useRef<InViewportController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  })

  useEffect(() => {
    const controller = new InViewportController(optionsRef.current)
    controllerRef.current = controller
    if (nodeRef.current) controller.observe(nodeRef.current)
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.root, options.rootMargin, options.once, options.fallback, threshold])

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node
    controllerRef.current?.observe(node)
  }, [])

  return { ref, ...snapshot }
}

// 630: Scroll position and direction
export interface UseScrollPositionResult<T extends Element = HTMLElement> extends ScrollPositionSnapshot {
  ref: (node: T | null) => void
}

const INITIAL_SCROLL: ScrollPositionSnapshot = {
  x: 0,
  y: 0,
  directionX: 'none',
  directionY: 'none',
  atTop: true,
  atBottom: false,
}

export function useScrollPosition<T extends Element = HTMLElement>(
  options: ScrollPositionOptions & { target?: Window | ElementRefInput<T> } = {},
): UseScrollPositionResult<T> {
  const [snapshot, setSnapshot] = useState<ScrollPositionSnapshot>(INITIAL_SCROLL)
  const nodeRef = useRef<T | null>(null)
  const usesRef = useRef(false)
  const controllerRef = useRef<ScrollPositionController | null>(null)
  const explicitTarget = options.target
  const threshold = options.threshold
  const throttleMs = options.throttleMs

  useEffect(() => {
    const controller = new ScrollPositionController({ threshold, throttleMs })
    controllerRef.current = controller
    const resolved = explicitTarget !== undefined
      ? (explicitTarget && 'window' in explicitTarget ? explicitTarget : unwrapElement(explicitTarget))
      : (usesRef.current ? nodeRef.current : undefined)
    controller.observe(resolved)
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [explicitTarget, threshold, throttleMs])

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node
    // Once `ref` is in use, a removed element must not switch the hook to the page.
    usesRef.current = true
    if (explicitTarget === undefined) controllerRef.current?.observe(node)
  }, [explicitTarget])

  return { ref, ...snapshot }
}

// 638: Full-screen mode
export interface UseFullscreenResult<T extends Element = HTMLElement> extends FullscreenSnapshot {
  ref: (node: T | null) => void
  enter: (target?: Element | null) => Promise<boolean>
  exit: () => Promise<boolean>
  toggle: (target?: Element | null) => Promise<boolean>
}

export function useFullscreen<T extends Element = HTMLElement>(
  options: Omit<FullscreenOptions, 'target'> & { target?: ElementRefInput<T> } = {},
): UseFullscreenResult<T> {
  const [snapshot, setSnapshot] = useState<FullscreenSnapshot>({
    isFullscreen: false,
    supported: false,
    error: null,
  })
  const nodeRef = useRef<T | null>(null)
  const controllerRef = useRef<FullscreenController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
    controllerRef.current?.setOptions({
      target: () => unwrapElement(optionsRef.current.target) ?? nodeRef.current,
      onChange: value => optionsRef.current.onChange?.(value),
      onError: error => optionsRef.current.onError?.(error),
    })
  })

  useEffect(() => {
    const controller = new FullscreenController({
      target: () => unwrapElement(optionsRef.current.target) ?? nodeRef.current,
      onChange: value => optionsRef.current.onChange?.(value),
      onError: error => optionsRef.current.onError?.(error),
    })
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node
    controllerRef.current?.setOptions({
      target: () => unwrapElement(optionsRef.current.target) ?? nodeRef.current,
      onChange: value => optionsRef.current.onChange?.(value),
      onError: error => optionsRef.current.onError?.(error),
    })
  }, [])

  const enter = useCallback(
    (target?: Element | null) => controllerRef.current?.enter(target) ?? Promise.resolve(false),
    [],
  )
  const exit = useCallback(() => controllerRef.current?.exit() ?? Promise.resolve(false), [])
  const toggle = useCallback(
    (target?: Element | null) => controllerRef.current?.toggle(target) ?? Promise.resolve(false),
    [],
  )

  return { ref, ...snapshot, enter, exit, toggle }
}

// 639: Tab hidden or visible
export function usePageVisibility(): PageVisibilitySnapshot {
  const [snapshot, setSnapshot] = useState<PageVisibilitySnapshot>({
    visible: true,
    hidden: false,
    state: 'visible',
  })

  useEffect(() => {
    const controller = new PageVisibilityController()
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
    }
  }, [])

  return snapshot
}

// 640: Person is idle
export interface UseIdleResult extends IdleSnapshot {
  reset: () => void
  pause: () => void
  resume: () => void
}

export function useIdle(options: IdleOptions = {}): UseIdleResult {
  const [snapshot, setSnapshot] = useState<IdleSnapshot>(() => ({
    idle: Boolean(options.initialIdle),
    lastActiveAt: 0,
  }))
  const controllerRef = useRef<IdleController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
    controllerRef.current?.setCallbacks({
      onIdle: () => optionsRef.current.onIdle?.(),
      onActive: () => optionsRef.current.onActive?.(),
    })
  })

  useEffect(() => {
    const controller = new IdleController({
      timeoutMs: optionsRef.current.timeoutMs,
      events: optionsRef.current.events,
      detectVisibility: optionsRef.current.detectVisibility,
      initialIdle: optionsRef.current.initialIdle,
      now: optionsRef.current.now,
      onIdle: () => optionsRef.current.onIdle?.(),
      onActive: () => optionsRef.current.onActive?.(),
    })
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.timeoutMs, options.detectVisibility, options.initialIdle])

  const reset = useCallback(() => controllerRef.current?.reset(), [])
  const pause = useCallback(() => controllerRef.current?.pause(), [])
  const resume = useCallback(() => controllerRef.current?.resume(), [])

  return { ...snapshot, reset, pause, resume }
}

// 641: Countdown that stays right after sleep
export interface UseCountdownResult extends CountdownTimerSnapshot {
  start: (durationMs?: number) => void
  startUntil: (targetTime: number) => void
  pause: () => void
  resume: () => void
  reset: (durationMs?: number) => void
  sync: () => void
}

export function useCountdown(options: CountdownTimerOptions = {}): UseCountdownResult {
  const [snapshot, setSnapshot] = useState<CountdownTimerSnapshot>(() => ({
    remainingMs: options.durationMs ?? 0,
    running: false,
    completed: false,
    targetTime: options.targetTime ?? null,
  }))
  const controllerRef = useRef<CountdownTimerController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
    controllerRef.current?.setOnComplete(() => optionsRef.current.onComplete?.())
  })

  useEffect(() => {
    const controller = new CountdownTimerController({
      durationMs: optionsRef.current.durationMs,
      targetTime: optionsRef.current.targetTime,
      intervalMs: optionsRef.current.intervalMs,
      autoStart: optionsRef.current.autoStart,
      now: optionsRef.current.now,
      onComplete: () => optionsRef.current.onComplete?.(),
    })
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [options.durationMs, options.targetTime, options.intervalMs, options.autoStart])

  const start = useCallback((durationMs?: number) => controllerRef.current?.start(durationMs), [])
  const startUntil = useCallback((targetTime: number) => controllerRef.current?.startUntil(targetTime), [])
  const pause = useCallback(() => controllerRef.current?.pause(), [])
  const resume = useCallback(() => controllerRef.current?.resume(), [])
  const reset = useCallback((durationMs?: number) => controllerRef.current?.reset(durationMs), [])
  const sync = useCallback(() => controllerRef.current?.sync(), [])

  return { ...snapshot, start, startUntil, pause, resume, reset, sync }
}

// 642: Same state in several tabs
export interface UseCrossTabStateResult<T> extends CrossTabStateSnapshot<T> {
  set: (next: T | ((previous: T) => T)) => void
  reset: () => void
}

export function useCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): UseCrossTabStateResult<T> {
  const [snapshot, setSnapshot] = useState<CrossTabStateSnapshot<T>>(() => ({
    value: options.defaultValue,
    transport: 'memory',
  }))
  const controllerRef = useRef<CrossTabStateController<T> | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  })

  useEffect(() => {
    const controller = new CrossTabStateController<T>(key, optionsRef.current)
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [key, options.persist, options.channelName, options.storage])

  const set = useCallback((next: T | ((previous: T) => T)) => controllerRef.current?.set(next), [])
  const reset = useCallback(() => controllerRef.current?.reset(), [])

  return { ...snapshot, set, reset }
}

// 643: System share menu with copy fallback
export interface UseShareResult extends ShareSnapshot {
  share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  reset: () => void
}

export function useShare(options: ShareOptions = {}): UseShareResult {
  const [snapshot, setSnapshot] = useState<ShareSnapshot>({
    status: 'idle',
    nativeSupported: false,
    canCopyFallback: false,
    error: null,
  })
  const controllerRef = useRef<ShareController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
    controllerRef.current?.setOptions(options)
  })

  useEffect(() => {
    const controller = new ShareController(optionsRef.current)
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const share = useCallback(
    (payload: SharePayload) => controllerRef.current?.share(payload) ?? Promise.resolve('error' as const),
    [],
  )
  const reset = useCallback(() => controllerRef.current?.reset(), [])

  return { ...snapshot, share, reset }
}

// 644: Print one part of a page
export interface UsePrintSectionResult<T extends Element = HTMLElement> extends PrintSectionSnapshot {
  ref: (node: T | null) => void
  print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  cancel: () => void
}

export function usePrintSection<T extends Element = HTMLElement>(
  options: PrintSectionOptions & { target?: ElementRefInput<T> } = {},
): UsePrintSectionResult<T> {
  const [snapshot, setSnapshot] = useState<PrintSectionSnapshot>({ printing: false, supported: false })
  const nodeRef = useRef<T | null>(null)
  const controllerRef = useRef<PrintSectionController | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
    controllerRef.current?.setOptions({
      ...options,
      target: () => unwrapElement(optionsRef.current.target) ?? nodeRef.current,
    })
  })

  useEffect(() => {
    const controller = new PrintSectionController({
      ...optionsRef.current,
      target: () => unwrapElement(optionsRef.current.target) ?? nodeRef.current,
    })
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node
  }, [])

  const print = useCallback(
    (target?: Element | null, overrideOptions?: PrintSectionOptions) =>
      controllerRef.current?.print(target, overrideOptions) ?? false,
    [],
  )
  const cancel = useCallback(() => controllerRef.current?.cancel(), [])

  return { ref, ...snapshot, print, cancel }
}

// 645: Call a function less often while scrolling (leading and trailing)
export interface UseThrottledCallbackResult<TArgs extends unknown[]> {
  call: (...args: TArgs) => void
  flush: () => void
  cancel: () => void
  pending: () => boolean
}

export function useThrottledCallback<TArgs extends unknown[] = []>(
  callback: (...args: TArgs) => void,
  options: ThrottleOptions = {},
): UseThrottledCallbackResult<TArgs> {
  const callbackRef = useRef(callback)
  const throttlerRef = useRef<Throttler<TArgs> | null>(null)
  const intervalMs = options.intervalMs
  const leading = options.leading
  const trailing = options.trailing
  const nowRef = useRef(options.now)

  useEffect(() => {
    callbackRef.current = callback
    nowRef.current = options.now
    throttlerRef.current?.setCallback((...args) => callbackRef.current(...args))
    throttlerRef.current?.setOptions({ intervalMs, leading, trailing })
  })

  useEffect(() => {
    const throttler = new Throttler<TArgs>((...args) => callbackRef.current(...args), {
      intervalMs,
      leading,
      trailing,
      now: nowRef.current,
    })
    throttlerRef.current = throttler
    return () => {
      throttler.cancel()
      throttlerRef.current = null
    }
  }, [intervalMs, leading, trailing])

  const call = useCallback((...args: TArgs) => throttlerRef.current?.call(...args), [])
  const flush = useCallback(() => throttlerRef.current?.flush(), [])
  const cancel = useCallback(() => throttlerRef.current?.cancel(), [])
  const pending = useCallback(() => throttlerRef.current?.pending() ?? false, [])

  return { call, flush, cancel, pending }
}

// 646: Free the memory of picture previews (object URLs)
export function useObjectUrl(source: ObjectUrlSource): string | null {
  const [url, setUrl] = useState<string | null>(null)
  const controllerRef = useRef<ObjectUrlController | null>(null)

  useEffect(() => {
    const controller = new ObjectUrlController()
    controllerRef.current = controller
    const unsub = controller.subscribe(() => setUrl(controller.getSnapshot().url))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    const nextUrl = controllerRef.current?.setSource(source) ?? null
    setUrl(nextUrl)
  }, [source])

  return url
}

// 647: Speak a text aloud with voices for the right language
export interface UseSpeechSynthesisResult extends SpeechSynthesisSnapshot {
  speak: (text: string, options?: SpeechSpeakOptions) => boolean
  pause: () => void
  resume: () => void
  cancel: () => void
  setLang: (lang: string | undefined) => void
  setVoice: (voiceURI: string | undefined) => void
}

const SSR_SPEECH: SpeechSynthesisSnapshot = {
  available: false,
  status: 'unavailable',
  voices: [],
  matchingVoices: [],
  selectedVoice: null,
  error: null,
}

export function useSpeechSynthesis(options: SpeechSynthesisOptions = {}): UseSpeechSynthesisResult {
  const i18n = useI18n()
  const localized = { ...options, i18n: options.i18n ?? i18n }
  const [snapshot, setSnapshot] = useState<SpeechSynthesisSnapshot>(SSR_SPEECH)
  const controllerRef = useRef<SpeechSynthesisController | null>(null)
  const optionsRef = useRef(localized)

  useEffect(() => {
    optionsRef.current = localized
    controllerRef.current?.setOptions(localized)
  })

  useEffect(() => {
    const controller = new SpeechSynthesisController(optionsRef.current)
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const speak = useCallback(
    (text: string, speakOptions?: SpeechSpeakOptions) => controllerRef.current?.speak(text, speakOptions) ?? false,
    [],
  )
  const pause = useCallback(() => controllerRef.current?.pause(), [])
  const resume = useCallback(() => controllerRef.current?.resume(), [])
  const cancel = useCallback(() => controllerRef.current?.cancel(), [])
  const setLang = useCallback((lang: string | undefined) => controllerRef.current?.setLang(lang), [])
  const setVoice = useCallback((voiceURI: string | undefined) => controllerRef.current?.setVoice(voiceURI), [])

  return { ...snapshot, speak, pause, resume, cancel, setLang, setVoice }
}

// 648: Dictation with disclosure gate and on-device detection
export interface UseDictationResult extends DictationSnapshot {
  start: (options?: DictationStartOptions) => boolean
  stop: () => void
  abort: () => void
  reset: () => void
  acknowledgeDisclosure: () => void
  revokeDisclosure: () => void
  setLang: (lang: string | undefined) => void
}

const SSR_DICTATION: DictationSnapshot = {
  supported: false,
  status: 'unavailable',
  listening: false,
  processingLocation: 'unknown',
  onDevice: false,
  requiresDisclosure: false,
  disclosureAcknowledged: false,
  transcript: '',
  interimTranscript: '',
  error: null,
}

export function useDictation(options: DictationOptions = {}): UseDictationResult {
  const i18n = useI18n()
  const localized = { ...options, i18n: options.i18n ?? i18n }
  const [snapshot, setSnapshot] = useState<DictationSnapshot>(SSR_DICTATION)
  const controllerRef = useRef<DictationController | null>(null)
  const optionsRef = useRef(localized)

  useEffect(() => {
    optionsRef.current = localized
    controllerRef.current?.setOptions(localized)
  })

  useEffect(() => {
    const controller = new DictationController(optionsRef.current)
    controllerRef.current = controller
    setSnapshot(controller.getSnapshot())
    const unsub = controller.subscribe(() => setSnapshot(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const start = useCallback(
    (startOptions?: DictationStartOptions) => controllerRef.current?.start(startOptions) ?? false,
    [],
  )
  const stop = useCallback(() => controllerRef.current?.stop(), [])
  const abort = useCallback(() => controllerRef.current?.abort(), [])
  const reset = useCallback(() => controllerRef.current?.reset(), [])
  const acknowledgeDisclosure = useCallback(() => controllerRef.current?.acknowledgeDisclosure(), [])
  const revokeDisclosure = useCallback(() => controllerRef.current?.revokeDisclosure(), [])
  const setLang = useCallback((lang: string | undefined) => controllerRef.current?.setLang(lang), [])

  return { ...snapshot, start, stop, abort, reset, acknowledgeDisclosure, revokeDisclosure, setLang }
}
