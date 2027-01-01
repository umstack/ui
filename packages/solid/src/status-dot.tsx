import '@umstack/core/css/status-dot'
import { children, createMemo, merge, omit, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { resolveStatusDot, type StatusDotOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { StatusDotLive, StatusDotOptions, StatusDotShape, StatusDotStatus, StatusDotView } from '@umstack/core'

export interface StatusDotProps
  extends StatusDotOptions,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof StatusDotOptions | 'ref'> {
  children?: JSX.Element
  ref?: (element: HTMLSpanElement) => void
}

export function StatusDot(props: StatusDotProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'status', 'label', 'size', 'pulse', 'live', 'disableAnimation', 'i18n', 'children', 'class', 'ref')
  const content = children(() => props.children)
  // Conditions such as `count() > 0 && count()` render nothing. The text must stay, or the color is all that is left.
  const hasContent = () => content.toArray().some(node => node != null && node !== '' && typeof node !== 'boolean')
  const view = createMemo(() => resolveStatusDot(options))

  return (
    <span
      {...rest}
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={['status-dot', props.class]}
      data-status={view().status}
      data-tone={view().tone}
      data-shape={view().shape}
      data-size={props.size ?? 'md'}
      data-pulse={view().pulse ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      role={view().role}
      aria-live={view().ariaLive}
    >
      <span class="status-dot-indicator" aria-hidden="true" />
      <span class="status-dot-label">{hasContent() ? content() : view().label}</span>
    </span>
  )
}
