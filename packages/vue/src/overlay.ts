import { cls } from '@umstack/core'
import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  h,
  isVNode,
  type ComponentPublicInstance,
  type Slot,
  type VNode,
} from 'vue'
import Button from './Button.vue'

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

export function resolveElement(target: Element | ComponentPublicInstance | null): HTMLElement | null {
  if (target instanceof HTMLElement) return target
  if (target && '$el' in target && target.$el instanceof HTMLElement) return target.$el
  return null
}

export interface OverlayTriggerAttrs {
  id?: string
  class: string
  popovertarget?: string
  'aria-controls': string
  'aria-haspopup'?: AriaHasPopup
  'aria-expanded': boolean
  'data-open'?: 'true'
  onClick: (event: MouseEvent) => void
  onKeydown?: (event: KeyboardEvent) => void
  ref: (el: Element | ComponentPublicInstance | null) => void
}

export interface OverlayTriggerSlotProps {
  props: OverlayTriggerAttrs
  open: boolean
}

export interface RenderOverlayTriggerOptions {
  slot: Slot | undefined
  triggerClassName: string
  popupId: string
  fallbackTriggerId?: string
  controlled: boolean
  isOpen: boolean
  hasPopup?: AriaHasPopup
  triggerAsChild?: boolean
  setTriggerRef: (el: Element | ComponentPublicInstance | null) => void
  onTriggerClick: (event: MouseEvent) => void
  onTriggerKeydown?: (event: KeyboardEvent) => void
  onResolved?: (meta: { hasTrigger: boolean; triggerId: string | undefined }) => void
}

function collectMeaningfulVNodes(nodes: VNode[]): VNode[] {
  const result: VNode[] = []
  for (const node of nodes) {
    if (!isVNode(node)) continue
    if (node.type === Comment) continue
    if (node.type === Text && typeof node.children === 'string' && node.children.trim() === '') continue
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(...collectMeaningfulVNodes(node.children.filter(isVNode)))
      continue
    }
    result.push(node)
  }
  return result
}

function hasBoundTriggerProps(nodes: VNode[], popupId: string): boolean {
  return nodes.some((node) => node.props?.['aria-controls'] === popupId)
}

/**
 * Renders the trigger slot inside a render function (preserving Vue's ref owner context).
 * Automatically clones native `<button>` and umstack `<Button>` elements to prevent nested buttons,
 * supports explicit scoped slot `{ props, open }` binding or `triggerAsChild`, and wraps plain
 * labels in a styled native `<button>`.
 */
export function renderOverlayTrigger({
  slot,
  triggerClassName,
  popupId,
  fallbackTriggerId,
  controlled,
  isOpen,
  hasPopup,
  triggerAsChild,
  setTriggerRef,
  onTriggerClick,
  onTriggerKeydown,
  onResolved,
}: RenderOverlayTriggerOptions): VNode | VNode[] | null {
  if (!slot) {
    onResolved?.({ hasTrigger: false, triggerId: undefined })
    return null
  }

  const triggerAttrs: OverlayTriggerAttrs = {
    ...(fallbackTriggerId !== undefined ? { id: fallbackTriggerId } : {}),
    class: triggerClassName,
    popovertarget: !controlled ? popupId : undefined,
    'aria-controls': popupId,
    'aria-haspopup': hasPopup,
    'aria-expanded': isOpen,
    'data-open': isOpen ? 'true' : undefined,
    onClick: onTriggerClick,
    ...(onTriggerKeydown ? { onKeydown: onTriggerKeydown } : {}),
    ref: setTriggerRef,
  }

  const rawNodes = slot({ props: triggerAttrs, open: isOpen })
  const meaningful = collectMeaningfulVNodes(rawNodes)
  if (meaningful.length === 0) {
    onResolved?.({ hasTrigger: false, triggerId: undefined })
    return null
  }

  const single = meaningful.length === 1 ? meaningful[0]! : undefined
  const authoredId = typeof single?.props?.id === 'string' && single.props.id
    ? single.props.id
    : fallbackTriggerId

  if (triggerAsChild || hasBoundTriggerProps(meaningful, popupId)) {
    onResolved?.({ hasTrigger: true, triggerId: authoredId })
    return meaningful.length === 1 ? meaningful[0]! : meaningful
  }

  if (single && (single.type === 'button' || single.type === Button)) {
    const clonedProps: Record<string, unknown> = {
      class: triggerClassName,
      popovertarget: !controlled ? popupId : undefined,
      'aria-controls': popupId,
      'aria-haspopup': hasPopup,
      'aria-expanded': isOpen,
      'data-open': isOpen ? 'true' : undefined,
      onClick: onTriggerClick,
      ref: setTriggerRef,
    }
    if (authoredId !== undefined) clonedProps.id = authoredId
    if (single.type === 'button' && single.props?.type === undefined) clonedProps.type = 'button'
    if (onTriggerKeydown) clonedProps.onKeydown = onTriggerKeydown

    onResolved?.({ hasTrigger: true, triggerId: authoredId })
    return cloneVNode(single, clonedProps, true)
  }

  onResolved?.({ hasTrigger: true, triggerId: fallbackTriggerId })
  return h(
    'button',
    {
      id: fallbackTriggerId,
      ref: setTriggerRef,
      type: 'button',
      class: cls(triggerClassName, 'btn'),
      'data-variant': 'flat',
      'data-color': 'default',
      popovertarget: !controlled ? popupId : undefined,
      'aria-controls': popupId,
      'aria-haspopup': hasPopup,
      'aria-expanded': isOpen,
      'data-open': isOpen ? 'true' : undefined,
      onClick: onTriggerClick,
      ...(onTriggerKeydown ? { onKeydown: onTriggerKeydown } : {}),
    },
    meaningful,
  )
}
