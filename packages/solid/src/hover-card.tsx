import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { HoverCardController } from '@umstack/core'
import type { HoverCardOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/hover-card'

export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'

export interface HoverCardProps extends HoverCardOptions, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof HoverCardOptions | 'children' | 'content' | 'ref'> {
  children?: JSX.Element
  content?: JSX.Element
  ref?: (element: HTMLSpanElement) => void
}

export function HoverCard(props: HoverCardProps) {
  const rest = omit(props,
    'open', 'defaultOpen', 'placement', 'openDelay', 'closeDelay', 'disabled', 'label', 'labels', 'i18n',
    'onOpenChange', 'children', 'content', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.open, props.placement, props.openDelay, props.closeDelay, props.disabled, props.label, props.labels,
    ],
    HoverCardController,
  )

  return (
    <span {...view.attributes} {...rest} ref={view.ref} class={['hover-card', props.class]}>
      <span class="hover-card-trigger">{props.children}</span>
      <span class="hover-card-panel" popover="manual">{props.content}</span>
    </span>
  )
}
