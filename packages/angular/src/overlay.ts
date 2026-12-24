import {
  afterRenderEffect,
  computed,
  DestroyRef,
  inject,
  signal,
  untracked,
  type ElementRef,
  type Signal,
} from '@angular/core'
import { controlledDismiss } from '@umstack/core'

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

export interface BindOverlayOptions {
  open: Signal<boolean | undefined>
  defaultOpen: Signal<boolean>
  popupEl: Signal<ElementRef<HTMLElement> | undefined>
  triggerSlotEl: Signal<ElementRef<HTMLElement> | undefined>
  fallbackTriggerEl: Signal<ElementRef<HTMLButtonElement> | undefined>
  triggerClassName: string
  popupId: Signal<string>
  fallbackTriggerId?: string
  hasPopup: () => string | undefined
  onOpenChange: (open: boolean) => void
  onOpen?: () => void
  onTriggerKeyDown?: (event: KeyboardEvent) => void
  labelPopupFromTrigger?: boolean
}

export interface OverlayBinding {
  readonly controlled: Signal<boolean>
  readonly isOpen: Signal<boolean>
  readonly hasTrigger: Signal<boolean>
  readonly triggerId: Signal<string | undefined>
  getPopup: () => HTMLElement | null
  getTrigger: () => HTMLElement | null
  requestOpen: () => void
  requestClose: () => void
  requestToggle: () => void
}

function hasProjectedContent(slot: HTMLElement): boolean {
  for (const node of Array.from(slot.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) return true
    if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim().length > 0) return true
  }
  return false
}

export function bindOverlay(options: BindOverlayOptions): OverlayBinding {
  const destroyRef = inject(DestroyRef)
  const controlled = computed(() => options.open() !== undefined)
  const internalOpen = signal(false)
  const isOpen = computed(() => (controlled() ? Boolean(options.open()) : internalOpen()))
  const hasTrigger = signal(false)
  const triggerId = signal<string | undefined>(undefined)

  let activeTrigger: HTMLElement | null = null
  let triggerManagedByTemplate = false
  let triggerWrapper: HTMLButtonElement | null = null
  let unbindTrigger: (() => void) | null = null
  let dismiss: ((active: boolean) => void) | null = null
  let lastReportedOpen = false
  let ready = false

  const getPopup = () => options.popupEl()?.nativeElement ?? null
  const getTrigger = () => activeTrigger

  const requestOpen = () => {
    if (untracked(controlled)) {
      if (!untracked(options.open)) options.onOpenChange(true)
      return
    }
    const el = getPopup()
    if (el) showPopup(el, activeTrigger)
  }

  const requestClose = () => {
    if (untracked(controlled)) {
      if (untracked(options.open)) options.onOpenChange(false)
      return
    }
    const el = getPopup()
    if (el) hidePopup(el)
  }

  const requestToggle = () => {
    if (untracked(controlled)) {
      options.onOpenChange(!untracked(options.open))
      return
    }
    const el = getPopup()
    if (!el) return
    if (el.matches(':popover-open')) hidePopup(el)
    else showPopup(el, activeTrigger)
  }

  const syncTriggerAttributes = (
    btn: HTMLElement,
    popupId: string,
    isCtrl: boolean,
    openNow: boolean,
    hasPopup: string | undefined,
  ) => {
    if (!isCtrl) btn.setAttribute('popovertarget', popupId)
    else btn.removeAttribute('popovertarget')
    btn.setAttribute('aria-controls', popupId)
    if (hasPopup) btn.setAttribute('aria-haspopup', hasPopup)
    else btn.removeAttribute('aria-haspopup')
    btn.setAttribute('aria-expanded', openNow ? 'true' : 'false')
    if (openNow) btn.setAttribute('data-open', 'true')
    else btn.removeAttribute('data-open')
  }

  const syncPopupLabel = (popup: HTMLElement | null, id: string | undefined) => {
    if (!options.labelPopupFromTrigger || !popup) return
    if (id) popup.setAttribute('aria-labelledby', id)
    else popup.removeAttribute('aria-labelledby')
  }

  const ensureDismiss = () => {
    if (!dismiss) {
      dismiss = controlledDismiss(
        () => [getPopup(), activeTrigger],
        () => {
          if (untracked(controlled) && untracked(options.open)) {
            options.onOpenChange(false)
          }
        },
      )
    }
    return dismiss
  }

  /** Text triggers get a wrapping button; it goes away when the content does or becomes a button. */
  const resolveSlotTrigger = (slot: HTMLElement): HTMLElement | null => {
    if (triggerWrapper && (triggerWrapper.querySelector('button') || !hasProjectedContent(triggerWrapper))) {
      triggerWrapper.replaceWith(...Array.from(triggerWrapper.childNodes))
      triggerWrapper = null
    }
    const existingButton = slot.querySelector<HTMLButtonElement>('button')
    if (existingButton) return existingButton
    if (!hasProjectedContent(slot)) return null
    const wrapper = slot.ownerDocument.createElement('button')
    wrapper.type = 'button'
    wrapper.className = `${options.triggerClassName} btn`
    wrapper.dataset.variant = 'flat'
    wrapper.dataset.color = 'default'
    wrapper.append(...Array.from(slot.childNodes))
    slot.append(wrapper)
    triggerWrapper = wrapper
    return wrapper
  }

  const bindTrigger = (btn: HTMLElement | null, managedByTemplate: boolean) => {
    if (btn === activeTrigger) return
    unbindTrigger?.()
    unbindTrigger = null
    activeTrigger = btn
    triggerManagedByTemplate = managedByTemplate
    hasTrigger.set(btn !== null)
    if (!btn) {
      triggerId.set(undefined)
      return
    }

    const hadClass = managedByTemplate || btn.classList.contains(options.triggerClassName)
    if (!hadClass) btn.classList.add(options.triggerClassName)
    const hadType = managedByTemplate || btn.hasAttribute('type')
    if (!hadType) btn.setAttribute('type', 'button')
    const assignedId = !btn.id && options.fallbackTriggerId !== undefined
    if (assignedId) btn.id = options.fallbackTriggerId!
    triggerId.set(btn.id || undefined)

    const events = new AbortController()
    btn.addEventListener('click', (event) => {
      if (event.defaultPrevented || !untracked(controlled)) return
      event.preventDefault()
      requestToggle()
    }, { signal: events.signal })
    if (options.onTriggerKeyDown) {
      const onKeyDown = options.onTriggerKeyDown
      btn.addEventListener('keydown', (event) => {
        if (!event.defaultPrevented) onKeyDown(event)
      }, { signal: events.signal })
    }

    unbindTrigger = () => {
      events.abort()
      if (!hadClass) btn.classList.remove(options.triggerClassName)
      if (!hadType) btn.removeAttribute('type')
      if (assignedId) btn.removeAttribute('id')
    }
  }

  // Projected content can change without any input of this component changing.
  const slotRevision = signal(0)
  let slotObserver: MutationObserver | null = null

  let initialized = false

  afterRenderEffect(() => {
    const openNow = isOpen()
    const isCtrl = controlled()
    const popupId = options.popupId()
    const hasPopup = options.hasPopup()
    const popup = getPopup()
    if (!popup) return

    slotRevision()
    const fallbackBtn = options.fallbackTriggerEl()?.nativeElement ?? null
    const slot = options.triggerSlotEl()?.nativeElement ?? null
    bindTrigger(fallbackBtn ?? (slot && resolveSlotTrigger(slot)), fallbackBtn !== null)

    if (!initialized) {
      initialized = true
      if (slot) {
        slotObserver = new MutationObserver(() => {
          // Ignore changes inside the current trigger, such as ripples and spinners.
          const current = slot.querySelector('button')
          const stale = triggerWrapper
            ? triggerWrapper.querySelector('button') !== null || !hasProjectedContent(triggerWrapper)
            : current !== (triggerManagedByTemplate ? null : activeTrigger) || (!current && hasProjectedContent(slot))
          if (stale) slotRevision.update((revision) => revision + 1)
        })
        slotObserver.observe(slot, { childList: true, subtree: true })
      }

      const handleToggle = (event: Event) => {
        const domOpen = popup.matches(':popover-open')
        const nextOpen = 'newState' in event
          ? (event as Event & { newState?: string }).newState === 'open'
          : domOpen
        if (nextOpen !== domOpen) return

        if (nextOpen) options.onOpen?.()

        if (untracked(controlled)) {
          if (nextOpen !== Boolean(untracked(options.open))) {
            options.onOpenChange(nextOpen)
          }
          return
        }

        internalOpen.set(nextOpen)
        if (activeTrigger && !triggerManagedByTemplate) {
          syncTriggerAttributes(
            activeTrigger,
            untracked(options.popupId),
            false,
            nextOpen,
            options.hasPopup(),
          )
        }
        if (nextOpen !== lastReportedOpen) {
          lastReportedOpen = nextOpen
          options.onOpenChange(nextOpen)
        }
      }

      popup.addEventListener('toggle', handleToggle)
      ready = true

      destroyRef.onDestroy(() => {
        ready = false
        dismiss?.(false)
        dismiss = null
        popup.removeEventListener('toggle', handleToggle)
        hidePopup(popup)
        slotObserver?.disconnect()
        unbindTrigger?.()
        unbindTrigger = null
        activeTrigger = null
        triggerManagedByTemplate = false
      })

      if (!isCtrl && untracked(options.defaultOpen)) {
        internalOpen.set(true)
        lastReportedOpen = true
        syncPopupLabel(popup, untracked(triggerId))
        if (activeTrigger && !triggerManagedByTemplate) {
          syncTriggerAttributes(activeTrigger, popupId, false, true, hasPopup)
        }
        showPopup(popup, activeTrigger)
        return
      }
      lastReportedOpen = openNow
      syncPopupLabel(popup, untracked(triggerId))
      if (activeTrigger && !triggerManagedByTemplate) {
        syncTriggerAttributes(activeTrigger, popupId, isCtrl, openNow, hasPopup)
      }
      if (openNow) {
        showPopup(popup, activeTrigger)
        if (isCtrl) ensureDismiss()(true)
      }
      return
    }

    if (!ready) return
    if (isCtrl) lastReportedOpen = openNow
    syncPopupLabel(popup, untracked(triggerId))
    if (activeTrigger && !triggerManagedByTemplate) {
      syncTriggerAttributes(activeTrigger, popupId, isCtrl, openNow, hasPopup)
    }
    if (openNow) showPopup(popup, activeTrigger)
    else hidePopup(popup)
    if (isCtrl && openNow) ensureDismiss()(true)
    else dismiss?.(false)
  })

  return {
    controlled,
    isOpen,
    hasTrigger: hasTrigger.asReadonly(),
    triggerId: triggerId.asReadonly(),
    getPopup,
    getTrigger,
    requestOpen,
    requestClose,
    requestToggle,
  }
}
