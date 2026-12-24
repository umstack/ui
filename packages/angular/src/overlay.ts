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
  triggerText: Signal<string | undefined>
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

  let initialized = false

  afterRenderEffect(() => {
    const openNow = isOpen()
    const isCtrl = controlled()
    const popupId = options.popupId()
    const hasPopup = options.hasPopup()
    const popup = getPopup()
    if (!popup) return

    if (!initialized) {
      initialized = true
      const triggerEvents = new AbortController()
      const cleanups: Array<() => void> = []

      const text = untracked(options.triggerText)
      const fallbackBtn = options.fallbackTriggerEl()?.nativeElement ?? null
      const slot = options.triggerSlotEl()?.nativeElement ?? null

      if (text && fallbackBtn) {
        activeTrigger = fallbackBtn
        triggerManagedByTemplate = true
      } else if (slot) {
        const existingButton = slot.querySelector<HTMLButtonElement>('button')
        if (existingButton) {
          activeTrigger = existingButton
        } else if (hasProjectedContent(slot)) {
          const wrapper = slot.ownerDocument.createElement('button')
          wrapper.type = 'button'
          wrapper.className = `${options.triggerClassName} btn`
          wrapper.dataset.variant = 'flat'
          wrapper.dataset.color = 'default'
          while (slot.firstChild) wrapper.appendChild(slot.firstChild)
          slot.appendChild(wrapper)
          activeTrigger = wrapper
        }
      }

      if (activeTrigger) {
        const btn = activeTrigger
        const hadClass = triggerManagedByTemplate || btn.classList.contains(options.triggerClassName)
        if (!hadClass) btn.classList.add(options.triggerClassName)
        const hadType = triggerManagedByTemplate || btn.hasAttribute('type')
        if (!hadType) btn.setAttribute('type', 'button')

        let resolvedId: string | undefined
        let assignedId = false
        if (btn.id) {
          resolvedId = btn.id
        } else if (options.fallbackTriggerId) {
          btn.id = options.fallbackTriggerId
          resolvedId = options.fallbackTriggerId
          assignedId = true
        }

        hasTrigger.set(true)
        triggerId.set(resolvedId)

        btn.addEventListener('click', (event) => {
          if (event.defaultPrevented || !untracked(controlled)) return
          event.preventDefault()
          requestToggle()
        }, { signal: triggerEvents.signal })

        if (options.onTriggerKeyDown) {
          const onKeyDown = options.onTriggerKeyDown
          btn.addEventListener('keydown', (event) => {
            if (!event.defaultPrevented) onKeyDown(event)
          }, { signal: triggerEvents.signal })
        }

        cleanups.push(() => {
          triggerEvents.abort()
          if (!hadClass) btn.classList.remove(options.triggerClassName)
          if (!hadType) btn.removeAttribute('type')
          if (assignedId) btn.removeAttribute('id')
        })
      } else {
        hasTrigger.set(false)
        triggerId.set(undefined)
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
        for (const stop of cleanups) stop()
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
