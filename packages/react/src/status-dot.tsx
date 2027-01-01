import '@umstack/core/css/status-dot'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cls, resolveStatusDot, type StatusDotOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { StatusDotLive, StatusDotOptions, StatusDotShape, StatusDotStatus, StatusDotView } from '@umstack/core'

export interface StatusDotProps
  extends StatusDotOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, keyof StatusDotOptions> {
  children?: ReactNode
  ref?: Ref<HTMLSpanElement>
}

/** Conditions such as `{count > 0 && count}` render nothing. The text must stay, or the color is all that is left. */
const isEmptyNode = (node: ReactNode) => node == null || node === false || node === true || node === ''

export function StatusDot(props: StatusDotProps) {
  const { status, label, size = 'md', pulse, live, disableAnimation, i18n, children, className, ref, ...rest } = props
  const contextI18n = useI18n()
  const view = resolveStatusDot({ status, label, size, pulse, live, disableAnimation, i18n: i18n ?? contextI18n })

  return (
    <span
      {...rest}
      ref={ref}
      className={cls('status-dot', className)}
      data-status={view.status}
      data-tone={view.tone}
      data-shape={view.shape}
      data-size={size}
      data-pulse={view.pulse ? '' : undefined}
      data-disable-animation={disableAnimation ? '' : undefined}
      role={view.role}
      aria-live={view.ariaLive}
    >
      <span className="status-dot-indicator" aria-hidden="true" />
      <span className="status-dot-label">{isEmptyNode(children) ? view.label : children}</span>
    </span>
  )
}
