import '@umstack/core/css/status-dot'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, resolveStatusDot, type StatusDotOptions } from '@umstack/core'

export type { StatusDotLive, StatusDotOptions, StatusDotShape, StatusDotStatus, StatusDotView } from '@umstack/core'

export interface StatusDotProps extends StatusDotOptions {
  id?: string
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function StatusDot(handle: Handle<StatusDotProps>) {
  return () => {
    const { id, size = 'md', disableAnimation, children, class: className, mix } = handle.props
    const view = resolveStatusDot(handle.props)
    return (
      <span
        id={id}
        class={cls('status-dot', className)}
        data-status={view.status}
        data-tone={view.tone}
        data-shape={view.shape}
        data-size={size}
        data-pulse={view.pulse ? '' : undefined}
        data-disable-animation={disableAnimation ? '' : undefined}
        role={view.role}
        aria-live={view.ariaLive}
        mix={mix}
      >
        <span class="status-dot-indicator" aria-hidden="true" />
        <span class="status-dot-label">{children ?? view.label}</span>
      </span>
    )
  }
}
