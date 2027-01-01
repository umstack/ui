import { afterNextRender, afterRenderEffect, DestroyRef, effect, inject, signal, untracked } from '@angular/core'
import type { ElementRef, Signal } from '@angular/core'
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
import { injectI18n } from './i18n.js'

type ReactiveVal<T> = T | (() => T)
type AngularElementTarget = ElementRef<Element> | Element | null | undefined

function readVal<T>(value: ReactiveVal<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

function unwrapAngularElement(target: AngularElementTarget): Element | null {
  if (!target) return null
  if (typeof target === 'object' && 'nativeElement' in target) {
    const node = target.nativeElement
    return typeof Element !== 'undefined' && node instanceof Element ? node : null
  }
  return typeof Element !== 'undefined' && target instanceof Element ? target : null
}

function injectClientController<
  TSnapshot,
  TController extends {
    getSnapshot(): TSnapshot
    subscribe(listener: () => void): () => void
    dispose(): void
  },
>(initial: TSnapshot, factory: () => TController) {
  const destroyRef = inject(DestroyRef)
  const state = signal<TSnapshot>(initial)
  let controller: TController | undefined

  // The first render must match the server, so browser state is read only after it.
  afterNextRender(() => {
    const active = factory()
    controller = active
    state.set(active.getSnapshot())
    active.subscribe(() => state.set(active.getSnapshot()))
    destroyRef.onDestroy(() => {
      active.dispose()
      controller = undefined
    })
  })

  return { state: state.asReadonly(), get: () => controller }
}

// 619: Unsaved changes
export interface UnsavedChangesState {
  readonly state: Signal<UnsavedChangesSnapshot>
  readonly setDirty: (dirty: boolean) => void
  readonly markDirty: () => void
  readonly markClean: () => void
  readonly confirmLeave: (customMessage?: string) => Promise<boolean>
  readonly guardNavigation: (navigate: () => void | Promise<void>, customMessage?: string) => Promise<boolean>
}

export function injectUnsavedChanges(options: UnsavedChangesOptions = {}): UnsavedChangesState {
  const i18n = injectI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = injectClientController<UnsavedChangesSnapshot, UnsavedChangesController>(
    { dirty: Boolean(options.dirty), promptActive: false },
    () => new UnsavedChangesController({ ...options, i18n: language() }),
  )
  effect(() => {
    const next = language()
    untracked(() => get()?.setI18n(next))
  })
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
export interface FormDraftState<T extends Record<string, unknown>> {
  readonly state: Signal<FormDraftSnapshot<T>>
  readonly save: (values: T) => boolean
  readonly saveNow: (values: T) => boolean
  readonly saveForm: (form: HTMLFormElement) => boolean
  readonly flush: () => boolean
  readonly restore: () => T | null
  readonly discard: () => void
  readonly clear: () => void
  readonly refresh: () => FormDraftSnapshot<T>
}

export function injectFormDraft<T extends Record<string, unknown> = Record<string, unknown>>(
  options: FormDraftOptions<T>,
): FormDraftState<T> {
  const initial: FormDraftSnapshot<T> = {
    status: 'empty',
    hasDraft: false,
    draft: null,
    savedAt: null,
    storageStatus: 'unavailable',
    error: null,
  }
  const { state, get } = injectClientController<FormDraftSnapshot<T>, FormDraftController<T>>(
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
export interface AsyncActionState<TArgs extends unknown[], TResult> {
  readonly state: Signal<AsyncActionSnapshot<TResult>>
  readonly run: (...args: TArgs) => Promise<TResult | undefined>
  readonly cancel: () => void
  readonly reset: () => void
  /** Signal of the current run: read it at the start of the action and pass it to `fetch`. */
  readonly signal: () => AbortSignal | undefined
}

export function injectAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options: AsyncActionOptions<TResult> = {},
): AsyncActionState<TArgs, TResult> {
  const destroyRef = inject(DestroyRef)
  const controller = new AsyncActionController<TArgs, TResult>(action, options)
  const state = signal<AsyncActionSnapshot<TResult>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => state.set(controller.getSnapshot()))
  destroyRef.onDestroy(() => {
    unsub()
    controller.dispose()
  })
  return {
    state: state.asReadonly(),
    run: (...args) => controller.run(...args),
    cancel: () => controller.cancel(),
    reset: () => controller.reset(),
    signal: () => controller.signal,
  }
}

// 622: Delayed loading
export function injectDelayedLoading(
  loading: ReactiveVal<boolean>,
  options: Omit<DelayedLoadingOptions, 'loading'> = {},
): Signal<boolean> {
  const destroyRef = inject(DestroyRef)
  const initial = Boolean(untracked(() => readVal(loading)))
  const controller = new DelayedLoadingController({ ...options, loading: initial })
  const visible = signal<boolean>(controller.getSnapshot().visible)
  const unsub = controller.subscribe(() => visible.set(controller.getSnapshot().visible))
  effect(() => {
    const next = Boolean(readVal(loading))
    untracked(() => controller.setLoading(next))
  })
  destroyRef.onDestroy(() => {
    unsub()
    controller.dispose()
  })
  return visible.asReadonly()
}

// 623: Undo and redo
export interface UndoRedoState<T> {
  readonly state: Signal<UndoRedoSnapshot<T>>
  readonly set: (next: T | ((previous: T) => T), options?: UndoRedoSetOptions) => void
  readonly undo: () => T
  readonly redo: () => T
  readonly commitGroup: () => void
  readonly reset: (nextValue: T) => void
  readonly clearHistory: () => void
}

export function injectUndoRedo<T>(
  initialValue: T,
  options: UndoRedoOptions<T> = {},
): UndoRedoState<T> {
  const destroyRef = inject(DestroyRef)
  const controller = new UndoRedoController<T>(initialValue, options)
  const state = signal<UndoRedoSnapshot<T>>(controller.getSnapshot())
  const unsub = controller.subscribe(() => state.set(controller.getSnapshot()))
  destroyRef.onDestroy(() => {
    unsub()
    controller.dispose()
  })
  return {
    state: state.asReadonly(),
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
  readonly state: Signal<TableUrlState>
  readonly setSort: (sort: TableSort | null) => void
  readonly toggleSort: (column: string) => void
  readonly setFilter: (key: string, value: string | null | undefined) => void
  readonly setFilters: (filters: Record<string, string | null | undefined>) => void
  readonly clearFilters: () => void
  readonly setPage: (page: number) => void
  readonly setPageSize: (pageSize: number) => void
  readonly reset: () => void
  /** Read the address again after a client-side router changed it without the back button. */
  readonly syncFromLocation: () => void
}

export function injectTableUrlState(options: TableUrlStateOptions = {}): TableUrlStateHandle {
  const { state, get } = injectClientController<TableUrlState, TableUrlStateController>(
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
export function injectNetworkStatus(options: NetworkStatusOptions = {}): Signal<NetworkStatusSnapshot> {
  return injectClientController<NetworkStatusSnapshot, NetworkStatusController>(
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
export function injectInViewport(
  target: ReactiveVal<AngularElementTarget>,
  options: InViewportOptions = {},
): Signal<InViewportSnapshot> {
  const fallback = Boolean(options.fallback)
  const state = signal<InViewportSnapshot>({
    inView: fallback,
    intersectionRatio: fallback ? 1 : 0,
    supported: false,
  })
  const controller = new InViewportController(options)
  controller.subscribe(() => state.set(controller.getSnapshot()))
  afterRenderEffect(() => {
    controller.observe(unwrapAngularElement(readVal(target)))
    state.set(controller.getSnapshot())
  })
  inject(DestroyRef).onDestroy(() => controller.dispose())
  return state.asReadonly()
}

// 630: Scroll position and direction
export function injectScrollPosition(
  target?: ReactiveVal<Window | AngularElementTarget>,
  options: ScrollPositionOptions = {},
): Signal<ScrollPositionSnapshot> {
  const state = signal<ScrollPositionSnapshot>({
    x: 0,
    y: 0,
    directionX: 'none',
    directionY: 'none',
    atTop: true,
    atBottom: false,
  })
  afterRenderEffect((onCleanup) => {
    // Without a target follow the page; an element that is not rendered yet is not the page.
    const raw = target !== undefined ? readVal(target) ?? null : undefined
    const resolved = !raw || 'window' in raw ? raw : unwrapAngularElement(raw)
    const controller = new ScrollPositionController(options)
    const unsub = controller.subscribe(() => state.set(controller.getSnapshot()))
    controller.observe(resolved)
    state.set(controller.getSnapshot())
    onCleanup(() => {
      unsub()
      controller.dispose()
    })
  })
  return state.asReadonly()
}

// 638: Fullscreen mode
export interface FullscreenState {
  readonly state: Signal<FullscreenSnapshot>
  readonly enter: (target?: Element | null) => Promise<boolean>
  readonly exit: () => Promise<boolean>
  readonly toggle: (target?: Element | null) => Promise<boolean>
}

export function injectFullscreen(
  target?: ReactiveVal<AngularElementTarget>,
  options: Omit<FullscreenOptions, 'target'> = {},
): FullscreenState {
  const { state, get } = injectClientController<FullscreenSnapshot, FullscreenController>(
    { isFullscreen: false, supported: false, error: null },
    () => new FullscreenController({
      ...options,
      target: target !== undefined ? () => unwrapAngularElement(untracked(() => readVal(target))) : undefined,
    }),
  )
  return {
    state,
    enter: el => get()?.enter(el) ?? Promise.resolve(false),
    exit: () => get()?.exit() ?? Promise.resolve(false),
    toggle: el => get()?.toggle(el) ?? Promise.resolve(false),
  }
}

// 639: Page visibility
export function injectPageVisibility(): Signal<PageVisibilitySnapshot> {
  return injectClientController<PageVisibilitySnapshot, PageVisibilityController>(
    { visible: true, hidden: false, state: 'visible' },
    () => new PageVisibilityController(),
  ).state
}

// 640: Idle
export interface IdleState {
  readonly state: Signal<IdleSnapshot>
  readonly reset: () => void
  readonly pause: () => void
  readonly resume: () => void
}

export function injectIdle(options: IdleOptions = {}): IdleState {
  const { state, get } = injectClientController<IdleSnapshot, IdleController>(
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
export interface CountdownState {
  readonly state: Signal<CountdownTimerSnapshot>
  readonly start: (durationMs?: number) => void
  readonly startUntil: (targetTime: number) => void
  readonly pause: () => void
  readonly resume: () => void
  readonly reset: (durationMs?: number) => void
  readonly sync: () => void
}

export function injectCountdown(options: CountdownTimerOptions = {}): CountdownState {
  const { state, get } = injectClientController<CountdownTimerSnapshot, CountdownTimerController>(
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
  readonly state: Signal<CrossTabStateSnapshot<T>>
  readonly set: (next: T | ((previous: T) => T)) => void
  readonly reset: () => void
}

export function injectCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): CrossTabStateHandle<T> {
  const { state, get } = injectClientController<CrossTabStateSnapshot<T>, CrossTabStateController<T>>(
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
export interface ShareState {
  readonly state: Signal<ShareSnapshot>
  readonly share: (payload: SharePayload) => Promise<'shared' | 'copied' | 'cancelled' | 'error'>
  readonly reset: () => void
}

export function injectShare(options: ShareOptions = {}): ShareState {
  const { state, get } = injectClientController<ShareSnapshot, ShareController>(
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
export interface PrintSectionState {
  readonly state: Signal<PrintSectionSnapshot>
  readonly print: (target?: Element | null, overrideOptions?: PrintSectionOptions) => boolean
  readonly cancel: () => void
}

export function injectPrintSection(
  target?: ReactiveVal<AngularElementTarget>,
  options: PrintSectionOptions = {},
): PrintSectionState {
  const { state, get } = injectClientController<PrintSectionSnapshot, PrintSectionController>(
    { printing: false, supported: false },
    () => new PrintSectionController({
      ...options,
      target: target !== undefined ? () => unwrapAngularElement(untracked(() => readVal(target))) : undefined,
    }),
  )
  return {
    state,
    print: (el, override) => get()?.print(el, override) ?? false,
    cancel: () => get()?.cancel(),
  }
}

// 645: Throttled callback
export interface ThrottledCallbackHandle<TArgs extends unknown[]> {
  readonly call: (...args: TArgs) => void
  readonly flush: () => void
  readonly cancel: () => void
  readonly pending: () => boolean
}

export function injectThrottledCallback<TArgs extends unknown[] = []>(
  callback: (...args: TArgs) => void,
  options: ThrottleOptions = {},
): ThrottledCallbackHandle<TArgs> {
  const destroyRef = inject(DestroyRef)
  const throttler = new Throttler<TArgs>(callback, options)
  destroyRef.onDestroy(() => throttler.cancel())
  return {
    call: (...args) => throttler.call(...args),
    flush: () => throttler.flush(),
    cancel: () => throttler.cancel(),
    pending: () => throttler.pending(),
  }
}

// 646: Object URL
export function injectObjectUrl(source: ReactiveVal<ObjectUrlSource>): Signal<string | null> {
  const destroyRef = inject(DestroyRef)
  const controller = new ObjectUrlController()
  const url = signal<string | null>(null)
  effect(() => {
    const next = readVal(source)
    untracked(() => {
      url.set(controller.setSource(next))
    })
  })
  destroyRef.onDestroy(() => controller.dispose())
  return url.asReadonly()
}

// 647: Speech synthesis
export interface SpeechSynthesisState {
  readonly state: Signal<SpeechSynthesisSnapshot>
  readonly speak: (text: string, options?: SpeechSpeakOptions) => boolean
  readonly pause: () => void
  readonly resume: () => void
  readonly cancel: () => void
  readonly setLang: (lang: string | undefined) => void
  readonly setVoice: (voiceURI: string | undefined) => void
}

export function injectSpeechSynthesis(options: SpeechSynthesisOptions = {}): SpeechSynthesisState {
  const i18n = injectI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = injectClientController<SpeechSynthesisSnapshot, SpeechSynthesisController>(
    { available: false, status: 'unavailable', voices: [], matchingVoices: [], selectedVoice: null, error: null },
    () => new SpeechSynthesisController({ ...options, i18n: language() }),
  )
  effect(() => {
    const next = language()
    untracked(() => get()?.setI18n(next))
  })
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
export interface DictationState {
  readonly state: Signal<DictationSnapshot>
  readonly start: (options?: DictationStartOptions) => boolean
  readonly stop: () => void
  readonly abort: () => void
  readonly reset: () => void
  readonly acknowledgeDisclosure: () => void
  readonly revokeDisclosure: () => void
  readonly setLang: (lang: string | undefined) => void
}

export function injectDictation(options: DictationOptions = {}): DictationState {
  const i18n = injectI18n()
  const language = () => options.i18n ?? i18n()
  const { state, get } = injectClientController<DictationSnapshot, DictationController>(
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
  effect(() => {
    const next = language()
    untracked(() => get()?.setI18n(next))
  })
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
