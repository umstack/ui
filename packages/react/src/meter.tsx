import '@umstack/core/css/meter'
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { cls, computeMeter, type MeterOptions } from '@umstack/core'

export type { MeterOptions, MeterStatus, MeterView } from '@umstack/core'

export interface MeterProps
  extends MeterOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof MeterOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

export function Meter(props: MeterProps) {
  const {
    value, min, max, low, high, optimum, label, valueLabel, showValueLabel = true,
    locale, formatOptions, color, size = 'md', radius = 'full', disableAnimation,
    className, ref, ...rest
  } = props
  const view = computeMeter({
    value, min, max, low, high, optimum, label, valueLabel, showValueLabel,
    locale, formatOptions, color, size, radius, disableAnimation,
  })

  return (
    <div
      {...rest}
      ref={ref}
      className={cls('meter', className)}
      data-color={view.color}
      data-status={view.status}
      data-size={size}
      data-radius={radius}
      data-disable-animation={disableAnimation ? '' : undefined}
    >
      <meter
        className="meter-native"
        min={view.min}
        max={view.max}
        low={view.low}
        high={view.high}
        optimum={view.optimum}
        value={view.value}
        aria-label={label}
        aria-valuetext={view.formattedValue}
      />
      {(label || showValueLabel) && (
        <div className="meter-label-wrapper">
          {label && <span className="meter-label">{label}</span>}
          {showValueLabel && <span className="meter-value">{view.formattedValue}</span>}
        </div>
      )}
      <div className="meter-track" aria-hidden="true">
        <div
          className="meter-fill"
          style={{ '--meter-value': `${view.percent}%` } as CSSProperties}
        />
      </div>
    </div>
  )
}
