import { computed, onMounted, onUnmounted, shallowRef, toValue, watch } from 'vue'
import type { ComputedRef, MaybeRefOrGetter, WatchStopHandle } from 'vue'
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
import { useI18n } from './i18n.js'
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

function useClientController<
  TSnapshot,
  TController extends {
    getSnapshot(): TSnapshot
    subscribe(listener: () => void): () => void
    dispose(): void
  },
>(initial: TSnapshot, factory: () => TController) {
  const snapshot = shallowRef<TSnapshot>(initial)
  let controller: TController | undefined
  let unsub: (() => void) | undefined

  onMounted(() => {
    controller = factory()
    snapshot.value = controller.getSnapshot()
    unsub = controller.subscribe(() => {
      if (controller) snapshot.value = controller.getSnapshot()
    })
  })

  onUnmounted(() => {
    unsub?.()
    unsub = undefined
    controller?.dispose()
    controller = undefined
  })

  return {
    state: computed(() => snapshot.value),
    get: () => controller,
  }
}

// 619: Unsaved changes
export interface UseUnsavedChangesReturn {
  state: ComputedRef<UnsavedChangesSnapshot>
  setDirty: (dirty: boolean) => void
  markDirty: () => void
  markClean: () => void
  confirmLeave: (customMessage?: string) => Promise<boolean>
  guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function useUnsavedChanges(options: UnsavedChangesOptions = {}): UseUnsavedChangesReturn {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.value
  const { state, get } = useClientController<UnsavedChangesSnapshot, UnsavedChangesController>(
    { dirty: Boolean(options.dirty), promptActive: false },
    () => new UnsavedChangesController({ ...options, i18n: language() }),
  )
  watch(language, next => get()?.setI18n(next))
  return {
    state,
    setDirty: dirty => get()?.setDirty(dirty),
    markDirty: () => get()?.markDirty(),
    markClean: () => get()?.markClean(),
    confirmLeave: msg => get()?.confirmLeave(msg) ?? Promise.resolve(true),
    guardNavigation: (nav, msg) => get()?.guardNavigation(nav, msg) ?? Promise.resolve(true),
  }
}

// 620: Form draft
export interface UseFormDraftReturn<T extends Record<string, unknown>> {
  state: ComputedRef<FormDraftSnapshot<T>>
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
  options: FormDraftOptions<T>,
): UseFormDraftReturn<T> {
  const initial: FormDraftSnapshot<T> = {
    status: 'empty',
    hasDraft: false,
    draft: null,
    savedAt: null,
    storageStatus: 'unavailable',
    error: null,
  }
  const { state, get } = useClientController<FormDraftSnapshot<T>, FormDraftController<T>>(
    initial,
    () => new FormDraftController<T>(options),
  )
  return {
    state,
    save: values => get()?.save(values) ?? false,
    saveNow: values => get()?.saveNow(values) ?? false,
    saveForm: form => get()?.saveForm(form) ?? false,
    flush: () => get()?.flush() ?? false,
    restore: () => get()?.restore() ?? null,
    discard: () => get()?.discard(),
    clear: () => get()?.clear(),
    refresh: () => get()?.refresh() ?? state.value,
  }
}

// 621: Async action
export interface UseAsyncActionReturn<TArgs extends unknown[], TResult> {
  state: ComputedRef<AsyncActionSnapshot<TResult>>
  run: (...args: TArgs) => Promise<TResult | undefined>
  cancel: () => void
  reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  signal: () => AbortSignal | undefined
}

export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): UseAsyncActionReturn<TArgs, TResult> {
  const controller = new AsyncActionController<TArgs, TResult>(action, options)
  const snapshot = shallowRef<AsyncActionSnapshot<TResult>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => {
    snapshot.value = controller.getSnapshot()
  })
  onUnmounted(() => {
    unsub()
    controller.dispose()
  })
  return {
    state: computed(() => snapshot.value),
    run: (...args) => controller.run(...args),
    cancel: () => controller.cancel(),
    reset: () => controller.reset(),
    signal: () => controller.signal,
  }
}

// 622: Delayed loading
export function useDelayedLoading(
  loading: MaybeRefOrGetter<boolean>,
  options: Omit<DelayedLoadingOptions, 'loading'> = {},
): ComputedRef<boolean> {
  const delayMs = options.delayMs ?? 200
  const visible = shallowRef<boolean>(Boolean(toValue(loading)) && delayMs === 0)
  let controller: DelayedLoadingController | undefined
  let unsub: (() => void) | undefined
  let stopWatch: WatchStopHandle | undefined

  onMounted(() => {
    controller = new DelayedLoadingController({ ...options, loading: Boolean(toValue(loading)) })
    visible.value = controller.getSnapshot().visible
    unsub = controller.subscribe(() => {
      if (controller) visible.value = controller.getSnapshot().visible
    })
    stopWatch = watch(
      () => Boolean(toValue(loading)),
      next => controller?.setLoading(next),
      { flush: 'sync' },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    unsub?.()
    unsub = undefined
    controller?.dispose()
    controller = undefined
  })

  return computed(() => visible.value)
}

// 623: Undo and redo
export interface UseUndoRedoReturn<T> {
  state: ComputedRef<UndoRedoSnapshot<T>>
  set: (next: T | ((previous: T) => T), options?: UndoRedoSetOptions) => void
  undo: () => T
  redo: () => T
  commitGroup: () => void
  reset: (nextValue: T) => void
  clearHistory: () => void
}

export function useUndoRedo<T>(
  initialValue: T,
  options: UndoRedoOptions<T> = {},
): UseUndoRedoReturn<T> {
  const controller = new UndoRedoController<T>(initialValue, options)
  const snapshot = shallowRef<UndoRedoSnapshot<T>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => {
    snapshot.value = controller.getSnapshot()
  })
  onUnmounted(() => {
    unsub()
    controller.dispose()
  })
  return {
    state: computed(() => snapshot.value),
    set: (next, setOpts) => controller.set(next, setOpts),
    undo: () => controller.undo(),
    redo: () => controller.redo(),
    commitGroup: () => controller.commitGroup(),
    reset: next => controller.reset(next),
    clearHistory: () => controller.clearHistory(),
  }
}

// 624: Table URL state
export interface UseTableUrlStateReturn {
  state: ComputedRef<TableUrlState>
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

export function useTableUrlState(options: TableUrlStateOptions = {}): UseTableUrlStateReturn {
  const { state, get } = useClientController<TableUrlState, TableUrlStateController>(
    parseTableUrlState(options.initialSearch ?? '', options),
    () => new TableUrlStateController(options),
  )
  return {
    state,
    setSort: sort => get()?.setSort(sort),
    toggleSort: col => get()?.toggleSort(col),
    setFilter: (key, val) => get()?.setFilter(key, val),
    setFilters: filters => get()?.setFilters(filters),
    clearFilters: () => get()?.clearFilters(),
    setPage: page => get()?.setPage(page),
    setPageSize: size => get()?.setPageSize(size),
    reset: () => get()?.reset(),
    syncFromLocation: () => get()?.syncFromLocation(),
  }
}

// 628: Network status
export function useNetworkStatus(options: NetworkStatusOptions = {}): ComputedRef<NetworkStatusSnapshot> {
  return useClientController<NetworkStatusSnapshot, NetworkStatusController>(
    {
      online: null,
      quality: 'unknown',
      effectiveType: 'unknown',
      saveData: null,
      downlink: null,
      rtt: null,
      connectionSupported: false,
    },
    () => new NetworkStatusController(options),
  ).state
}

// 629: Element in viewport
export function useInViewport(
  target: MaybeRefOrGetter<Element | null | undefined>,
  options: InViewportOptions = {},
): ComputedRef<InViewportSnapshot> {
  const fallback = Boolean(options.fallback)
  const snapshot = shallowRef<InViewportSnapshot>({
    inView: fallback,
    intersectionRatio: fallback ? 1 : 0,
    supported: false,
  })
  let controller: InViewportController | undefined
  let unsub: (() => void) | undefined
  let stopWatch: WatchStopHandle | undefined

  onMounted(() => {
    controller = new InViewportController(options)
    unsub = controller.subscribe(() => {
      if (controller) snapshot.value = controller.getSnapshot()
    })
    stopWatch = watch(
      () => toValue(target),
      el => {
        controller?.observe(el ?? null)
        if (controller) snapshot.value = controller.getSnapshot()
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    unsub?.()
    unsub = undefined
    controller?.dispose()
    controller = undefined
  })

  return computed(() => snapshot.value)
}

// 630: Scroll position and direction
export function useScrollPosition(
  target?: MaybeRefOrGetter<Window | Element | null | undefined>,
  options: ScrollPositionOptions = {},
): ComputedRef<ScrollPositionSnapshot> {
  const snapshot = shallowRef<ScrollPositionSnapshot>({
    x: 0,
    y: 0,
    directionX: 'none',
    directionY: 'none',
    atTop: true,
    atBottom: false,
  })
  let controller: ScrollPositionController | undefined
  let unsub: (() => void) | undefined
  let stopWatch: WatchStopHandle | undefined

  onMounted(() => {
    controller = new ScrollPositionController(options)
    unsub = controller.subscribe(() => {
      if (controller) snapshot.value = controller.getSnapshot()
    })
    stopWatch = watch(
      // Without a target follow the page; an element that is not mounted yet is not the page.
      () => (target !== undefined ? toValue(target) ?? null : undefined),
      resolved => {
        controller?.observe(resolved)
        if (controller) snapshot.value = controller.getSnapshot()
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    unsub?.()
    unsub = undefined
    controller?.dispose()
    controller = undefined
  })

  return computed(() => snapshot.value)
}

// 638: Fullscreen mode
export interface UseFullscreenReturn {
  state: ComputedRef<FullscreenSnapshot>
  enter: (target?: Element | null) => Promise<boolean>
  exit: () => Promise<boolean>
  toggle: (target?: Element | null) => Promise<boolean>
}

export function useFullscreen(
  target?: MaybeRefOrGetter<Element | null | undefined>,
  options: Omit<FullscreenOptions, 'target'> = {},
): UseFullscreenReturn {
  const { state, get } = useClientController<FullscreenSnapshot, FullscreenController>(
    { isFullscreen: false, supported: false, error: null },
    () => new FullscreenController({ ...options, target: target !== undefined ? () => toValue(target) : undefined }),
  )
  return {
    state,
    enter: el => get()?.enter(el) ?? Promise.resolve(false),
    exit: () => get()?.exit() ?? Promise.resolve(false),
    toggle: el => get()?.toggle(el) ?? Promise.resolve(false),
  }
}

// 639: Page visibility
export function usePageVisibility(): ComputedRef<PageVisibilitySnapshot> {
  return useClientController<PageVisibilitySnapshot, PageVisibilityController>(
    { visible: true, hidden: false, state: 'visible' },
    () => new PageVisibilityController(),
  ).state
}

// 640: Idle
export interface UseIdleReturn {
  state: ComputedRef<IdleSnapshot>
  reset: () => void
  pause: () => void
  resume: () => void
}

export function useIdle(options: IdleOptions = {}): UseIdleReturn {
  const { state, get } = useClientController<IdleSnapshot, IdleController>(
    { idle: Boolean(options.initialIdle), lastActiveAt: 0 },
    () => new IdleController(options),
  )
  return {
    state,
    reset: () => get()?.reset(),
    pause: () => get()?.pause(),
    resume: () => get()?.resume(),
  }
}

// 641: Countdown
export interface UseCountdownReturn {
  state: ComputedRef<CountdownTimerSnapshot>
  start: (durationMs?: number) => void
  startUntil: (targetTime: number) => void
  pause: () => void
  resume: () => void
  reset: (durationMs?: number) => void
  sync: () => void
}

export function useCountdown(options: CountdownTimerOptions = {}): UseCountdownReturn {
  const { state, get } = useClientController<CountdownTimerSnapshot, CountdownTimerController>(
    {
      remainingMs: options.durationMs ?? 0,
      running: false,
      completed: false,
      targetTime: options.targetTime ?? null,
    },
    () => new CountdownTimerController(options),
  )
  return {
    state,
    start: ms => get()?.start(ms),
    startUntil: ts => get()?.startUntil(ts),
    pause: () => get()?.pause(),
    resume: () => get()?.resume(),
    reset: ms => get()?.reset(ms),
    sync: () => get()?.sync(),
  }
}

// 642: Cross-tab state
export interface UseCrossTabStateReturn<T> {
  state: ComputedRef<CrossTabStateSnapshot<T>>
  set: (next: T | ((previous: T) => T)) => void
  reset: () => void
}

export function useCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): UseCrossTabStateReturn<T> {
  const { state, get } = useClientController<CrossTabStateSnapshot<T>, CrossTabStateController<T>>(
    { value: options.defaultValue, transport: 'memory' },
    () => new CrossTabStateController<T>(key, options),
  )
  return {
    state,
    set: next => get()?.set(next),
    reset: () => get()?.reset(),
  }
}

// 643: Share
export interface UseShareReturn {
  state: ComputedRef<ShareSnapshot>
  share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  reset: () => void
}

export function useShare(options: ShareOptions = {}): UseShareReturn {
  const { state, get } = useClientController<ShareSnapshot, ShareController>(
    { status: 'idle', nativeSupported: false, canCopyFallback: false, error: null },
    () => new ShareController(options),
  )
  return {
    state,
    share: payload => get()?.share(payload) ?? Promise.resolve('error' as const),
    reset: () => get()?.reset(),
  }
}

// 644: Print section
export interface UsePrintSectionReturn {
  state: ComputedRef<PrintSectionSnapshot>
  print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  cancel: () => void
}

export function usePrintSection(
  target?: MaybeRefOrGetter<Element | null | undefined>,
  options: PrintSectionOptions = {},
): UsePrintSectionReturn {
  const { state, get } = useClientController<PrintSectionSnapshot, PrintSectionController>(
    { printing: false, supported: false },
    () => new PrintSectionController({ ...options, target: target !== undefined ? () => toValue(target) : undefined }),
  )
  return {
    state,
    print: (el, override) => get()?.print(el, override) ?? false,
    cancel: () => get()?.cancel(),
  }
}

// 645: Throttled callback
export interface UseThrottledCallbackReturn<TArgs extends unknown[]> {
  call: (...args: TArgs) => void
  flush: () => void
  cancel: () => void
  pending: () => boolean
}

export function useThrottledCallback<TArgs extends unknown[] = []>(
  callback: (...args: TArgs) => void,
  options: ThrottleOptions = {},
): UseThrottledCallbackReturn<TArgs> {
  const throttler = new Throttler<TArgs>(callback, options)
  onUnmounted(() => throttler.cancel())
  return {
    call: (...args) => throttler.call(...args),
    flush: () => throttler.flush(),
    cancel: () => throttler.cancel(),
    pending: () => throttler.pending(),
  }
}

// 646: Object URL
export function useObjectUrl(source: MaybeRefOrGetter<ObjectUrlSource>): ComputedRef<string | null> {
  const url = shallowRef<string | null>(null)
  let controller: ObjectUrlController | undefined
  let stopWatch: WatchStopHandle | undefined

  onMounted(() => {
    controller = new ObjectUrlController()
    stopWatch = watch(
      () => toValue(source),
      next => {
        url.value = controller?.setSource(next) ?? null
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
    stopWatch = undefined
    controller?.dispose()
    controller = undefined
  })

  return computed(() => url.value)
}

// 647: Speech synthesis
export interface UseSpeechSynthesisReturn {
  state: ComputedRef<SpeechSynthesisSnapshot>
  speak: (text: string, options?: SpeechSpeakOptions) => boolean
  pause: () => void
  resume: () => void
  cancel: () => void
  setLang: (lang: string | undefined) => void
  setVoice: (voiceURI: string | undefined) => void
}

export function useSpeechSynthesis(options: SpeechSynthesisOptions = {}): UseSpeechSynthesisReturn {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.value
  const { state, get } = useClientController<SpeechSynthesisSnapshot, SpeechSynthesisController>(
    { available: false, status: 'unavailable', voices: [], matchingVoices: [], selectedVoice: null, error: null },
    () => new SpeechSynthesisController({ ...options, i18n: language() }),
  )
  watch(language, next => get()?.setI18n(next))
  return {
    state,
    speak: (text, speakOpts) => get()?.speak(text, speakOpts) ?? false,
    pause: () => get()?.pause(),
    resume: () => get()?.resume(),
    cancel: () => get()?.cancel(),
    setLang: lang => get()?.setLang(lang),
    setVoice: uri => get()?.setVoice(uri),
  }
}

// 648: Dictation
export interface UseDictationReturn {
  state: ComputedRef<DictationSnapshot>
  start: (options?: DictationStartOptions) => boolean
  stop: () => void
  abort: () => void
  reset: () => void
  acknowledgeDisclosure: () => void
  revokeDisclosure: () => void
  setLang: (lang: string | undefined) => void
}

export function useDictation(options: DictationOptions = {}): UseDictationReturn {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.value
  const { state, get } = useClientController<DictationSnapshot, DictationController>(
    {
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
    },
    () => new DictationController({ ...options, i18n: language() }),
  )
  watch(language, next => get()?.setI18n(next))
  return {
    state,
    start: startOpts => get()?.start(startOpts) ?? false,
    stop: () => get()?.stop(),
    abort: () => get()?.abort(),
    reset: () => get()?.reset(),
    acknowledgeDisclosure: () => get()?.acknowledgeDisclosure(),
    revokeDisclosure: () => get()?.revokeDisclosure(),
    setLang: lang => get()?.setLang(lang),
  }
}
