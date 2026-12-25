import '@umstack/core/css/countdown'
import { createEffect, createSignal, For, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  CountdownController,
  formatCountdown,
  type CountdownOptions,
  type CountdownView,
} from '@umstack/core'

export type {
  CountdownLabels,
  CountdownOptions,
  CountdownParts,
  CountdownSegment,
  CountdownUnit,
  CountdownVariant,
  CountdownView,
} from '@umstack/core'

export interface CountdownProps
  extends CountdownOptions,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof CountdownOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function Countdown(props: CountdownProps) {
  const rest = omit(
    props,
    'target', 'now', 'locale', 'variant', 'size', 'color', 'showDays', 'showSeconds',
    'padZero', 'paused', 'urgentThresholdMs', 'labels', 'onTick', 'onComplete', 'class', 'ref',
  )
  const [view, setView] = createSignal<CountdownView>(untrack(() => formatCountdown(props)))
  const [announcement, setAnnouncement] = createSignal('')
  let controller: CountdownController | undefined

  onSettled(() => {
    const current = controller = new CountdownController({
      getOptions: () => props,
      onUpdate: (next, announced) => {
        setView(next)
        if (announced) {
          setAnnouncement(props.labels?.completedAnnouncement ?? props.labels?.completed ?? 'Countdown finished')
        }
      },
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.target, props.now, props.locale, props.variant, props.showDays, props.showSeconds, props.padZero, props.paused, props.urgentThresholdMs, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  const variant = () => props.variant ?? 'default'

  return (
    <div
      {...rest}
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={['countdown', props.class]}
      data-variant={variant()}
      data-size={props.size}
      data-color={props.color}
      data-urgent={view().urgent ? '' : undefined}
      data-completed={view().parts.completed ? '' : undefined}
      data-invalid={view().parts.invalid ? '' : undefined}
    >
      <time
        class="countdown-time"
        role="timer"
        datetime={view().isoDuration || undefined}
        aria-label={view().ariaLabel}
      >
        {view().parts.invalid || view().parts.completed ? (
          <span class="countdown-status-text">{view().text}</span>
        ) : (
          <For each={view().segments}>
            {(segment, index) => (
              <>
                {index() > 0 && variant() === 'default' && (
                  <span class="countdown-separator" aria-hidden="true">:</span>
                )}
                <span class="countdown-segment" data-unit={segment.unit}>
                  <span class="countdown-value">{segment.formatted}</span>
                  {variant() !== 'default' && <span class="countdown-unit">{segment.label}</span>}
                </span>
              </>
            )}
          </For>
        )}
      </time>
      <span class="countdown-live" aria-live="polite" aria-atomic="true">
        {announcement()}
      </span>
    </div>
  )
}
