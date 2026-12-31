import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, HoverCardController } from '@umstack/core'
import type { HoverCardOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/hover-card'

export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'

export interface HoverCardProps extends HoverCardOptions {
  children?: RemixNode
  content?: RemixNode
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function HoverCard(handle: Handle<HoverCardProps>) {
  const render = useView(handle, HoverCardController)

  return () => {
    const { id, children, content, class: className, mix } = handle.props
    const { attributes, bind } = render()
    return (
      <span id={id} class={cls('hover-card', className)} {...attributes} mix={[bind, mix]}>
        <span class="hover-card-trigger">{children}</span>
        <span class="hover-card-panel" popover="manual">{content}</span>
      </span>
    )
  }
}
