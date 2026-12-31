import '@umstack/core/css/popover'
import '@umstack/core/css/button'
import { cls } from '@umstack/core'
import { omit, createUniqueId, isStatic, Show, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'
import type { PopoverPlacement } from '@umstack/core'
import { useOverlay, useOverlayTrigger, type AriaHasPopup } from './overlay.js'
import { useI18n } from './i18n.js'

export type PopoverRole = 'dialog' | 'menu' | 'listbox' | 'tooltip' | 'alertdialog' | 'tree'

export interface PopoverProps extends ParentProps {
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
  trigger?: JSX.Element
  class?: string
  ref?: (el: HTMLElement) => void
}

const POPOVER_LOCAL_KEYS = [
  'children', 'class', 'ref', 'id', 'open', 'defaultOpen', 'onOpenChange',
  'placement', 'showArrow', 'role', 'disableAnimation', 'trigger',
] as const

function resolveAriaHasPopup(role: PopoverRole): AriaHasPopup {
  if (role === 'tooltip') return undefined
  if (role === 'alertdialog') return 'dialog'
  return role
}

export function Popover(props: PopoverProps) {
  const i18n = useI18n()
  const rest = omit(props, ...POPOVER_LOCAL_KEYS)
  const autoId = createUniqueId()
  const resolvedId = () => props.id || `popover-${autoId}`
  const resolvedRole = (): PopoverRole => props.role || 'dialog'

  const overlay = useOverlay({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: () => props.onOpenChange,
  })

  const trigger = useOverlayTrigger({
    trigger: () => props.trigger,
    staticTrigger: untrack(() => isStatic(props, 'trigger')),
    triggerClassName: 'popover-trigger',
    popupId: resolvedId,
    controlled: overlay.controlled,
    isOpen: overlay.isOpen,
    hasPopup: () => resolveAriaHasPopup(resolvedRole()),
    getTrigger: overlay.getTrigger,
    setTrigger: overlay.setTrigger,
    onControlledClick: overlay.requestToggle,
  })

  return (
    <>
      {trigger.element}
      <div
        ref={(node: HTMLDivElement) => {
          overlay.setPopup(node)
          untrack(() => props.ref?.(node))
        }}
        id={resolvedId()}
        class={cls('popover', props.class)}
        popover={overlay.controlled() ? 'manual' : 'auto'}
        role={resolvedRole()}
        data-placement={props.placement || 'bottom'}
        data-disable-animation={props.disableAnimation || undefined}
        dir={i18n().hasProvider ? i18n().direction : undefined}
        {...rest}
      >
        <Show when={props.showArrow}>
          <span class="popover-arrow" aria-hidden="true" />
        </Show>
        {props.children}
      </div>
    </>
  )
}
