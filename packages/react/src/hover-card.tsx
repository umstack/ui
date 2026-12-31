import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cls, HoverCardController } from '@umstack/core'
import type { HoverCardOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/hover-card'

export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'

export interface HoverCardProps extends HoverCardOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof HoverCardOptions | 'children' | 'content' | 'dangerouslySetInnerHTML'> {
  children?: ReactNode
  content?: ReactNode
  ref?: Ref<HTMLSpanElement>
}

export function HoverCard(props: HoverCardProps) {
  const {
    open, defaultOpen, placement, openDelay, closeDelay, disabled, label, labels, i18n, onOpenChange,
    children, content, className, ref, ...rest
  } = props
  const view = useView(props, ref, HoverCardController)

  return (
    <span {...view} {...rest} ref={view.ref} className={cls('hover-card', className)}>
      <span className="hover-card-trigger">{children}</span>
      <span className="hover-card-panel" popover="manual">{content}</span>
    </span>
  )
}
