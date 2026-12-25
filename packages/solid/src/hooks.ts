import { createEffect, createMemo, createSignal, onCleanup, untrack } from 'solid-js'
import {
  Announcer,
  bindHotkey,
  CopyController,
  createStoredPreference,
  Debouncer,
  initialDragState,
  observeDrag,
  observeElementSize,
  observeInteractOutside,
  observeRovingFocus,
  parseStoredPreference,
  PresenceController,
  serializeStoredPreference,
  trapFocus,
} from '@umstack/core'
import type {
  AnnouncementPoliteness,
  CopyState,
  DragOptions,
  DragState,
  ElementSize,
  FocusTrapOptions,
  PresenceSnapshot,
  PresenceState,
  RovingFocusOptions,
  StoredPreferenceOptions,
} from '@umstack/core'

export { useMediaQuery, useReducedMotion } from './media-query.js'
export type {
  AnnouncementPoliteness,
  CopyState,
  DragOptions,
  DragState,
  ElementSize,
  FocusTrapOptions,
  PresenceSnapshot,
  PresenceState,
  RovingFocusOptions,
  StoredPreferenceOptions,
} from '@umstack/core'

export type MaybeAccessor<T> = T | (() => T)

function read<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

export interface UseDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface DisclosureState {
  isOpen: () => boolean
  open: () => void
  close: () => void
  toggle: () => void
  setOpen: (next: boolean) => void
}

export function useDisclosure(options: UseDisclosureOptions = {}): DisclosureState {
  const [isOpen, setIsOpen] = createSignal(Boolean(untrack(() => options.defaultOpen)))
  const setOpen = (next: boolean) => {
    const value = Boolean(next)
    if (untrack(isOpen) === value) return
    setIsOpen(value)
    options.onOpenChange?.(value)
  }
  return {
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!untrack(isOpen)),
    setOpen,
  }
}

export interface UseCopyOptions {
  resetDelay?: MaybeAccessor<number>
  disabled?: MaybeAccessor<boolean>
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}

export interface CopyHandle {
  state: () => CopyState
  copy: () => void
}

export function useCopy(text: MaybeAccessor<string>, options: UseCopyOptions = {}): CopyHandle {
  const [state, setState] = createSignal<CopyState>('idle')
  const controller = untrack(() => new CopyController({
    text: () => read(text),
    disabled: () => Boolean(read(options.disabled)),
    resetDelay: () => read(options.resetDelay) ?? 2000,
    onStateChange: setState,
    onCopy: value => options.onCopy?.(value),
    onCopyError: (error, value) => options.onCopyError?.(error, value),
  }))
  createEffect(() => [read(text), Boolean(read(options.disabled))], () => untrack(() => { controller.sync() }))
  onCleanup(() => controller.dispose())
  return {
    state,
    copy: () => controller.copy(),
  }
}

export function useDebouncedValue<T>(value: () => T, delay: MaybeAccessor<number> = 300): () => T {
  const initial = untrack(value)
  const [debounced, setDebounced] = createSignal({ value: initial })
  const debouncer = new Debouncer<T>(() => read(delay), next => setDebounced({ value: next }))
  let initialized = false
  createEffect(value, current => {
    if (!initialized) {
      initialized = true
      if (Object.is(current, initial)) return
    }
    debouncer.push(current)
  })
  onCleanup(() => debouncer.cancel())
  return () => debounced().value
}

export interface UseHotkeyOptions {
  target?: MaybeAccessor<EventTarget | null | undefined>
  disabled?: MaybeAccessor<boolean>
  preventDefault?: MaybeAccessor<boolean>
  allowInInput?: MaybeAccessor<boolean>
}

export function useHotkey(
  hotkey: MaybeAccessor<string>,
  listener: (event: KeyboardEvent) => void,
  options: UseHotkeyOptions = {},
): void {
  createEffect(
    () => ({
      hotkey: read(hotkey),
      hasTarget: options.target !== undefined,
      target: read(options.target) ?? undefined,
      preventDefault: read(options.preventDefault),
      allowInInput: read(options.allowInInput),
    }),
    config => {
      const target = config.target ?? (config.hasTarget ? untrack(() => read(options.target) ?? undefined) : undefined)
      if (config.hasTarget && !target) return
      return bindHotkey(config.hotkey, event => listener(event), {
        target,
        disabled: () => Boolean(read(options.disabled)),
        preventDefault: config.preventDefault,
        allowInInput: config.allowInInput,
      })
    },
  )
}

export type OutsideTarget = Element | null | undefined
export type OutsideTargets =
  | (() => OutsideTarget | Iterable<OutsideTarget>)
  | readonly (() => OutsideTarget)[]

export interface UseInteractOutsideOptions {
  disabled?: MaybeAccessor<boolean>
}

function resolveTargets(targets: OutsideTargets): Iterable<OutsideTarget> {
  if (typeof targets === 'function') {
    const value = targets()
    if (value == null) return []
    return typeof value === 'object' && Symbol.iterator in value
      ? value as Iterable<OutsideTarget>
      : [value as Element]
  }
  return targets.map(target => target())
}

export function useInteractOutside(
  targets: OutsideTargets,
  listener: (event: PointerEvent) => void,
  options: UseInteractOutsideOptions = {},
): void {
  createEffect(
    () => Boolean(read(options.disabled)),
    disabled => {
      if (disabled) return
      return observeInteractOutside(() => untrack(() => resolveTargets(targets)), event => listener(event))
    },
  )
}

export function useElementSize(target: () => Element | null | undefined): () => ElementSize {
  const [size, setSize] = createSignal<ElementSize>({ width: 0, height: 0 })
  createEffect(target, computed => {
    const element = computed ?? untrack(target)
    if (!element) {
      setSize(prev => prev.width === 0 && prev.height === 0 ? prev : { width: 0, height: 0 })
      return
    }
    return observeElementSize(element, setSize)
  })
  return size
}

export interface AnnouncerHandle {
  announce: (message: string, politeness?: AnnouncementPoliteness) => void
}

export function useAnnouncer(): AnnouncerHandle {
  const announcer = new Announcer()
  onCleanup(() => announcer.dispose())
  return {
    announce: (message, politeness) => announcer.announce(message, politeness),
  }
}

const UNSET = Symbol('unset')

/**
 * Hydration-stable preference synced across components and browser tabs,
 * tolerating blocked storage and damaged values. The parsed value keeps its
 * identity until the stored text changes.
 */
export function useStoredPreference<T>(
  key: MaybeAccessor<string>,
  options: StoredPreferenceOptions<T>,
): readonly [() => T, (next: T | ((previous: T) => T)) => void] {
  const store = createMemo(() => createStoredPreference(read(key)))
  const [raw, setRaw] = createSignal<string | null>(null)

  createEffect(store, (currentStore) => {
    setRaw(currentStore.getSnapshot())
    return currentStore.subscribe(() => {
      setRaw(currentStore.getSnapshot())
    })
  })

  const parsed = createMemo(() => {
    store()
    const text = raw()
    return untrack(() => parseStoredPreference<T | typeof UNSET>(text, UNSET, options.parse))
  })

  const value = (): T => {
    const current = parsed()
    return current === UNSET ? options.defaultValue : current as T
  }

  const setValue = (next: T | ((previous: T) => T)) => {
    const currentStore = untrack(store)
    const resolved = typeof next === 'function'
      ? (next as (previous: T) => T)(parseStoredPreference(currentStore.getSnapshot(), options.defaultValue, options.parse))
      : next
    currentStore.set(serializeStoredPreference(resolved, options.serialize))
  }

  return [value, setValue] as const
}

/** Roving tabindex inside a container (one Tab stop, arrow keys, RTL, disabled items). */
export function useRovingFocus(
  target: MaybeAccessor<HTMLElement | null | undefined>,
  options?: MaybeAccessor<RovingFocusOptions | undefined>,
): void {
  createEffect(
    () => read(target),
    computedTarget => {
      const element = computedTarget ?? untrack(() => read(target))
      if (!element) return
      return observeRovingFocus(element, () => untrack(() => read(options)) ?? {})
    },
  )
}

export interface UseFocusTrapOptions extends FocusTrapOptions {
  /** Whether the trap is currently active. Defaults to `true`. */
  active?: MaybeAccessor<boolean | undefined>
}

/** Trap Tab focus inside a non-modal container and restore focus when deactivated. */
export function useFocusTrap(
  target: MaybeAccessor<HTMLElement | null | undefined>,
  options?: MaybeAccessor<UseFocusTrapOptions | undefined>,
): void {
  createEffect(
    () => {
      const opts = read(options)
      const active = opts?.active === undefined ? true : Boolean(read(opts.active))
      return { element: read(target), active }
    },
    ({ element, active }) => {
      const node = element ?? untrack(() => read(target))
      if (!active || !node) return
      return trapFocus(node, () => untrack(() => read(options)) ?? {})
    },
  )
}

/** Mouse, touch, and keyboard dragging with live-region announcements. */
export function useDrag(
  target: MaybeAccessor<HTMLElement | null | undefined>,
  options?: MaybeAccessor<DragOptions | undefined>,
): () => DragState {
  const [state, setState] = createSignal<DragState>(initialDragState())
  createEffect(
    () => read(target),
    computedTarget => {
      const element = computedTarget ?? untrack(() => read(target))
      if (!element) return
      return observeDrag(element, () => {
        const opts = untrack(() => read(options)) ?? {}
        return {
          ...opts,
          onStateChange: next => {
            setState(next)
            opts.onStateChange?.(next)
          },
        }
      })
    },
  )
  return state
}

export interface UsePresenceOptions {
  onExitComplete?: () => void
}

export interface PresenceHandle {
  present: () => boolean
  state: () => PresenceState
}

/** Keep an element mounted until its closing CSS animation or transition ends. */
export function usePresence(
  open: () => boolean,
  target: () => Element | null | undefined,
  options?: UsePresenceOptions,
): PresenceHandle {
  const initialOpen = Boolean(untrack(open))
  const [snapshot, setSnapshot] = createSignal<PresenceSnapshot>({
    present: initialOpen,
    state: initialOpen ? 'open' : 'closed',
  })
  const controller = new PresenceController({
    open: initialOpen,
    onChange: setSnapshot,
    onExitComplete: () => options?.onExitComplete?.(),
  })
  onCleanup(() => controller.dispose())

  createEffect(target, element => {
    controller.setElement(element ?? untrack(target) ?? null)
  })

  createEffect(open, nextOpen => {
    controller.setElement(untrack(target) ?? null)
    controller.setOpen(Boolean(nextOpen))
  })

  return {
    present: () => open() || snapshot().present,
    state: () => (open() ? 'open' : snapshot().state),
  }
}
