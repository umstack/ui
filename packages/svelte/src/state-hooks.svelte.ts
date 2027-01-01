import { onMount, untrack } from 'svelte'
import type { Attachment } from 'svelte/attachments'
import { readonly, writable } from 'svelte/store'
import type { Readable } from 'svelte/store'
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
import { useI18n } from './i18n.svelte.js'

function useClientStore<
  TSnapshot,
  TController extends {
    getSnapshot(): TSnapshot
    subscribe(listener: () => void): () => void
    dispose(): void
  },
>(initial: TSnapshot, factory: () => TController) {
  const store = writable<TSnapshot>(initial)
  const state = readonly(store)
  let controller: TController | undefined

  onMount(() => {
    controller = factory()
    store.set(controller.getSnapshot())
    const unsub = controller.subscribe(() => {
      if (controller) store.set(controller.getSnapshot())
    })
    return () => {
      unsub()
      controller?.dispose()
      controller = undefined
    }
  })

  return { state, get: () => controller }
}

// 619: Unsaved changes
export interface UnsavedChangesStore extends Readable<UnsavedChangesSnapshot> {
  readonly state: Readable<UnsavedChangesSnapshot>
  setDirty: (dirty: boolean) => void
  markDirty: () => void
  markClean: () => void
  confirmLeave: (customMessage?: string) => Promise<boolean>
  guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function useUnsavedChanges(options: UnsavedChangesOptions = {}): UnsavedChangesStore {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.current
  const { state, get } = useClientStore<UnsavedChangesSnapshot, UnsavedChangesController>(
    { dirty: Boolean(options.dirty), promptActive: false },
    () => new UnsavedChangesController({ ...options, i18n: language() }),
  )
  $effect(() => {
    const next = language()
    untrack(() => get()?.setI18n(next))
  })
  return {
    subscribe: state.subscribe,
    state,
    setDirty: dirty => get()?.setDirty(dirty),
    markDirty: () => get()?.markDirty(),
    markClean: () => get()?.markClean(),
    confirmLeave: msg => get()?.confirmLeave(msg) ?? Promise.resolve(true),
    guardNavigation: (nav, msg) => get()?.guardNavigation(nav, msg) ?? Promise.resolve(true),
  }
}

// 620: Form draft
export interface FormDraftStore<T extends Record<string, unknown>> extends Readable<FormDraftSnapshot<T>> {
  readonly state: Readable<FormDraftSnapshot<T>>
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
): FormDraftStore<T> {
  const initial: FormDraftSnapshot<T> = {
    status: 'empty',
    hasDraft: false,
    draft: null,
    savedAt: null,
    storageStatus: 'unavailable',
    error: null,
  }
  const { state, get } = useClientStore<FormDraftSnapshot<T>, FormDraftController<T>>(
    initial,
    () => new FormDraftController<T>(options),
  )
  return {
    subscribe: state.subscribe,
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
export interface AsyncActionStore<TArgs extends unknown[], TResult> extends Readable<AsyncActionSnapshot<TResult>> {
  readonly state: Readable<AsyncActionSnapshot<TResult>>
  run: (...args: TArgs) => Promise<TResult | undefined>
  cancel: () => void
  reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  signal: () => AbortSignal | undefined
}

export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): AsyncActionStore<TArgs, TResult> {
  const controller = new AsyncActionController<TArgs, TResult>(action, options)
  const store = writable<AsyncActionSnapshot<TResult>>(controller.getSnapshot())
  const state = readonly(store)
  onMount(() => {
    const unsub = controller.subscribe(() => store.set(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
    }
  })
  return {
    subscribe: state.subscribe,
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
): Readable<boolean> {
  const delayMs = options.delayMs ?? 200
  const store = writable<boolean>(Boolean(untrack(loading)) && delayMs === 0)
  let controller: DelayedLoadingController | undefined

  onMount(() => {
    controller = new DelayedLoadingController({ ...options, loading: Boolean(untrack(loading)) })
    store.set(controller.getSnapshot().visible)
    const unsub = controller.subscribe(() => {
      if (controller) store.set(controller.getSnapshot().visible)
    })
    return () => {
      unsub()
      controller?.dispose()
      controller = undefined
    }
  })

  $effect(() => {
    const next = Boolean(loading())
    controller?.setLoading(next)
  })

  return readonly(store)
}

// 623: Undo and redo
export interface UndoRedoStore<T> extends Readable<UndoRedoSnapshot<T>> {
  readonly state: Readable<UndoRedoSnapshot<T>>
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
): UndoRedoStore<T> {
  const controller = new UndoRedoController<T>(initialValue, options)
  const store = writable<UndoRedoSnapshot<T>>(controller.getSnapshot())
  const state = readonly(store)
  onMount(() => {
    const unsub = controller.subscribe(() => store.set(controller.getSnapshot()))
    return () => {
      unsub()
      controller.dispose()
    }
  })
  return {
    subscribe: state.subscribe,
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
export interface TableUrlStateStore extends Readable<TableUrlState> {
  readonly state: Readable<TableUrlState>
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

export function useTableUrlState(options: TableUrlStateOptions = {}): TableUrlStateStore {
  const { state, get } = useClientStore<TableUrlState, TableUrlStateController>(
    parseTableUrlState(options.initialSearch ?? '', options),
    () => new TableUrlStateController(options),
  )
  return {
    subscribe: state.subscribe,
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
export function useNetworkStatus(options: NetworkStatusOptions = {}): Readable<NetworkStatusSnapshot> {
  return useClientStore<NetworkStatusSnapshot, NetworkStatusController>(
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
export interface InViewportStore extends Readable<InViewportSnapshot> {
  attach: Attachment<Element>
}

export function useInViewport(
  target?: () => Element | null | undefined,
  options: InViewportOptions = {},
): InViewportStore {
  const fallback = Boolean(options.fallback)
  const store = writable<InViewportSnapshot>({
    inView: fallback,
    intersectionRatio: fallback ? 1 : 0,
    supported: false,
  })
  const state = readonly(store)
  const controller = new InViewportController(options)
  controller.subscribe(() => store.set(controller.getSnapshot()))
  const observe = (element: Element | null | undefined) => {
    controller.observe(element)
    store.set(controller.getSnapshot())
  }

  if (target) $effect(() => observe(target()))
  onMount(() => () => controller.dispose())

  const attach: Attachment<Element> = (element) => {
    observe(element)
    return () => controller.observe(null)
  }

  return { subscribe: state.subscribe, attach }
}

// 630: Scroll position and direction
export interface ScrollPositionStore extends Readable<ScrollPositionSnapshot> {
  attach: Attachment<Element>
}

export function useScrollPosition(
  target?: () => Window | Element | null | undefined,
  options: ScrollPositionOptions = {},
): ScrollPositionStore {
  const store = writable<ScrollPositionSnapshot>({
    x: 0,
    y: 0,
    directionX: 'none',
    directionY: 'none',
    atTop: true,
    atBottom: false,
  })
  const state = readonly(store)

  const observe = (next: Window | Element | null | undefined) => {
    const controller = new ScrollPositionController(options)
    controller.observe(next)
    store.set(controller.getSnapshot())
    controller.subscribe(() => store.set(controller.getSnapshot()))
    return () => controller.dispose()
  }

  let attached = false
  if (target) {
    // An element that is not mounted yet is not the page.
    $effect(() => observe(target() ?? null))
  } else {
    // Attachments run before `onMount`, so an unattached hook follows the page.
    onMount(() => (attached ? undefined : observe(undefined)))
  }

  const attach: Attachment<Element> = (element) => {
    attached = true
    return observe(element)
  }

  return { subscribe: state.subscribe, attach }
}

// 638: Fullscreen mode
export interface FullscreenStore extends Readable<FullscreenSnapshot> {
  readonly state: Readable<FullscreenSnapshot>
  attach: Attachment<Element>
  enter: (target?: Element | null) => Promise<boolean>
  exit: () => Promise<boolean>
  toggle: (target?: Element | null) => Promise<boolean>
}

export function useFullscreen(
  target?: () => Element | null | undefined,
  options: Omit<FullscreenOptions, 'target'> = {},
): FullscreenStore {
  let attachedEl: Element | null = null
  const { state, get } = useClientStore<FullscreenSnapshot, FullscreenController>(
    { isFullscreen: false, supported: false, error: null },
    () => new FullscreenController({ ...options, target: () => target?.() ?? attachedEl }),
  )
  const attach: Attachment<Element> = (element) => {
    attachedEl = element
    return () => {
      if (attachedEl === element) attachedEl = null
    }
  }
  return {
    subscribe: state.subscribe,
    state,
    attach,
    enter: el => get()?.enter(el) ?? Promise.resolve(false),
    exit: () => get()?.exit() ?? Promise.resolve(false),
    toggle: el => get()?.toggle(el) ?? Promise.resolve(false),
  }
}

// 639: Page visibility
export function usePageVisibility(): Readable<PageVisibilitySnapshot> {
  return useClientStore<PageVisibilitySnapshot, PageVisibilityController>(
    { visible: true, hidden: false, state: 'visible' },
    () => new PageVisibilityController(),
  ).state
}

// 640: Idle
export interface IdleStore extends Readable<IdleSnapshot> {
  readonly state: Readable<IdleSnapshot>
  reset: () => void
  pause: () => void
  resume: () => void
}

export function useIdle(options: IdleOptions = {}): IdleStore {
  const { state, get } = useClientStore<IdleSnapshot, IdleController>(
    { idle: Boolean(options.initialIdle), lastActiveAt: 0 },
    () => new IdleController(options),
  )
  return {
    subscribe: state.subscribe,
    state,
    reset: () => get()?.reset(),
    pause: () => get()?.pause(),
    resume: () => get()?.resume(),
  }
}

// 641: Countdown
export interface CountdownStore extends Readable<CountdownTimerSnapshot> {
  readonly state: Readable<CountdownTimerSnapshot>
  start: (durationMs?: number) => void
  startUntil: (targetTime: number) => void
  pause: () => void
  resume: () => void
  reset: (durationMs?: number) => void
  sync: () => void
}

export function useCountdown(options: CountdownTimerOptions = {}): CountdownStore {
  const { state, get } = useClientStore<CountdownTimerSnapshot, CountdownTimerController>(
    {
      remainingMs: options.durationMs ?? 0,
      running: false,
      completed: false,
      targetTime: options.targetTime ?? null,
    },
    () => new CountdownTimerController(options),
  )
  return {
    subscribe: state.subscribe,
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
export interface CrossTabStateStore<T> extends Readable<CrossTabStateSnapshot<T>> {
  readonly state: Readable<CrossTabStateSnapshot<T>>
  set: (next: T | ((previous: T) => T)) => void
  reset: () => void
}

export function useCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): CrossTabStateStore<T> {
  const { state, get } = useClientStore<CrossTabStateSnapshot<T>, CrossTabStateController<T>>(
    { value: options.defaultValue, transport: 'memory' },
    () => new CrossTabStateController<T>(key, options),
  )
  return {
    subscribe: state.subscribe,
    state,
    set: next => get()?.set(next),
    reset: () => get()?.reset(),
  }
}

// 643: Share
export interface ShareStore extends Readable<ShareSnapshot> {
  readonly state: Readable<ShareSnapshot>
  share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  reset: () => void
}

export function useShare(options: ShareOptions = {}): ShareStore {
  const { state, get } = useClientStore<ShareSnapshot, ShareController>(
    { status: 'idle', nativeSupported: false, canCopyFallback: false, error: null },
    () => new ShareController(options),
  )
  return {
    subscribe: state.subscribe,
    state,
    share: payload => get()?.share(payload) ?? Promise.resolve('error' as const),
    reset: () => get()?.reset(),
  }
}

// 644: Print section
export interface PrintSectionStore extends Readable<PrintSectionSnapshot> {
  readonly state: Readable<PrintSectionSnapshot>
  attach: Attachment<Element>
  print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  cancel: () => void
}

export function usePrintSection(
  target?: () => Element | null | undefined,
  options: PrintSectionOptions = {},
): PrintSectionStore {
  let attachedEl: Element | null = null
  const { state, get } = useClientStore<PrintSectionSnapshot, PrintSectionController>(
    { printing: false, supported: false },
    () => new PrintSectionController({ ...options, target: () => target?.() ?? attachedEl }),
  )
  const attach: Attachment<Element> = (element) => {
    attachedEl = element
    return () => {
      if (attachedEl === element) attachedEl = null
    }
  }
  return {
    subscribe: state.subscribe,
    state,
    attach,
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
  onMount(() => () => throttler.cancel())
  return {
    call: (...args) => throttler.call(...args),
    flush: () => throttler.flush(),
    cancel: () => throttler.cancel(),
    pending: () => throttler.pending(),
  }
}

// 646: Object URL
export function useObjectUrl(source: () => ObjectUrlSource): Readable<string | null> {
  const store = writable<string | null>(null)
  let controller: ObjectUrlController | undefined

  onMount(() => {
    controller = new ObjectUrlController()
    store.set(controller.setSource(untrack(source)))
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })

  $effect(() => {
    const next = source()
    if (controller) store.set(controller.setSource(next))
  })

  return readonly(store)
}

// 647: Speech synthesis
export interface SpeechSynthesisStore extends Readable<SpeechSynthesisSnapshot> {
  readonly state: Readable<SpeechSynthesisSnapshot>
  speak: (text: string, options?: SpeechSpeakOptions) => boolean
  pause: () => void
  resume: () => void
  cancel: () => void
  setLang: (lang: string | undefined) => void
  setVoice: (voiceURI: string | undefined) => void
}

export function useSpeechSynthesis(options: SpeechSynthesisOptions = {}): SpeechSynthesisStore {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.current
  const { state, get } = useClientStore<SpeechSynthesisSnapshot, SpeechSynthesisController>(
    { available: false, status: 'unavailable', voices: [], matchingVoices: [], selectedVoice: null, error: null },
    () => new SpeechSynthesisController({ ...options, i18n: language() }),
  )
  $effect(() => {
    const next = language()
    untrack(() => get()?.setI18n(next))
  })
  return {
    subscribe: state.subscribe,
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
export interface DictationStore extends Readable<DictationSnapshot> {
  readonly state: Readable<DictationSnapshot>
  start: (options?: DictationStartOptions) => boolean
  stop: () => void
  abort: () => void
  reset: () => void
  acknowledgeDisclosure: () => void
  revokeDisclosure: () => void
  setLang: (lang: string | undefined) => void
}

export function useDictation(options: DictationOptions = {}): DictationStore {
  const i18n = useI18n()
  const language = () => options.i18n ?? i18n.current
  const { state, get } = useClientStore<DictationSnapshot, DictationController>(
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
  $effect(() => {
    const next = language()
    untrack(() => get()?.setI18n(next))
  })
  return {
    subscribe: state.subscribe,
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
