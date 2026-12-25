import '@umstack/core/css/dropdown'
import '@umstack/core/css/button'
import { cls } from '@umstack/core'
import { omit, createUniqueId, isStatic, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useOverlay, useOverlayTrigger } from './overlay.js'
import { useI18n } from './i18n.js'

export interface DropdownProps extends ParentProps {
  trigger?: JSX.Element
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  closeOnSelect?: boolean
  disableAnimation?: boolean
  class?: string
  ref?: (el: HTMLElement) => void
}

const DROPDOWN_LOCAL_KEYS = [
  'children', 'class', 'ref', 'trigger', 'open', 'defaultOpen',
  'onOpenChange', 'closeOnSelect', 'disableAnimation',
] as const

function getEnabledItems(menuEl: HTMLElement | null): HTMLElement[] {
  if (!menuEl) return []
  return Array.from(menuEl.querySelectorAll<HTMLElement>('.dropdown-item:not([data-disabled]):not(:disabled)'))
}

function focusItem(menuEl: HTMLElement | null, index: number): void {
  const list = getEnabledItems(menuEl)
  if (list.length === 0) return
  list[(index + list.length) % list.length]!.focus()
}

export function Dropdown(props: DropdownProps) {
  const i18n = useI18n()
  const rest = omit(props, ...DROPDOWN_LOCAL_KEYS)
  const autoId = createUniqueId()
  const id = `dropdown-${autoId}`
  const fallbackTriggerId = `dropdown-trigger-${autoId}`
  let pendingFocusIndex = 0

  const overlay = useOverlay({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: () => props.onOpenChange,
    onOpen: () => {
      const index = pendingFocusIndex
      pendingFocusIndex = 0
      focusItem(overlay.getPopup(), index)
    },
  })

  const closeMenu = (restoreFocus: boolean) => {
    overlay.requestClose()
    if (restoreFocus) overlay.getTrigger()?.focus()
  }

  const handleTriggerKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const targetIndex = event.key === 'ArrowDown' ? 0 : -1
    const menuEl = overlay.getPopup()
    if (menuEl?.matches(':popover-open')) {
      focusItem(menuEl, targetIndex)
    } else {
      pendingFocusIndex = targetIndex
      overlay.requestOpen()
    }
  }

  const handleMenuClick = (event: MouseEvent) => {
    if (props.closeOnSelect === false) return
    const item = (event.target as Element | null)?.closest?.('.dropdown-item')
    if (!item || item.hasAttribute('data-disabled') || (item as HTMLButtonElement).disabled) return
    closeMenu(true)
  }

  const handleMenuKeyDown = (event: KeyboardEvent) => {
    const menuEl = overlay.getPopup()
    const list = getEnabledItems(menuEl)
    const index = list.indexOf(document.activeElement as HTMLElement)
    switch (event.key) {
      case 'ArrowDown':
        focusItem(menuEl, index + 1)
        break
      case 'ArrowUp':
        focusItem(menuEl, index < 0 ? -1 : index - 1)
        break
      case 'Home':
        focusItem(menuEl, 0)
        break
      case 'End':
        focusItem(menuEl, -1)
        break
      case 'Escape':
        closeMenu(true)
        break
      case 'Enter':
      case ' ':
        if (index >= 0) list[index]!.click()
        break
      case 'Tab':
        closeMenu(false)
        return
      default:
        return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  const trigger = useOverlayTrigger({
    trigger: () => props.trigger,
    staticTrigger: untrack(() => isStatic(props, 'trigger')),
    triggerClassName: 'dropdown-trigger',
    popupId: () => id,
    fallbackTriggerId,
    controlled: overlay.controlled,
    isOpen: overlay.isOpen,
    hasPopup: () => 'menu',
    getTrigger: overlay.getTrigger,
    setTrigger: overlay.setTrigger,
    onControlledClick: overlay.requestToggle,
    onKeyDown: handleTriggerKeyDown,
  })

  return (
    <>
      {trigger.element}
      <div
        ref={(node: HTMLDivElement) => {
          overlay.setPopup(node)
          untrack(() => props.ref?.(node))
        }}
        id={id}
        class={cls('dropdown', props.class)}
        popover={overlay.controlled() ? 'manual' : 'auto'}
        role="menu"
        aria-labelledby={trigger.hasTrigger() ? trigger.triggerId() : undefined}
        data-disable-animation={props.disableAnimation || undefined}
        onClick={handleMenuClick}
        onKeyDown={handleMenuKeyDown}
        dir={i18n().hasProvider ? i18n().direction : undefined}
        {...rest}
      >
        {props.children}
      </div>
    </>
  )
}

export interface DropdownItemProps extends ParentProps {
  active?: boolean
  disabled?: boolean
  danger?: boolean
  class?: string
  ref?: (el: HTMLElement) => void
  onClick?: JSX.EventHandler<HTMLButtonElement, MouseEvent>
}

const DROPDOWN_ITEM_LOCAL_KEYS = [
  'children', 'class', 'ref', 'active', 'disabled', 'danger', 'onClick',
] as const

export function DropdownItem(props: DropdownItemProps) {
  const rest = omit(props, ...DROPDOWN_ITEM_LOCAL_KEYS)

  return (
    <button
      type="button"
      disabled={props.disabled}
      ref={props.ref}
      class={cls('dropdown-item', props.class)}
      role="menuitem"
      aria-disabled={props.disabled ? 'true' : undefined}
      tabindex={-1}
      data-active={props.active ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-danger={props.danger ? 'true' : undefined}
      onClick={props.onClick}
      {...rest}
    >
      {props.children}
    </button>
  )
}
