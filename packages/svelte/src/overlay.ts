import type { Attachment } from 'svelte/attachments'

interface ShowPopoverOptions {
  source?: HTMLElement
}

type PopoverElement = HTMLElement & {
  showPopover: (options?: ShowPopoverOptions) => void
  hidePopover: () => void
}

export type PopoverRole = 'dialog' | 'menu' | 'listbox' | 'tooltip' | 'alertdialog' | 'tree'
export type AriaHasPopup = 'dialog' | 'menu' | 'listbox' | 'tree' | undefined

export function resolveAriaHasPopup(role: PopoverRole): AriaHasPopup {
  if (role === 'tooltip') return undefined
  if (role === 'alertdialog') return 'dialog'
  return role
}

export function showPopup(el: HTMLElement, source: HTMLElement | undefined): void {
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

export interface OverlayTriggerProps {
  id?: string
  type: 'button'
  class: string
  popovertarget?: string
  'aria-controls': string
  'aria-haspopup'?: AriaHasPopup
  'aria-expanded': boolean
  'data-open'?: 'true'
  [key: symbol]: Attachment<HTMLElement>
}
