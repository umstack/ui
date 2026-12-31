import '@umstack/core/css/meter'
import { createMemo, omit, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { computeMeter, type MeterOptions } from '@umstack/core'

export type { MeterOptions, MeterStatus, MeterView } from '@umstack/core'

export interface MeterProps
  extends MeterOptions,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MeterOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function Meter(props: MeterProps) {
  const rest = omit(
    props,
    'value', 'min', 'max', 'low', 'high', 'optimum', 'label', 'valueLabel',
    'showValueLabel', 'locale', 'formatOptions', 'color', 'size', 'radius', 'disableAnimation', 'class', 'ref',
  )
  const view = createMemo(() => computeMeter(props))
  const showValue = () => props.showValueLabel !== false

  return (
    <div
      {...rest}
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={['meter', props.class]}
      data-color={view().color}
      data-status={view().status}
      data-size={props.size ?? 'md'}
      data-radius={props.radius ?? 'full'}
      data-disable-animation={props.disableAnimation ? '' : undefined}
    >
      <meter
        class="meter-native"
        min={view().min}
        max={view().max}
        low={view().low}
        high={view().high}
        optimum={view().optimum}
        value={view().value}
        aria-label={props.label}
        aria-valuetext={view().formattedValue}
      />
      {(props.label || showValue()) && (
        <div class="meter-label-wrapper">
          {props.label && <span class="meter-label">{props.label}</span>}
          {showValue() && <span class="meter-value">{view().formattedValue}</span>}
        </div>
      )}
      <div class="meter-track" aria-hidden="true">
        <div class="meter-fill" style={{ '--meter-value': `${view().percent}%` }} />
      </div>
    </div>
  )
}
