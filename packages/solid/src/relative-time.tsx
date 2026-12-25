import '@umstack/core/css/relative-time'
import { createEffect, createMemo, createSignal, createUniqueId, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  RelativeTimeController,
  formatRelativeTime,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
} from '@umstack/core'

export type {
  RelativeTimeFormatOptions,
  RelativeTimeNumeric,
  RelativeTimeOptions,
  RelativeTimeSnapshot,
  RelativeTimeStyle,
  TimestampInput,
} from '@umstack/core'

export interface RelativeTimeProps
  extends RelativeTimeOptions,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof RelativeTimeOptions | 'children' | 'ref'> {
  ref?: (element: HTMLSpanElement) => void
}

export function RelativeTime(props: RelativeTimeProps) {
  const rest = omit(
    props,
    'value', 'now', 'locale', 'style', 'numeric', 'dateStyle', 'timeStyle',
    'timeZone', 'exactFormat', 'invalidLabel', 'live', 'disableTooltip', 'class', 'ref',
  )
  const tipId = createUniqueId()
  const [dismissed, setDismissed] = createSignal(false)
  const [snapshot, setSnapshot] = createSignal<RelativeTimeSnapshot>(
    untrack(() => formatRelativeTime(props.value, props)),
  )
  let controller: RelativeTimeController | undefined

  onSettled(() => {
    const current = controller = new RelativeTimeController({
      getOptions: () => props,
      onUpdate: next => setSnapshot(next),
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.value, props.now, props.locale, props.style, props.numeric, props.dateStyle, props.timeStyle, props.timeZone, props.exactFormat, props.invalidLabel, props.live],
    () => { untrack(() => controller?.sync()) },
  )

  const hideTooltip = createMemo(() => Boolean(props.disableTooltip) || !snapshot().valid)

  return (
    <span
      {...rest}
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={['relative-time-wrapper', props.class]}
      data-dismissed={dismissed() ? '' : undefined}
      onMouseLeave={() => setDismissed(false)}
    >
      <time
        class="relative-time"
        tabindex={0}
        datetime={snapshot().iso || undefined}
        title={snapshot().valid ? snapshot().exact : undefined}
        aria-describedby={hideTooltip() ? undefined : tipId}
        data-invalid={snapshot().valid ? undefined : ''}
        onKeyDown={event => { if (event.key === 'Escape') setDismissed(true) }}
        onBlur={() => setDismissed(false)}
      >
        {snapshot().relative}
      </time>
      {!hideTooltip() && (
        <span id={tipId} role="tooltip" class="relative-time-tooltip">
          {snapshot().exact}
        </span>
      )}
    </span>
  )
}
