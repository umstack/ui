import { cls, controlledDismiss } from '@umstack/core'
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  Show,
  untrack,
  type Accessor,
} from 'solid-js'
import type { JSX } from '@solidjs/web'

interface ShowPopoverOptions {
  source?: HTMLElement
}

type PopoverElement = HTMLElement & {
  showPopover: (options?: ShowPopoverOptions) => void
  hidePopover: () => void
}

export function showPopup(el: HTMLElement, source: HTMLElement | null): void {
  if (el.matches(':popover-open')) return
  const popup = el as PopoverElement
  try {
    if (source) popup.showPopover({ source })
    else popup.showPopover()
  } catch {
    try { popup.showPopover() } catch {}
  }
}

export function hidePopup(el: HTMLElement): void {
  if (!el.matches(':popover-open')) return
  try { (el as PopoverElement).hidePopover() } catch {}
}

export interface UseOverlayOptions {
  open: () => boolean | undefined
  defaultOpen: () => boolean | undefined
  onOpenChange: () => ((open: boolean) => void) | undefined
  onOpen?: () => void
}

export interface OverlayState {
  controlled: () => boolean
  isOpen: () => boolean
  getPopup: () => HTMLDivElement | null
  setPopup: (el: HTMLDivElement | null) => void
  getTrigger: () => HTMLElement | null
  setTrigger: (el: HTMLElement | null) => void
  requestOpen: () => void
  requestClose: () => void
  requestToggle: () => void
}

/**
 * Shared overlay lifecycle for Solid Dropdown and Popover:
 * controlled/uncontrolled state, one-time defaultOpen, controlledDismiss
 * for popover="manual", latest callbacks without resubscribing, no redundant
 * onOpenChange calls matching the current controlled value, and clean unmount.
 */
export function useOverlay(options: UseOverlayOptions): OverlayState {
  const controlled = () => options.open() !== undefined
  const [internalOpen, setInternalOpen] = createSignal(Boolean(untrack(options.defaultOpen)))
  const isOpen = () => (controlled() ? Boolean(options.open()) : internalOpen())

  let popupEl: HTMLDivElement | null = null
  let triggerEl: HTMLElement | null = null
  let dismiss: ((active: boolean) => void) | null = null
  let lastReportedOpen = untrack(isOpen)

  createEffect(
    () => (controlled() ? Boolean(options.open()) : null),
    (controlledOpen) => {
      if (controlledOpen !== null) lastReportedOpen = controlledOpen
    },
  )

  const ensureDismiss = () => {
    if (!dismiss) {
      dismiss = controlledDismiss(
        () => [popupEl, triggerEl],
        () => {
          if (untrack(controlled) && untrack(options.open)) {
            untrack(options.onOpenChange)?.(false)
          }
        },
      )
    }
    return dismiss
  }

  onSettled(() => {
    const el = popupEl
    if (!el) return

    const handleToggle = (event: Event) => {
      const domOpen = el.matches(':popover-open')
      const nextOpen = 'newState' in event
        ? (event as Event & { newState?: string }).newState === 'open'
        : domOpen
      if (nextOpen !== domOpen) return

      if (nextOpen) options.onOpen?.()

      const isCtrl = untrack(controlled)
      const onChange = untrack(options.onOpenChange)
      if (isCtrl) {
        if (nextOpen !== Boolean(untrack(options.open))) {
          onChange?.(nextOpen)
        }
        return
      }

      setInternalOpen(nextOpen)
      if (nextOpen !== lastReportedOpen) {
        lastReportedOpen = nextOpen
        onChange?.(nextOpen)
      }
    }

    el.addEventListener('toggle', handleToggle)

    const initialOpen = untrack(isOpen)
    const isCtrl = untrack(controlled)
    if (initialOpen) showPopup(el, triggerEl)
    else hidePopup(el)
    if (isCtrl && initialOpen) ensureDismiss()(true)

    return () => {
      dismiss?.(false)
      dismiss = null
      el.removeEventListener('toggle', handleToggle)
      hidePopup(el)
    }
  })

  createEffect(
    () => (controlled() ? 2 : 0) | (isOpen() ? 1 : 0),
    (bits) => {
      const el = popupEl
      if (!el) return
      const open = (bits & 1) !== 0
      const isCtrl = (bits & 2) !== 0
      if (open) showPopup(el, triggerEl)
      else hidePopup(el)
      if (isCtrl && open) ensureDismiss()(true)
      else dismiss?.(false)
    },
  )

  const requestOpen = () => {
    if (untrack(controlled)) {
      if (!untrack(options.open)) untrack(options.onOpenChange)?.(true)
      return
    }
    if (popupEl) showPopup(popupEl, triggerEl)
  }

  const requestClose = () => {
    if (untrack(controlled)) {
      if (untrack(options.open)) untrack(options.onOpenChange)?.(false)
      return
    }
    if (popupEl) hidePopup(popupEl)
  }

  const requestToggle = () => {
    if (untrack(controlled)) {
      untrack(options.onOpenChange)?.(!untrack(options.open))
      return
    }
    if (!popupEl) return
    if (popupEl.matches(':popover-open')) hidePopup(popupEl)
    else showPopup(popupEl, triggerEl)
  }

  return {
    controlled,
    isOpen,
    getPopup: () => popupEl,
    setPopup: (el) => { popupEl = el },
    getTrigger: () => triggerEl,
    setTrigger: (el) => { triggerEl = el },
    requestOpen,
    requestClose,
    requestToggle,
  }
}

export type AriaHasPopup = 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | 'true' | 'false' | undefined

export interface UseOverlayTriggerOptions {
  trigger: () => JSX.Element
  /** True only when the trigger prop can never change, so reading it once is safe. */
  staticTrigger: boolean
  triggerClassName: string
  popupId: () => string
  fallbackTriggerId?: string
  controlled: () => boolean
  isOpen: () => boolean
  hasPopup?: () => AriaHasPopup
  getTrigger: () => HTMLElement | null
  setTrigger: (el: HTMLElement | null) => void
  onControlledClick: () => void
  onKeyDown?: (event: KeyboardEvent) => void
}

export interface OverlayTriggerResult {
  hasTrigger: Accessor<boolean>
  triggerId: Accessor<string | undefined>
  element: JSX.Element
}

function findSingleButton(value: unknown): HTMLButtonElement | null {
  if (typeof HTMLButtonElement === 'undefined') return null
  if (value instanceof HTMLButtonElement) return value
  if (Array.isArray(value)) {
    let found: HTMLButtonElement | null = null
    for (const item of value) {
      if (item == null || typeof item === 'boolean' || item === '') continue
      if (typeof Comment !== 'undefined' && item instanceof Comment) continue
      if (item instanceof HTMLButtonElement && !found) {
        found = item
        continue
      }
      return null
    }
    return found
  }
  return null
}

function hasRenderableTrigger(value: unknown): boolean {
  if (value === undefined || value === null || value === false || value === true || value === '') return false
  if (Array.isArray(value)) return value.some(hasRenderableTrigger)
  return true
}

export function useOverlayTrigger(options: UseOverlayTriggerOptions): OverlayTriggerResult {
  const renderFallbackButton = (content: () => JSX.Element) => (
    <button
      ref={(el: HTMLButtonElement) => options.setTrigger(el)}
      id={options.fallbackTriggerId}
      type="button"
      class={cls(options.triggerClassName, 'btn')}
      data-variant="flat"
      data-color="default"
      popovertarget={!options.controlled() ? options.popupId() : undefined}
      aria-controls={options.popupId()}
      aria-haspopup={options.hasPopup?.()}
      aria-expanded={options.isOpen() ? 'true' : 'false'}
      data-open={options.isOpen() ? 'true' : undefined}
      onClick={(event) => {
        if (event.defaultPrevented || !options.controlled()) return
        event.preventDefault()
        options.onControlledClick()
      }}
      onKeyDown={(event) => {
        if (!event.defaultPrevented) options.onKeyDown?.(event)
      }}
    >
      {content()}
    </button>
  )

  // Fast path: a fixed text trigger avoids children() and authored-button effects. Reading a
  // non-static trigger here would create its element twice and miss later changes.
  const fixedText = options.staticTrigger ? untrack(options.trigger) : undefined
  if (typeof fixedText === 'string' && fixedText.length > 0) {
    return {
      hasTrigger: () => true,
      triggerId: () => options.fallbackTriggerId,
      element: renderFallbackButton(options.trigger),
    }
  }

  const resolved = children(() => options.trigger())
  const hasTrigger = createMemo(() => hasRenderableTrigger(resolved()))
  const authoredButton = createMemo(() => findSingleButton(resolved()))
  const [resolvedId, setResolvedId] = createSignal<string | undefined>(undefined)

  createEffect(authoredButton, (btn) => {
    if (!btn) {
      setResolvedId(options.fallbackTriggerId)
      return
    }
    options.setTrigger(btn)
    const hadClass = btn.classList.contains(options.triggerClassName)
    if (!hadClass) btn.classList.add(options.triggerClassName)

    const hadType = btn.hasAttribute('type')
    if (!hadType) btn.setAttribute('type', 'button')

    const existingId = btn.id
    let assignedId = false
    if (existingId) {
      setResolvedId(existingId)
    } else if (options.fallbackTriggerId) {
      btn.id = options.fallbackTriggerId
      assignedId = true
      setResolvedId(options.fallbackTriggerId)
    } else {
      setResolvedId(undefined)
    }

    const abort = new AbortController()
    btn.addEventListener('click', (event) => {
      if (event.defaultPrevented || !untrack(options.controlled)) return
      event.preventDefault()
      options.onControlledClick()
    }, { signal: abort.signal })

    if (options.onKeyDown) {
      const onKeyDown = options.onKeyDown
      btn.addEventListener('keydown', (event) => {
        if (!event.defaultPrevented) onKeyDown(event)
      }, { signal: abort.signal })
    }

    return () => {
      abort.abort()
      if (!hadClass) btn.classList.remove(options.triggerClassName)
      if (!hadType) btn.removeAttribute('type')
      if (assignedId) btn.removeAttribute('id')
      // The replacement button may have registered itself already.
      if (options.getTrigger() === btn) options.setTrigger(null)
    }
  })

  createEffect(
    () => {
      const btn = authoredButton()
      if (!btn) return null
      return {
        btn,
        popupId: options.popupId(),
        controlled: options.controlled(),
        isOpen: options.isOpen(),
        hasPopup: options.hasPopup?.(),
      }
    },
    (state) => {
      if (!state) return
      const { btn, popupId, controlled, isOpen, hasPopup } = state
      if (!controlled) btn.setAttribute('popovertarget', popupId)
      else btn.removeAttribute('popovertarget')
      btn.setAttribute('aria-controls', popupId)
      if (hasPopup) btn.setAttribute('aria-haspopup', hasPopup)
      else btn.removeAttribute('aria-haspopup')
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false')
      if (isOpen) btn.setAttribute('data-open', 'true')
      else btn.removeAttribute('data-open')
    },
  )

  const triggerId = () => (hasTrigger() ? resolvedId() : undefined)

  const element = (
    <Show when={hasTrigger()}>
      <Show
        when={authoredButton()}
        keyed
        fallback={renderFallbackButton(resolved)}
      >
        {(btn) => btn}
      </Show>
    </Show>
  )

  return { hasTrigger, triggerId, element }
}
