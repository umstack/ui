import '@umstack/core/css/popover'
import '@umstack/core/css/button'
import type { PopoverPlacement } from '@umstack/core'
import { useId, type AriaAttributes, type ReactNode, type Ref } from 'react'
import { cls } from './cls.js'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import { useOverlay, useOverlayTrigger } from './overlay.js'

export type PopoverRole = 'dialog' | 'menu' | 'listbox' | 'tooltip' | 'alertdialog' | 'tree'

export interface PopoverProps {
  dir?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  id?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: PopoverPlacement
  showArrow?: boolean
  role?: PopoverRole
  disableAnimation?: boolean
  trigger?: ReactNode
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

function resolveAriaHasPopup(role: PopoverRole): AriaAttributes['aria-haspopup'] {
  if (role === 'tooltip') return undefined
  if (role === 'alertdialog') return 'dialog'
  return role
}

export function Popover({
  dir,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  id: propsId,
  open,
  defaultOpen,
  onOpenChange,
  placement = 'bottom',
  showArrow,
  role = 'dialog',
  disableAnimation,
  trigger,
  className,
  children,
  ref,
}: PopoverProps) {
  const i18n = useI18n()
  const autoId = useId()
  const resolvedId = propsId || `popover-${autoId}`

  const { controlled, isOpen, popupRef, triggerRef, requestToggle } = useOverlay({
    open,
    defaultOpen,
    onOpenChange,
  })

  const setRef = useMergedRef(popupRef, ref)

  const { element: triggerElement } = useOverlayTrigger({
    trigger,
    triggerClassName: 'popover-trigger',
    popupId: resolvedId,
    controlled,
    isOpen,
    hasPopup: resolveAriaHasPopup(role),
    triggerRef,
    onControlledClick: requestToggle,
  })

  return (
    <>
      {triggerElement}
      <div
        dir={dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        ref={setRef}
        id={resolvedId}
        className={cls('popover', className)}
        popover={controlled ? 'manual' : 'auto'}
        role={role}
        data-placement={placement}
        data-disable-animation={disableAnimation || undefined}
      >
        {showArrow && <span className="popover-arrow" aria-hidden="true" />}
        {children}
      </div>
    </>
  )
}
