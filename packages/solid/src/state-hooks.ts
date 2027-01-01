import { createEffect, createSignal, onCleanup, onSettled, untrack } from 'solid-js'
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

function useSolidController<
  TSnapshot extends object,
  TController extends {
    getSnapshot(): TSnapshot
    subscribe(listener: () => void): () => void
    dispose(): void
  },
>(initial: TSnapshot, factory: () => TController) {
  let controller: TController | undefined
  const [state, setState] = createSignal<{ value: TSnapshot }>({ value: initial })

  // The first render must match the server, so browser state is read only after it.
  onSettled(() => {
    const active = untrack(factory)
    controller = active
    setState({ value: active.getSnapshot() })
    active.subscribe(() => setState({ value: active.getSnapshot() }))
    return () => {
      active.dispose()
      controller = undefined
    }
  })

  return { state: () => state().value, get: () => controller }
}

// 619: Unsaved changes
export interface UnsavedChangesHandle {
  state: () => UnsavedChangesSnapshot
  setDirty: (dirty: boolean) => void
  markDirty: () => void
  markClean: () => void
  confirmLeave: (customMessage?: string) => Promise<boolean>
  guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function useUnsavedChanges(options: UnsavedChangesOptions = {}): UnsavedChangesHandle {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = useSolidController<UnsavedChangesSnapshot, UnsavedChangesController>(
    { dirty: Boolean(options.dirty), promptActive: false },
    () => new UnsavedChangesController({ ...options, i18n: language() }),
  )
  createEffect(language, next => { get()?.setI18n(next) })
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
export interface FormDraftHandle<T extends Record<string, unknown>> {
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
  options: FormDraftOptions<T>,
): FormDraftHandle<T> {
  const initial: FormDraftSnapshot<T> = {
    status: 'empty',
    hasDraft: false,
    draft: null,
    savedAt: null,
    storageStatus: 'unavailable',
    error: null,
  }
  const { state, get } = useSolidController<FormDraftSnapshot<T>, FormDraftController<T>>(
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
    refresh: () => get()?.refresh() ?? initial,
  }
}

// 621: Async action
export interface AsyncActionHandle<TArgs extends unknown[], TResult> {
  state: () => AsyncActionSnapshot<TResult>
  run: (...args: TArgs) => Promise<TResult | undefined>
  cancel: () => void
  reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  signal: () => AbortSignal | undefined
}

export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): AsyncActionHandle<TArgs, TResult> {
  const controller = untrack(() => new AsyncActionController<TArgs, TResult>(action, options))
  const [state, setState] = createSignal<AsyncActionSnapshot<TResult>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => setState(() => controller.getSnapshot()))
  onCleanup(() => {
    unsub()
    controller.dispose()
  })
  return {
    state,
    run: (...args) => controller.run(...args),
    cancel: () => controller.cancel(),
    reset: () => controller.reset(),
    signal: () => controller.signal,
  }
}

// 622: Delayed loading
export function useDelayedLoading(
  loading: () => boolean,
  options: Omit<DelayedLoadingOptions, 'loading'> = {},
): () => boolean {
  const initial = Boolean(untrack(loading))
  const controller = untrack(() => new DelayedLoadingController({ ...options, loading: initial }))
  const [visible, setVisible] = createSignal<boolean>(controller.getSnapshot().visible)
  const unsub = controller.subscribe(() => setVisible(controller.getSnapshot().visible))

  createEffect(loading, next => {
    untrack(() => controller.setLoading(Boolean(next)))
  })

  onCleanup(() => {
    unsub()
    controller.dispose()
  })

  return visible
}

// 623: Undo and redo
export interface UndoRedoHandle<T> {
  state: () => UndoRedoSnapshot<T>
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
): UndoRedoHandle<T> {
  const controller = untrack(() => new UndoRedoController<T>(initialValue, options))
  const [state, setState] = createSignal<UndoRedoSnapshot<T>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => setState(() => controller.getSnapshot()))
  onCleanup(() => {
    unsub()
    controller.dispose()
  })
  return {
    state,
    set: (next, setOpts) => controller.set(next, setOpts),
    undo: () => controller.undo(),
    redo: () => controller.redo(),
    commitGroup: () => controller.commitGroup(),
    reset: next => controller.reset(next),
    clearHistory: () => controller.clearHistory(),
  }
}

// 624: Table URL state
export interface TableUrlStateHandle {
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

export function useTableUrlState(options: TableUrlStateOptions = {}): TableUrlStateHandle {
  const { state, get } = useSolidController<TableUrlState, TableUrlStateController>(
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
export function useNetworkStatus(options: NetworkStatusOptions = {}): () => NetworkStatusSnapshot {
  return useSolidController<NetworkStatusSnapshot, NetworkStatusController>(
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
  target: () => Element | null | undefined,
  options: InViewportOptions = {},
): () => InViewportSnapshot {
  const fallback = Boolean(options.fallback)
  const [state, setState] = createSignal<InViewportSnapshot>({
    inView: fallback,
    intersectionRatio: fallback ? 1 : 0,
    supported: false,
  })
  const controller = new InViewportController(options)
  controller.subscribe(() => setState(() => controller.getSnapshot()))
  createEffect(target, element => {
    controller.observe(element)
    setState(() => controller.getSnapshot())
  })
  onCleanup(() => controller.dispose())
  return state
}

// 630: Scroll position and direction
export function useScrollPosition(
  target?: () => Window | Element | null | undefined,
  options: ScrollPositionOptions = {},
): () => ScrollPositionSnapshot {
  const [state, setState] = createSignal<ScrollPositionSnapshot>({
    x: 0,
    y: 0,
    directionX: 'none',
    directionY: 'none',
    atTop: true,
    atBottom: false,
  })
  createEffect(
    // Without a target follow the page; an element that is not mounted yet is not the page.
    () => (target ? target() ?? null : undefined),
    resolved => {
      const controller = new ScrollPositionController(options)
      const unsub = controller.subscribe(() => setState(() => controller.getSnapshot()))
      controller.observe(resolved)
      setState(() => controller.getSnapshot())
      return () => {
        unsub()
        controller.dispose()
      }
    },
  )
  return state
}

// 638: Fullscreen mode
export interface FullscreenHandle {
  state: () => FullscreenSnapshot
  enter: (target?: Element | null) => Promise<boolean>
  exit: () => Promise<boolean>
  toggle: (target?: Element | null) => Promise<boolean>
}

export function useFullscreen(
  target?: () => Element | null | undefined,
  options: Omit<FullscreenOptions, 'target'> = {},
): FullscreenHandle {
  const { state, get } = useSolidController<FullscreenSnapshot, FullscreenController>(
    { isFullscreen: false, supported: false, error: null },
    () => new FullscreenController({ ...options, target: target ? () => untrack(target) : undefined }),
  )
  return {
    state,
    enter: el => get()?.enter(el) ?? Promise.resolve(false),
    exit: () => get()?.exit() ?? Promise.resolve(false),
    toggle: el => get()?.toggle(el) ?? Promise.resolve(false),
  }
}

// 639: Page visibility
export function usePageVisibility(): () => PageVisibilitySnapshot {
  return useSolidController<PageVisibilitySnapshot, PageVisibilityController>(
    { visible: true, hidden: false, state: 'visible' },
    () => new PageVisibilityController(),
  ).state
}

// 640: Idle
export interface IdleHandle {
  state: () => IdleSnapshot
  reset: () => void
  pause: () => void
  resume: () => void
}

export function useIdle(options: IdleOptions = {}): IdleHandle {
  const { state, get } = useSolidController<IdleSnapshot, IdleController>(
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
export interface CountdownHandle {
  state: () => CountdownTimerSnapshot
  start: (durationMs?: number) => void
  startUntil: (targetTime: number) => void
  pause: () => void
  resume: () => void
  reset: (durationMs?: number) => void
  sync: () => void
}

export function useCountdown(options: CountdownTimerOptions = {}): CountdownHandle {
  const { state, get } = useSolidController<CountdownTimerSnapshot, CountdownTimerController>(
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
export interface CrossTabStateHandle<T> {
  state: () => CrossTabStateSnapshot<T>
  set: (next: T | ((previous: T) => T)) => void
  reset: () => void
}

export function useCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): CrossTabStateHandle<T> {
  const { state, get } = useSolidController<CrossTabStateSnapshot<T>, CrossTabStateController<T>>(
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
export interface ShareHandle {
  state: () => ShareSnapshot
  share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  reset: () => void
}

export function useShare(options: ShareOptions = {}): ShareHandle {
  const { state, get } = useSolidController<ShareSnapshot, ShareController>(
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
export interface PrintSectionHandle {
  state: () => PrintSectionSnapshot
  print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  cancel: () => void
}

export function usePrintSection(
  target?: () => Element | null | undefined,
  options: PrintSectionOptions = {},
): PrintSectionHandle {
  const { state, get } = useSolidController<PrintSectionSnapshot, PrintSectionController>(
    { printing: false, supported: false },
    () => new PrintSectionController({ ...options, target: target ? () => untrack(target) : undefined }),
  )
  return {
    state,
    print: (el, override) => get()?.print(el, override) ?? false,
    cancel: () => get()?.cancel(),
  }
}

// 645: Throttled callback
export interface ThrottledCallbackHandle<TArgs extends unknown[]> {
  call: (...args: TArgs) => void
  flush: () => void
  cancel: () => void
  pending: () => boolean
}

export function useThrottledCallback<TArgs extends unknown[] = []>(
  callback: (...args: TArgs) => void,
  options: ThrottleOptions = {},
): ThrottledCallbackHandle<TArgs> {
  const throttler = new Throttler<TArgs>(callback, options)
  onCleanup(() => throttler.cancel())
  return {
    call: (...args) => throttler.call(...args),
    flush: () => throttler.flush(),
    cancel: () => throttler.cancel(),
    pending: () => throttler.pending(),
  }
}

// 646: Object URL
export function useObjectUrl(source: () => ObjectUrlSource): () => string | null {
  const controller = untrack(() => new ObjectUrlController())
  const [url, setUrl] = createSignal<string | null>(null)
  createEffect(source, next => {
    setUrl(untrack(() => controller.setSource(next)))
  })
  onCleanup(() => controller.dispose())
  return url
}

// 647: Speech synthesis
export interface SpeechSynthesisHandle {
  state: () => SpeechSynthesisSnapshot
  speak: (text: string, options?: SpeechSpeakOptions) => boolean
  pause: () => void
  resume: () => void
  cancel: () => void
  setLang: (lang: string | undefined) => void
  setVoice: (voiceURI: string | undefined) => void
}

export function useSpeechSynthesis(options: SpeechSynthesisOptions = {}): SpeechSynthesisHandle {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = useSolidController<SpeechSynthesisSnapshot, SpeechSynthesisController>(
    { available: false, status: 'unavailable', voices: [], matchingVoices: [], selectedVoice: null, error: null },
    () => new SpeechSynthesisController({ ...options, i18n: language() }),
  )
  createEffect(language, next => { get()?.setI18n(next) })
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
export interface DictationHandle {
  state: () => DictationSnapshot
  start: (options?: DictationStartOptions) => boolean
  stop: () => void
  abort: () => void
  reset: () => void
  acknowledgeDisclosure: () => void
  revokeDisclosure: () => void
  setLang: (lang: string | undefined) => void
}

export function useDictation(options: DictationOptions = {}): DictationHandle {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = useSolidController<DictationSnapshot, DictationController>(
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
  createEffect(language, next => { get()?.setI18n(next) })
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
