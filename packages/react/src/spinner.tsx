import '@umstack/core/css/spinner'
import { cls } from './cls.js'
import type { SpinnerVariant, SemanticColor, Size } from '@umstack/core'
import type { Ref } from 'react'
import { useI18n } from './i18n.js'

export interface SpinnerProps {
  variant?: SpinnerVariant
  color?: SemanticColor
  size?: Size
  label?: string
  disableAnimation?: boolean
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function Spinner({
  variant = 'default',
  color,
  size,
  label,
  disableAnimation,
  className,
  ref,
}: SpinnerProps) {
  const i18n = useI18n()
  const barClass = variant === 'wave' ? 'spinner-wave-bar' : 'spinner-dot'

  return (
    <div
      ref={ref}
      className={cls('spinner', className)}
      role="status"
      aria-label={label || i18n.t('spinner.label', 'Loading')}
      data-variant={variant !== 'default' ? variant : undefined}
      data-color={color}
      data-size={size}
      {...(disableAnimation ? { 'data-disable-animation': '' } : {})}
    >
      {(variant === 'wave' || variant === 'dots') && (
        <>
          <span className={barClass} />
          <span className={barClass} />
          <span className={barClass} />
        </>
      )}
      {label && <span className="spinner-label">{label}</span>}
    </div>
  )
}
