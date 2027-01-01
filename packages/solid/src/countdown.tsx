import '@umstack/core/css/countdown'
import { createEffect, createSignal, For, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  CountdownController,
  initialCountdown,
  type CountdownOptions,
  type CountdownView,
} from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'target', 'now', 'locale', 'variant', 'size', 'color', 'showDays', 'showSeconds',
    'padZero', 'paused', 'urgentThresholdMs', 'labels', 'i18n', 'onTick', 'onComplete', 'class', 'ref',
  )
  const [view, setView] = createSignal<CountdownView>(untrack(() => initialCountdown(options)))
  const [announcement, setAnnouncement] = createSignal('')
  let controller: CountdownController | undefined

  onSettled(() => {
    const current = controller = new CountdownController({
      getOptions: () => options,
      onUpdate: (next, text) => {
        setView(next)
        setAnnouncement(text)
      },
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.target, props.now, props.locale, props.variant, props.showDays, props.showSeconds, props.padZero, props.paused, props.urgentThresholdMs, props.labels, options.i18n],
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
