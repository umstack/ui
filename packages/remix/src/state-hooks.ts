import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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

type HookHandle = Pick<Handle, 'queueTask' | 'signal' | 'update'>
/** Hooks that show texts of their own also read the nearest locale provider. */
type LocalizedHookHandle = HookHandle & Pick<Handle, 'context'>
type MaybeAccessor<T> = T | (() => T)

function read<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

function bindControllerLifecycle<T extends { subscribe(listener: () => void): () => void; dispose(): void }>(
  handle: HookHandle,
  create: () => T,
  onMountSnapshot: (controller: T) => void,
  onUpdate: () => void,
): { get: () => T | undefined } {
  let controller: T | undefined

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    controller = create()
    onMountSnapshot(controller)
    const unsub = controller.subscribe(() => {
      if (!handle.signal.aborted) {
        onUpdate()
        void handle.update()
      }
    })
    void handle.update()
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller?.dispose()
      controller = undefined
    }, { once: true })
  })

  return { get: () => controller }
}

// 619: Unsaved changes
export interface UnsavedChangesResult {
  state: () => UnsavedChangesSnapshot
  setDirty: (dirty: boolean) => void
  markDirty: () => void
  markClean: () => void
  confirmLeave: (customMessage?: string) => Promise<boolean>
  guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function useUnsavedChanges(handle: LocalizedHookHandle, options: UnsavedChangesOptions = {}): UnsavedChangesResult {
  const i18n = useI18n(handle)
  const language = () => options.i18n ?? i18n()
  let snapshot: UnsavedChangesSnapshot = { dirty: Boolean(options.dirty), promptActive: false }
  const holder = bindControllerLifecycle(
    handle,
    () => new UnsavedChangesController({ ...options, i18n: language() }),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  const localized = () => {
    const controller = holder.get()
    controller?.setI18n(language())
    return controller
  }
  return {
    state: () => {
      localized()
      return snapshot
    },
    setDirty: dirty => holder.get()?.setDirty(dirty),
    markDirty: () => holder.get()?.markDirty(),
    markClean: () => holder.get()?.markClean(),
    confirmLeave: msg => localized()?.confirmLeave(msg) ?? Promise.resolve(true),
    guardNavigation: (nav, msg) => localized()?.guardNavigation(nav, msg) ?? Promise.resolve(true),
  }
}

// 620: Form draft
export interface FormDraftResult<T extends Record<string, unknown>> {
  state: () => FormDraftSnapshot<T>
  save: (values: T) => boolean
  saveNow: (values: T) => boolean
  saveForm: (form: HTMLFormElement) => boolean
  flush: () => boolean
  restore: () => T | null
  discard: () => void
  clear: () => void
  refresh: () => FormDraftSnapshot<T>
}

export function useFormDraft<T extends Record<string, unknown> = Record<string, unknown>>(
  handle: HookHandle,
  options: FormDraftOptions<T>,
): FormDraftResult<T> {
  let snapshot: FormDraftSnapshot<T> = {
    status: 'empty',
    hasDraft: false,
    draft: null,
    savedAt: null,
    storageStatus: 'unavailable',
    error: null,
  }
  const holder = bindControllerLifecycle(
    handle,
    () => new FormDraftController<T>(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    save: values => holder.get()?.save(values) ?? false,
    saveNow: values => holder.get()?.saveNow(values) ?? false,
    saveForm: form => holder.get()?.saveForm(form) ?? false,
    flush: () => holder.get()?.flush() ?? false,
    restore: () => holder.get()?.restore() ?? null,
    discard: () => holder.get()?.discard(),
    clear: () => holder.get()?.clear(),
    refresh: () => holder.get()?.refresh() ?? snapshot,
  }
}

// 621: Async action
export interface AsyncActionResult<TArgs extends unknown[], TResult> {
  state: () => AsyncActionSnapshot<TResult>
  run: (...args: TArgs) => Promise<TResult | undefined>
  cancel: () => void
  reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  signal: () => AbortSignal | undefined
}

export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  handle: HookHandle,
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): AsyncActionResult<TArgs, TResult> {
  const controller = new AsyncActionController<TArgs, TResult>(action, options)
  const unsub = controller.subscribe(() => {
    if (!handle.signal.aborted) void handle.update()
  })
  handle.queueTask(() => {
    if (handle.signal.aborted) {
      unsub()
      controller.dispose()
      return
    }
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller.dispose()
    }, { once: true })
  })
  return {
    state: () => controller.getSnapshot(),
    run: (...args) => (handle.signal.aborted ? Promise.resolve(undefined) : controller.run(...args)),
    cancel: () => controller.cancel(),
    reset: () => controller.reset(),
    signal: () => controller.signal,
  }
}

// 622: Delayed loading
export function useDelayedLoading(
  handle: HookHandle,
  loading: () => boolean,
  options: Omit<DelayedLoadingOptions, 'loading'> = {},
): () => boolean {
  let controller: DelayedLoadingController | undefined
  let visible = Boolean(loading()) && (options.delayMs ?? 200) === 0
  let lastSeen = Boolean(loading())

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    controller = new DelayedLoadingController({ ...options, loading: lastSeen })
    visible = controller.getSnapshot().visible
    const unsub = controller.subscribe(() => {
      if (!handle.signal.aborted && controller) {
        visible = controller.getSnapshot().visible
        void handle.update()
      }
    })
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller?.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const next = Boolean(loading())
    if (next !== lastSeen) {
      lastSeen = next
      if (controller && !handle.signal.aborted) {
        handle.queueTask(() => {
          if (!handle.signal.aborted) controller?.setLoading(lastSeen)
        })
      }
    }
    return visible
  }
}

// 623: Undo/redo
export interface UndoRedoResult<T> {
  state: () => UndoRedoSnapshot<T>
  set: (next: T | ((previous: T) => T), options?: UndoRedoSetOptions) => void
  undo: () => T
  redo: () => T
  commitGroup: () => void
  reset: (nextValue: T) => void
  clearHistory: () => void
}

export function useUndoRedo<T>(
  handle: HookHandle,
  initialValue: T,
  options: UndoRedoOptions<T> = {},
): UndoRedoResult<T> {
  const controller = new UndoRedoController<T>(initialValue, options)
  const unsub = controller.subscribe(() => {
    if (!handle.signal.aborted) void handle.update()
  })
  handle.queueTask(() => {
    if (handle.signal.aborted) {
      unsub()
      controller.dispose()
      return
    }
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller.dispose()
    }, { once: true })
  })
  return {
    state: () => controller.getSnapshot(),
    set: (next, setOptions) => controller.set(next, setOptions),
    undo: () => controller.undo(),
    redo: () => controller.redo(),
    commitGroup: () => controller.commitGroup(),
    reset: next => controller.reset(next),
    clearHistory: () => controller.clearHistory(),
  }
}

// 624: Table URL state
export interface TableUrlStateResult {
  state: () => TableUrlState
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

export function useTableUrlState(
  handle: HookHandle,
  options: TableUrlStateOptions = {},
): TableUrlStateResult {
  let snapshot: TableUrlState = parseTableUrlState(options.initialSearch ?? '', options)
  const holder = bindControllerLifecycle(
    handle,
    () => new TableUrlStateController(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    setSort: sort => holder.get()?.setSort(sort),
    toggleSort: col => holder.get()?.toggleSort(col),
    setFilter: (key, val) => holder.get()?.setFilter(key, val),
    setFilters: filters => holder.get()?.setFilters(filters),
    clearFilters: () => holder.get()?.clearFilters(),
    setPage: page => holder.get()?.setPage(page),
    setPageSize: size => holder.get()?.setPageSize(size),
    reset: () => holder.get()?.reset(),
    syncFromLocation: () => holder.get()?.syncFromLocation(),
  }
}

// 628: Network status
export function useNetworkStatus(
  handle: HookHandle,
  options: NetworkStatusOptions = {},
): () => NetworkStatusSnapshot {
  let snapshot: NetworkStatusSnapshot = {
    online: null,
    quality: 'unknown',
    effectiveType: 'unknown',
    saveData: null,
    downlink: null,
    rtt: null,
    connectionSupported: false,
  }
  const holder = bindControllerLifecycle(
    handle,
    () => new NetworkStatusController(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return () => snapshot
}

// 629: Element in viewport
export interface InViewportResult {
  state: () => InViewportSnapshot
  mix: MixValue<Element>
}

export function useInViewport(
  handle: HookHandle,
  options: InViewportOptions = {},
): InViewportResult {
  let snapshot: InViewportSnapshot = {
    inView: Boolean(options.fallback),
    intersectionRatio: options.fallback ? 1 : 0,
    supported: false,
  }
  const controller = new InViewportController(options)
  const unsub = controller.subscribe(() => {
    if (!handle.signal.aborted) {
      snapshot = controller.getSnapshot()
      void handle.update()
    }
  })
  handle.queueTask(() => {
    if (handle.signal.aborted) {
      unsub()
      controller.dispose()
      return
    }
    snapshot = controller.getSnapshot()
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller.dispose()
    }, { once: true })
  })

  const mix = ref((node: Element, localSignal: AbortSignal) => {
    if (handle.signal.aborted || localSignal.aborted) return
    controller.observe(node)
    localSignal.addEventListener('abort', () => controller.observe(null), { once: true })
  })

  return { state: () => snapshot, mix }
}

// 630: Scroll position and direction
export interface ScrollPositionResult {
  state: () => ScrollPositionSnapshot
  mix: MixValue<Element>
}

export function useScrollPosition(
  handle: HookHandle,
  options: ScrollPositionOptions & { target?: Window | Element | null | (() => Window | Element | null | undefined) } = {},
): ScrollPositionResult {
  let snapshot: ScrollPositionSnapshot = {
    x: 0,
    y: 0,
    directionX: 'none',
    directionY: 'none',
    atTop: true,
    atBottom: false,
  }
  const controller = new ScrollPositionController({ threshold: options.threshold, throttleMs: options.throttleMs })
  const unsub = controller.subscribe(() => {
    if (!handle.signal.aborted) {
      snapshot = controller.getSnapshot()
      void handle.update()
    }
  })

  let attachedByMix = false
  handle.queueTask(() => {
    if (handle.signal.aborted) {
      unsub()
      controller.dispose()
      return
    }
    if (!attachedByMix) {
      // Without a target follow the page; an element that is not mounted yet is not the page.
      const target = typeof options.target === 'function' ? options.target() ?? null : options.target
      controller.observe(target)
      snapshot = controller.getSnapshot()
    }
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller.dispose()
    }, { once: true })
  })

  const mix = ref((node: Element, localSignal: AbortSignal) => {
    if (handle.signal.aborted || localSignal.aborted) return
    attachedByMix = true
    controller.observe(node)
    localSignal.addEventListener('abort', () => controller.observe(null), { once: true })
  })

  return { state: () => snapshot, mix }
}

// 638: Fullscreen mode
export interface FullscreenResult {
  state: () => FullscreenSnapshot
  mix: MixValue<Element>
  enter: (target?: Element | null) => Promise<boolean>
  exit: () => Promise<boolean>
  toggle: (target?: Element | null) => Promise<boolean>
}

export function useFullscreen(
  handle: HookHandle,
  options: Omit<FullscreenOptions, 'target'> = {},
): FullscreenResult {
  let targetEl: Element | null = null
  let snapshot: FullscreenSnapshot = { isFullscreen: false, supported: false, error: null }
  const holder = bindControllerLifecycle(
    handle,
    () => new FullscreenController({ ...options, target: () => targetEl }),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  const mix = ref((node: Element, localSignal: AbortSignal) => {
    targetEl = node
    localSignal.addEventListener('abort', () => {
      if (targetEl === node) targetEl = null
    }, { once: true })
  })
  return {
    state: () => snapshot,
    mix,
    enter: target => holder.get()?.enter(target) ?? Promise.resolve(false),
    exit: () => holder.get()?.exit() ?? Promise.resolve(false),
    toggle: target => holder.get()?.toggle(target) ?? Promise.resolve(false),
  }
}

// 639: Page visibility
export function usePageVisibility(handle: HookHandle): () => PageVisibilitySnapshot {
  let snapshot: PageVisibilitySnapshot = { visible: true, hidden: false, state: 'visible' }
  const holder = bindControllerLifecycle(
    handle,
    () => new PageVisibilityController(),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return () => snapshot
}

// 640: Idle
export interface IdleResult {
  state: () => IdleSnapshot
  reset: () => void
  pause: () => void
  resume: () => void
}

export function useIdle(handle: HookHandle, options: IdleOptions = {}): IdleResult {
  let snapshot: IdleSnapshot = { idle: Boolean(options.initialIdle), lastActiveAt: 0 }
  const holder = bindControllerLifecycle(
    handle,
    () => new IdleController(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    reset: () => holder.get()?.reset(),
    pause: () => holder.get()?.pause(),
    resume: () => holder.get()?.resume(),
  }
}

// 641: Countdown
export interface CountdownResult {
  state: () => CountdownTimerSnapshot
  start: (durationMs?: number) => void
  startUntil: (targetTime: number) => void
  pause: () => void
  resume: () => void
  reset: (durationMs?: number) => void
  sync: () => void
}

export function useCountdown(handle: HookHandle, options: CountdownTimerOptions = {}): CountdownResult {
  let snapshot: CountdownTimerSnapshot = {
    remainingMs: options.durationMs ?? 0,
    running: false,
    completed: false,
    targetTime: options.targetTime ?? null,
  }
  const holder = bindControllerLifecycle(
    handle,
    () => new CountdownTimerController(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    start: ms => holder.get()?.start(ms),
    startUntil: ts => holder.get()?.startUntil(ts),
    pause: () => holder.get()?.pause(),
    resume: () => holder.get()?.resume(),
    reset: ms => holder.get()?.reset(ms),
    sync: () => holder.get()?.sync(),
  }
}

// 642: Cross-tab state
export interface CrossTabStateResult<T> {
  state: () => CrossTabStateSnapshot<T>
  set: (next: T | ((previous: T) => T)) => void
  reset: () => void
}

export function useCrossTabState<T>(
  handle: HookHandle,
  key: string,
  options: CrossTabStateOptions<T>,
): CrossTabStateResult<T> {
  let snapshot: CrossTabStateSnapshot<T> = { value: options.defaultValue, transport: 'memory' }
  const holder = bindControllerLifecycle(
    handle,
    () => new CrossTabStateController<T>(key, options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    set: next => holder.get()?.set(next),
    reset: () => holder.get()?.reset(),
  }
}

// 643: Share
export interface ShareResult {
  state: () => ShareSnapshot
  share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  reset: () => void
}

export function useShare(handle: HookHandle, options: ShareOptions = {}): ShareResult {
  let snapshot: ShareSnapshot = { status: 'idle', nativeSupported: false, canCopyFallback: false, error: null }
  const holder = bindControllerLifecycle(
    handle,
    () => new ShareController(options),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  return {
    state: () => snapshot,
    share: payload => holder.get()?.share(payload) ?? Promise.resolve('error' as const),
    reset: () => holder.get()?.reset(),
  }
}

// 644: Print section
export interface PrintSectionResult {
  state: () => PrintSectionSnapshot
  mix: MixValue<Element>
  print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  cancel: () => void
}

export function usePrintSection(
  handle: HookHandle,
  options: PrintSectionOptions = {},
): PrintSectionResult {
  let targetEl: Element | null = null
  let snapshot: PrintSectionSnapshot = { printing: false, supported: false }
  const holder = bindControllerLifecycle(
    handle,
    () => new PrintSectionController({ ...options, target: () => targetEl }),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  const mix = ref((node: Element, localSignal: AbortSignal) => {
    targetEl = node
    localSignal.addEventListener('abort', () => {
      if (targetEl === node) targetEl = null
    }, { once: true })
  })
  return {
    state: () => snapshot,
    mix,
    print: (target, override) => holder.get()?.print(target, override) ?? false,
    cancel: () => holder.get()?.cancel(),
  }
}

// 645: Throttled callback
export interface ThrottledCallbackResult<TArgs extends unknown[]> {
  call: (...args: TArgs) => void
  flush: () => void
  cancel: () => void
  pending: () => boolean
}

export function useThrottledCallback<TArgs extends unknown[] = []>(
  handle: HookHandle,
  callback: (...args: TArgs) => void,
  options: ThrottleOptions = {},
): ThrottledCallbackResult<TArgs> {
  const throttler = new Throttler<TArgs>((...args) => {
    if (!handle.signal.aborted) callback(...args)
  }, options)
  handle.queueTask(() => {
    if (handle.signal.aborted) {
      throttler.cancel()
      return
    }
    handle.signal.addEventListener('abort', () => throttler.cancel(), { once: true })
  })
  return {
    call: (...args) => { if (!handle.signal.aborted) throttler.call(...args) },
    flush: () => throttler.flush(),
    cancel: () => throttler.cancel(),
    pending: () => throttler.pending(),
  }
}

// 646: Object URL
export function useObjectUrl(
  handle: HookHandle,
  source: MaybeAccessor<ObjectUrlSource>,
): () => string | null {
  let controller: ObjectUrlController | undefined
  let url: string | null = null
  let lastSource: ObjectUrlSource = undefined

  handle.queueTask(() => {
    if (handle.signal.aborted) return
    controller = new ObjectUrlController()
    const current = read(source)
    lastSource = current
    url = controller.setSource(current)
    const unsub = controller.subscribe(() => {
      if (!handle.signal.aborted && controller) {
        url = controller.getSnapshot().url
        void handle.update()
      }
    })
    if (url !== null) void handle.update()
    handle.signal.addEventListener('abort', () => {
      unsub()
      controller?.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const next = read(source)
    if (next !== lastSource) {
      lastSource = next
      if (controller && !handle.signal.aborted) {
        url = controller.setSource(next, false)
      }
    }
    return url
  }
}

// 647: Speech synthesis
export interface SpeechSynthesisResult {
  state: () => SpeechSynthesisSnapshot
  speak: (text: string, options?: SpeechSpeakOptions) => boolean
  pause: () => void
  resume: () => void
  cancel: () => void
  setLang: (lang: string | undefined) => void
  setVoice: (voiceURI: string | undefined) => void
}

export function useSpeechSynthesis(
  handle: LocalizedHookHandle,
  options: SpeechSynthesisOptions = {},
): SpeechSynthesisResult {
  const i18n = useI18n(handle)
  const language = () => options.i18n ?? i18n()
  let snapshot: SpeechSynthesisSnapshot = {
    available: false,
    status: 'unavailable',
    voices: [],
    matchingVoices: [],
    selectedVoice: null,
    error: null,
  }
  const holder = bindControllerLifecycle(
    handle,
    () => new SpeechSynthesisController({ ...options, i18n: language() }),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  const localized = () => {
    const controller = holder.get()
    controller?.setI18n(language())
    return controller
  }
  return {
    state: () => {
      localized()
      return snapshot
    },
    speak: (text, speakOpts) => holder.get()?.speak(text, speakOpts) ?? false,
    pause: () => holder.get()?.pause(),
    resume: () => holder.get()?.resume(),
    cancel: () => holder.get()?.cancel(),
    setLang: lang => holder.get()?.setLang(lang),
    setVoice: uri => holder.get()?.setVoice(uri),
  }
}

// 648: Dictation
export interface DictationResult {
  state: () => DictationSnapshot
  start: (options?: DictationStartOptions) => boolean
  stop: () => void
  abort: () => void
  reset: () => void
  acknowledgeDisclosure: () => void
  revokeDisclosure: () => void
  setLang: (lang: string | undefined) => void
}

export function useDictation(
  handle: LocalizedHookHandle,
  options: DictationOptions = {},
): DictationResult {
  const i18n = useI18n(handle)
  const language = () => options.i18n ?? i18n()
  let snapshot: DictationSnapshot = {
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
  const holder = bindControllerLifecycle(
    handle,
    () => new DictationController({ ...options, i18n: language() }),
    ctrl => { snapshot = ctrl.getSnapshot() },
    () => { const ctrl = holder.get(); if (ctrl) snapshot = ctrl.getSnapshot() },
  )
  const localized = () => {
    const controller = holder.get()
    controller?.setI18n(language())
    return controller
  }
  return {
    state: () => {
      localized()
      return snapshot
    },
    start: startOpts => holder.get()?.start(startOpts) ?? false,
    stop: () => holder.get()?.stop(),
    abort: () => holder.get()?.abort(),
    reset: () => holder.get()?.reset(),
    acknowledgeDisclosure: () => holder.get()?.acknowledgeDisclosure(),
    revokeDisclosure: () => holder.get()?.revokeDisclosure(),
    setLang: lang => holder.get()?.setLang(lang),
  }
}
