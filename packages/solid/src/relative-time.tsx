import '@umstack/core/css/relative-time'
import { createEffect, createMemo, createSignal, createUniqueId, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  RelativeTimeController,
  initialRelativeTime,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
} from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'value', 'now', 'locale', 'styleFormat', 'numeric', 'dateStyle', 'timeStyle',
    'timeZone', 'exactFormat', 'invalidLabel', 'live', 'disableTooltip', 'i18n', 'class', 'ref',
  )
  const tipId = createUniqueId()
  const [dismissed, setDismissed] = createSignal(false)
  const [snapshot, setSnapshot] = createSignal<RelativeTimeSnapshot>(
    untrack(() => initialRelativeTime(props.value, options)),
  )
  let controller: RelativeTimeController | undefined

  onSettled(() => {
    const current = controller = new RelativeTimeController({
      getOptions: () => options,
      onUpdate: next => setSnapshot(next),
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.value, props.now, props.locale, props.styleFormat, props.numeric, props.dateStyle, props.timeStyle, props.timeZone, props.exactFormat, props.invalidLabel, props.live, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  const showTooltip = createMemo(() => !props.disableTooltip && snapshot().valid)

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
        tabindex={showTooltip() ? 0 : undefined}
        datetime={snapshot().iso || undefined}
        title={props.disableTooltip && snapshot().valid ? snapshot().exact : undefined}
        aria-describedby={showTooltip() ? tipId : undefined}
        data-invalid={snapshot().valid ? undefined : ''}
        onKeyDown={event => { if (event.key === 'Escape') setDismissed(true) }}
        onBlur={() => setDismissed(false)}
      >
        {snapshot().relative}
      </time>
      {showTooltip() && (
        <span id={tipId} role="tooltip" class="relative-time-tooltip">
          {snapshot().exact}
        </span>
      )}
    </span>
  )
}
