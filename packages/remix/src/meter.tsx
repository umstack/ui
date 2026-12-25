import '@umstack/core/css/meter'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, computeMeter, type MeterOptions } from '@umstack/core'

export type { MeterOptions, MeterStatus, MeterView } from '@umstack/core'

export interface MeterProps extends MeterOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Meter(handle: Handle<MeterProps>) {
  return () => {
    const { id, class: className, mix, label, showValueLabel = true, size = 'md', radius = 'full', disableAnimation } = handle.props
    const view = computeMeter(handle.props)
    return (
      <div
        id={id}
        class={cls('meter', className)}
        data-color={view.color}
        data-status={view.status}
        data-size={size}
        data-radius={radius}
        data-disable-animation={disableAnimation ? '' : undefined}
        mix={mix}
      >
        <meter
          class="meter-native"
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
          <div class="meter-label-wrapper">
            {label && <span class="meter-label">{label}</span>}
            {showValueLabel && <span class="meter-value">{view.formattedValue}</span>}
          </div>
        )}
        <div class="meter-track" aria-hidden="true">
          <div class="meter-fill" style={{ '--meter-value': `${view.percent}%` }} />
        </div>
      </div>
    )
  }
}
