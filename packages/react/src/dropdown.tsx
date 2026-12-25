import '@umstack/core/css/dropdown'
import '@umstack/core/css/button'
import {
  useCallback,
  useId,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
  type Ref,
} from 'react'
import { cls } from './cls.js'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import { useOverlay, useOverlayTrigger } from './overlay.js'

export interface DropdownProps {
  trigger?: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  closeOnSelect?: boolean
  disableAnimation?: boolean
  dir?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Dropdown({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  closeOnSelect = true,
  disableAnimation,
  dir,
  className,
  children,
  ref,
}: DropdownProps) {
  const i18n = useI18n()
  const autoId = useId()
  const id = `dropdown-${autoId}`
  const fallbackTriggerId = `dropdown-trigger-${autoId}`
  const pendingFocusIndexRef = useRef(0)

  const getItems = useCallback((menuEl: HTMLElement | null): HTMLElement[] => {
    if (!menuEl) return []
    return Array.from(menuEl.querySelectorAll<HTMLElement>('.dropdown-item:not([data-disabled]):not(:disabled)'))
  }, [])

  const focusItem = useCallback((menuEl: HTMLElement | null, index: number) => {
    const list = getItems(menuEl)
    if (list.length === 0) return
    list[(index + list.length) % list.length]!.focus()
  }, [getItems])

  const {
    controlled,
    isOpen,
    popupRef,
    triggerRef,
    requestOpen,
    requestClose,
    requestToggle,
  } = useOverlay({
    open,
    defaultOpen,
    onOpenChange,
    onOpen: () => {
      const index = pendingFocusIndexRef.current
      pendingFocusIndexRef.current = 0
      focusItem(popupRef.current, index)
    },
  })

  const closeMenu = useCallback((restoreFocus: boolean) => {
    requestClose()
    if (restoreFocus) triggerRef.current?.focus()
  }, [requestClose, triggerRef])

  const handleTriggerKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const targetIndex = event.key === 'ArrowDown' ? 0 : -1
    if (popupRef.current?.matches(':popover-open')) {
      focusItem(popupRef.current, targetIndex)
    } else {
      pendingFocusIndexRef.current = targetIndex
      requestOpen()
    }
  }, [focusItem, popupRef, requestOpen])

  const handleMenuClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (!closeOnSelect) return
    const item = (event.target as Element | null)?.closest?.('.dropdown-item')
    if (!item || item.hasAttribute('data-disabled') || (item as HTMLButtonElement).disabled) return
    closeMenu(true)
  }, [closeOnSelect, closeMenu])

  const handleMenuKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    const list = getItems(popupRef.current)
    const index = list.indexOf(document.activeElement as HTMLElement)
    switch (event.key) {
      case 'ArrowDown':
        focusItem(popupRef.current, index + 1)
        break
      case 'ArrowUp':
        focusItem(popupRef.current, index < 0 ? -1 : index - 1)
        break
      case 'Home':
        focusItem(popupRef.current, 0)
        break
      case 'End':
        focusItem(popupRef.current, -1)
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
  }, [closeMenu, focusItem, getItems, popupRef])

  const setRef = useMergedRef(popupRef, ref)

  const { hasTrigger, triggerId, element: triggerElement } = useOverlayTrigger({
    trigger,
    triggerClassName: 'dropdown-trigger',
    popupId: id,
    fallbackTriggerId,
    controlled,
    isOpen,
    hasPopup: 'menu',
    triggerRef,
    onControlledClick: requestToggle,
    onKeyDown: handleTriggerKeyDown,
  })

  return (
    <>
      {triggerElement}
      <div
        ref={setRef}
        id={id}
        dir={dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
        className={cls('dropdown', className)}
        popover={controlled ? 'manual' : 'auto'}
        role="menu"
        aria-labelledby={hasTrigger ? triggerId : undefined}
        data-disable-animation={disableAnimation || undefined}
        onClick={handleMenuClick}
        onKeyDown={handleMenuKeyDown}
      >
        {children}
      </div>
    </>
  )
}

export interface DropdownItemProps {
  active?: boolean
  disabled?: boolean
  danger?: boolean
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLButtonElement>
  onClick?: MouseEventHandler<HTMLButtonElement>
}

export function DropdownItem({
  active,
  disabled,
  danger,
  className,
  children,
  ref,
  onClick,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      ref={ref}
      className={cls('dropdown-item', className)}
      role="menuitem"
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      data-active={active ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-danger={danger ? 'true' : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
