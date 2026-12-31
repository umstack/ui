import { afterRenderEffect, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core'
import type { ElementRef, Signal } from '@angular/core'
import {
  Announcer,
  bindHotkey,
  CopyController,
  createStoredPreference,
  Debouncer,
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
  PresenceController,
  RowSelection,
  serializeStoredPreference,
  SERVER_VISUAL_VIEWPORT,
  trapFocus,
} from '@umstack/core'
import { injectI18n } from './i18n.js'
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

export { injectMediaQuery, injectReducedMotion } from './media-query.js'
export * from './state-hooks.js'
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

export type ReactiveInput<T> = T | (() => T)
export type ElementTarget = ElementRef<Element> | Element | null | undefined
export type InteractOutsideTarget = ReactiveInput<ElementTarget>
export type InteractOutsideTargets =
  | InteractOutsideTarget
  | readonly InteractOutsideTarget[]
  | (() => Iterable<ElementTarget>)

export interface InjectDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface DisclosureState {
  readonly isOpen: Signal<boolean>
  readonly open: () => void
  readonly close: () => void
  readonly toggle: () => void
  readonly setOpen: (open: boolean) => void
}

export interface InjectCopyOptions {
  resetDelay?: ReactiveInput<number>
  disabled?: ReactiveInput<boolean>
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface CopyHookState {
  readonly state: Signal<CopyState>
  readonly copy: () => void
}

export interface InjectHotkeyOptions {
  target?: ReactiveInput<EventTarget | ElementRef<EventTarget> | null | undefined>
  disabled?: ReactiveInput<boolean>
  preventDefault?: boolean
  allowInInput?: boolean
}

export interface InjectInteractOutsideOptions {
  disabled?: ReactiveInput<boolean>
}

export interface AnnouncerHandle {
  /** Pass `{ immediate: true }` for a message that must not wait for the minimum interval. */
  readonly announce: (message: string, politeness?: AnnouncementPoliteness, options?: AnnounceOptions) => void
}

export interface StoredPreferenceState<T> {
  readonly value: Signal<T>
  readonly set: (next: T | ((previous: T) => T)) => void
}

function resolve<T>(value: ReactiveInput<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

function isElement(value: unknown): value is Element {
  return typeof Element !== 'undefined' && value instanceof Element
}

function unwrapElement(target: ElementTarget): Element | null {
  if (!target) return null
  if (typeof target === 'object' && 'nativeElement' in target) {
    const node = target.nativeElement
    return isElement(node) ? node : null
  }
  return isElement(target) ? target : null
}

function collectElements(targets: InteractOutsideTargets): Element[] {
  const result: Element[] = []
  const push = (target: ElementTarget) => {
    const element = unwrapElement(target)
    if (element) result.push(element)
  }
  if (Array.isArray(targets)) {
    for (const target of targets) push(resolve(target))
    return result
  }
  if (typeof targets === 'function') {
    const resolved = (targets as () => ElementTarget | Iterable<ElementTarget>)()
    if (!resolved) return result
    if (typeof resolved === 'object' && Symbol.iterator in resolved) {
      for (const item of resolved) push(item)
      return result
    }
    push(resolved as ElementTarget)
    return result
  }
  push(targets as ElementTarget)
  return result
}

/** Disclosure open/close state with a readonly signal. */
export function injectDisclosure(options: InjectDisclosureOptions = {}): DisclosureState {
  const state = signal(Boolean(options.defaultOpen))
  const setOpen = (next: boolean) => {
    if (untracked(state) === next) return
    state.set(next)
    options.onOpenChange?.(next)
  }
  return {
    isOpen: state.asReadonly(),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!untracked(state)),
    setOpen,
  }
}

/** Call in an injection context. Copies text with automatic status reset and cleanup. */
export function injectCopy(text: ReactiveInput<string>, options: InjectCopyOptions = {}): CopyHookState {
  const destroyRef = inject(DestroyRef)
  const state = signal<CopyState>('idle')
  const controller = new CopyController({
    text: () => resolve(text),
    disabled: () => Boolean(resolve(options.disabled ?? false)),
    resetDelay: () => resolve(options.resetDelay ?? 2000),
    onStateChange: (next) => state.set(next),
    onCopy: (copied) => options.onCopy?.(copied),
    onCopyError: (error, attempted) => options.onCopyError?.(error, attempted),
  })
  effect(() => {
    resolve(text)
    resolve(options.disabled ?? false)
    untracked(() => controller.sync())
  })
  destroyRef.onDestroy(() => controller.dispose())
  return {
    state: state.asReadonly(),
    copy: () => controller.copy(),
  }
}

/** Call in an injection context. Emits the latest value after a pause of `delay` ms. */
export function injectDebouncedValue<T>(
  value: ReactiveInput<T>,
  delay: ReactiveInput<number> = 300,
): Signal<T> {
  const destroyRef = inject(DestroyRef)
  const debounced = signal<T>(resolve(value))
  let initialized = false
  const debouncer = new Debouncer<T>(() => resolve(delay), (next) => debounced.set(next))
  effect(() => {
    const next = resolve(value)
    resolve(delay)
    if (!initialized) {
      initialized = true
      if (!Object.is(next, untracked(debounced))) debounced.set(next)
      return
    }
    debouncer.push(next)
  })
  destroyRef.onDestroy(() => debouncer.cancel())
  return debounced.asReadonly()
}

/** Call in an injection context. Binds a keyboard shortcut after render and removes it on destroy. */
export function injectHotkey(
  hotkey: ReactiveInput<string>,
  listener: (event: KeyboardEvent) => void,
  options: InjectHotkeyOptions = {},
): void {
  afterRenderEffect((onCleanup) => {
    const currentHotkey = resolve(hotkey)
    const rawTarget = options.target !== undefined ? resolve(options.target) : undefined
    const target =
      rawTarget && typeof rawTarget === 'object' && 'nativeElement' in rawTarget
        ? rawTarget.nativeElement
        : rawTarget
    if (options.target !== undefined && !target) return
    const cleanup = bindHotkey(currentHotkey, listener, {
      target: target ?? undefined,
      disabled: () => Boolean(resolve(options.disabled ?? false)),
      preventDefault: options.preventDefault,
      allowInInput: options.allowInInput,
    })
    onCleanup(cleanup)
  })
}

/** Call in an injection context. Fires on a completed pointer press outside every given element. */
export function injectInteractOutside(
  targets: InteractOutsideTargets,
  listener: (event: PointerEvent) => void,
  options: InjectInteractOutsideOptions = {},
): void {
  afterRenderEffect((onCleanup) => {
    if (resolve(options.disabled ?? false)) return
    const cleanup = observeInteractOutside(() => collectElements(targets), listener)
    onCleanup(cleanup)
  })
}

/** Call in an injection context. Tracks an element's border-box size after render. */
export function injectElementSize(target: ReactiveInput<ElementTarget>): Signal<ElementSize> {
  const size = signal<ElementSize>({ width: 0, height: 0 })
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    if (!element) {
      const current = untracked(size)
      if (current.width !== 0 || current.height !== 0) size.set({ width: 0, height: 0 })
      return
    }
    const cleanup = observeElementSize(element, (next) => size.set(next))
    onCleanup(cleanup)
  })
  return size.asReadonly()
}

/**
 * Call in an injection context. Announces status updates to assistive technologies and cleans up on destroy.
 * `options` limits how often messages are spoken, for example `{ minInterval: 1000 }`. It is read once.
 */
export function injectAnnouncer(options?: AnnouncerOptions): AnnouncerHandle {
  const destroyRef = inject(DestroyRef)
  const announcer = new Announcer(options)
  destroyRef.onDestroy(() => announcer.dispose())
  return {
    announce: (message: string, politeness?: AnnouncementPoliteness, messageOptions?: AnnounceOptions) =>
      announcer.announce(message, politeness, messageOptions),
  }
}

const UNSET = Symbol('unset')

/**
 * Call in an injection context. Hydration-stable preference synced across components
 * and browser tabs, tolerating blocked storage and damaged values. The parsed value
 * keeps its identity until the stored text changes.
 */
export function injectStoredPreference<T>(
  key: ReactiveInput<string>,
  options: StoredPreferenceOptions<T>,
): StoredPreferenceState<T> {
  const store = computed(() => createStoredPreference(resolve(key)))
  const raw = signal<string | null>(null)
  const parse = options.parse

  afterRenderEffect((onCleanup) => {
    const currentStore = store()
    raw.set(currentStore.getSnapshot())
    const stop = currentStore.subscribe(() => {
      raw.set(currentStore.getSnapshot())
    })
    onCleanup(stop)
  })

  const parsed = computed(() => {
    store()
    const text = raw()
    return parseStoredPreference<T | typeof UNSET>(text, UNSET, parse)
  })

  const value = computed<T>(() => {
    const current = parsed()
    return current === UNSET ? options.defaultValue : current as T
  })

  const set = (next: T | ((previous: T) => T)) => {
    const currentStore = untracked(store)
    const resolved = typeof next === 'function'
      ? (next as (previous: T) => T)(parseStoredPreference(currentStore.getSnapshot(), options.defaultValue, options.parse))
      : next
    currentStore.set(serializeStoredPreference(resolved, options.serialize))
  }

  return { value, set }
}

/** Call in an injection context. Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function injectRovingFocus(
  target: ReactiveInput<ElementTarget>,
  options?: ReactiveInput<RovingFocusOptions | undefined>,
): void {
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    if (!(element instanceof HTMLElement)) return
    const stop = observeRovingFocus(element, () => untracked(() => resolve(options)) ?? {})
    onCleanup(stop)
  })
}

export interface InjectFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: ReactiveInput<boolean | undefined>
}

/** Call in an injection context. Traps Tab focus inside a non-modal container and restores focus when deactivated. */
export function injectFocusTrap(
  target: ReactiveInput<ElementTarget>,
  options?: ReactiveInput<InjectFocusTrapOptions | undefined>,
): void {
  // Computed, so another option that changes does not restart the trap and move focus.
  const active = computed(() => Boolean(resolve(resolve(options)?.active) ?? true))
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    if (!active() || !(element instanceof HTMLElement)) return
    const release = trapFocus(element, () => untracked(() => resolve(options)) ?? {})
    onCleanup(release)
  })
}

/** Call in an injection context. Mouse, touch, and keyboard dragging with live-region announcements. */
export function injectDrag(
  target: ReactiveInput<ElementTarget>,
  options?: ReactiveInput<DragOptions | undefined>,
): Signal<DragState> {
  const state = signal<DragState>(initialDragState())
  const contextI18n = injectI18n()
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    if (!(element instanceof HTMLElement)) return
    const stop = observeDrag(element, () => {
      const opts = untracked(() => resolve(options)) ?? {}
      return {
        ...opts,
        i18n: opts.i18n ?? untracked(contextI18n),
        onStateChange: (next) => {
          state.set(next)
          opts.onStateChange?.(next)
        },
      }
    })
    onCleanup(stop)
  })
  return state.asReadonly()
}

export interface InjectPresenceOptions {
  onExitComplete?: () => void
}

export interface PresenceHookState {
  readonly present: Signal<boolean>
  readonly state: Signal<PresenceState>
}

/** Call in an injection context. Keeps an element mounted until its closing CSS animation or transition ends. */
export function injectPresence(
  open: ReactiveInput<boolean>,
  target: ReactiveInput<ElementTarget>,
  options: InjectPresenceOptions = {},
): PresenceHookState {
  const destroyRef = inject(DestroyRef)
  const initialOpen = Boolean(resolve(open))
  const snapshot = signal<PresenceSnapshot>({
    present: initialOpen,
    state: initialOpen ? 'open' : 'closed',
  })
  const controller = new PresenceController({
    open: initialOpen,
    onChange: (next) => snapshot.set(next),
    onExitComplete: () => options.onExitComplete?.(),
  })
  destroyRef.onDestroy(() => controller.dispose())

  afterRenderEffect(() => {
    const element = unwrapElement(resolve(target))
    const nextOpen = Boolean(resolve(open))
    untracked(() => {
      controller.setElement(element)
      controller.setOpen(nextOpen)
    })
  })

  return {
    present: computed(() => Boolean(resolve(open)) || snapshot().present),
    state: computed<PresenceState>(() => (resolve(open) ? 'open' : snapshot().state)),
  }
}

export interface RowSelectionHookState<K extends string | number = string> {
  readonly snapshot: Signal<RowSelectionSnapshot<K>>
  readonly selectedKeys: Signal<readonly K[]>
  readonly selectedCount: Signal<number>
  readonly selectAllState: Signal<SelectAllState>
  readonly isAllSelected: Signal<boolean>
  readonly isIndeterminate: Signal<boolean>
  readonly isSelected: (key: K) => boolean
  readonly isDisabled: (key: K) => boolean
  readonly toggle: (key: K, options?: { shiftKey?: boolean }) => K[]
  readonly selectRange: (from: K, to: K) => K[]
  readonly toggleAll: () => K[]
  readonly selectAll: () => K[]
  readonly clear: () => K[]
  readonly setSelectedKeys: (keys: Iterable<K>) => K[]
}

/** Call in an injection context. Multi-row selection with Shift ranges, select-all, and changing data. */
export function injectRowSelection<K extends string | number = string>(
  options: ReactiveInput<RowSelectionOptions<K>>,
): RowSelectionHookState<K> {
  const destroyRef = inject(DestroyRef)
  const selection = new RowSelection(untracked(() => resolve(options)))
  const snap = signal<RowSelectionSnapshot<K>>(selection.snapshot)

  const stop = selection.subscribe((next) => snap.set(next))
  destroyRef.onDestroy(stop)

  effect(() => {
    const nextOpts = resolve(options)
    untracked(() => {
      selection.sync(nextOpts)
      snap.set(selection.snapshot)
    })
  })

  return {
    snapshot: snap.asReadonly(),
    selectedKeys: computed(() => snap().selectedKeys),
    selectedCount: computed(() => snap().selectedCount),
    selectAllState: computed(() => snap().selectAllState),
    isAllSelected: computed(() => snap().isAllSelected),
    isIndeterminate: computed(() => snap().isIndeterminate),
    isSelected: (key: K) => snap().selectedSet.has(key),
    isDisabled: (key: K) => {
      // The snapshot is replaced whenever the options change, which makes this read reactive.
      snap()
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

/** Call in an injection context. Locks page scroll without layout jump, reference-counted and safe on iOS Safari. */
export function injectScrollLock(
  locked: ReactiveInput<boolean>,
  options?: ReactiveInput<ScrollLockOptions | undefined>,
): void {
  afterRenderEffect((onCleanup) => {
    if (!resolve(locked)) return
    const release = lockScroll(resolve(options))
    onCleanup(release)
  })
}

/** Call in an injection context. Tracks `window.visualViewport` dimensions and on-screen keyboard inset. */
export function injectVisualViewport(
  options?: ReactiveInput<VisualViewportOptions | undefined>,
): Signal<VisualViewportState> {
  const state = signal<VisualViewportState>(SERVER_VISUAL_VIEWPORT)
  afterRenderEffect((onCleanup) => {
    resolve(options)?.keyboardThreshold
    const stop = observeVisualViewport(
      (next) => state.set(next),
      () => untracked(() => resolve(options)) ?? {},
    )
    onCleanup(stop)
  })
  return state.asReadonly()
}

export interface LongPressHookState {
  readonly pressing: Signal<boolean>
}

/** Call in an injection context. Detects sustained pointer or keyboard hold with move cancellation. */
export function injectLongPress(
  target: ReactiveInput<ElementTarget>,
  options?: ReactiveInput<LongPressOptions | undefined>,
): LongPressHookState {
  const pressing = signal(false)
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    pressing.set(false)
    if (!(element instanceof HTMLElement)) return
    const stop = observeLongPress(element, () => {
      const opts = untracked(() => resolve(options)) ?? {}
      return {
        ...opts,
        onPressingChange: (next) => {
          pressing.set(next)
          opts.onPressingChange?.(next)
        },
      }
    })
    onCleanup(stop)
  })
  return { pressing: pressing.asReadonly() }
}

export interface SwipeHookState {
  readonly swiping: Signal<boolean>
  readonly direction: Signal<SwipeDirection | null>
}

/** Call in an injection context. Detects swipe direction using passive listeners without breaking scroll. */
export function injectSwipe(
  target: ReactiveInput<ElementTarget>,
  options?: ReactiveInput<SwipeOptions | undefined>,
): SwipeHookState {
  const swiping = signal(false)
  const direction = signal<SwipeDirection | null>(null)
  afterRenderEffect((onCleanup) => {
    const element = unwrapElement(resolve(target))
    swiping.set(false)
    if (!(element instanceof HTMLElement)) return
    const stop = observeSwipe(element, () => {
      const opts = untracked(() => resolve(options)) ?? {}
      return {
        ...opts,
        onSwipeStart: (event) => {
          swiping.set(true)
          opts.onSwipeStart?.(event)
        },
        onSwipeMove: (detail) => {
          direction.set(detail.direction)
          opts.onSwipeMove?.(detail)
        },
        onSwipe: (detail) => {
          swiping.set(false)
          direction.set(detail.direction)
          opts.onSwipe?.(detail)
        },
        onSwipeCancel: () => {
          swiping.set(false)
          opts.onSwipeCancel?.()
        },
      }
    })
    onCleanup(stop)
  })
  return {
    swiping: swiping.asReadonly(),
    direction: direction.asReadonly(),
  }
}

export interface PageDropHookState {
  readonly dragging: Signal<boolean>
}

/** Call in an injection context. Listens for file drops anywhere on the page with file validation. */
export function injectPageDrop(
  options?: ReactiveInput<PageDropOptions | undefined>,
): PageDropHookState {
  const dragging = signal(false)
  const targetOption = computed(() => resolve(options)?.target)
  afterRenderEffect((onCleanup) => {
    const target = targetOption()
    const stop = observePageDrop(() => {
      const opts = untracked(() => resolve(options)) ?? {}
      return {
        ...opts,
        target,
        onDraggingChange: (next) => {
          dragging.set(next)
          opts.onDraggingChange?.(next)
        },
      }
    })
    onCleanup(stop)
  })
  return { dragging: dragging.asReadonly() }
}

/** Call in an injection context. Intercepts pasted clipboard images while leaving plain-text pastes untouched. */
export function injectPasteImage(
  options?: ReactiveInput<PasteImageOptions | undefined>,
): void {
  const targetOption = computed(() => resolve(options)?.target)
  afterRenderEffect((onCleanup) => {
    const target = targetOption()
    const stop = observePasteImage(() => ({ ...untracked(() => resolve(options)), target }))
    onCleanup(stop)
  })
}
