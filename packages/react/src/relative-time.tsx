import '@umstack/core/css/relative-time'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  RelativeTimeController,
  cls,
  formatRelativeTime,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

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
    Omit<HTMLAttributes<HTMLSpanElement>, keyof RelativeTimeOptions | 'children'> {
  ref?: Ref<HTMLSpanElement>
}

export function RelativeTime(props: RelativeTimeProps) {
  const {
    value, now, locale, style, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, live, disableTooltip, className, ref, ...rest
  } = props
  const tipId = useId()
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const mergedRef = useMergedRef(wrapperRef, ref)
  const latest = useRef(props)
  latest.current = props

  const [dismissed, setDismissed] = useState(false)
  const [snapshot, setSnapshot] = useState<RelativeTimeSnapshot>(() => formatRelativeTime(value, {
    now, locale, style, numeric, dateStyle, timeStyle, timeZone, exactFormat, invalidLabel,
  }))

  useEffect(() => {
    const controller = new RelativeTimeController({
      getOptions: () => latest.current,
      onUpdate: next => setSnapshot(next),
    })
    controller.connect()
    return () => controller.disconnect()
  }, [value, now, locale, style, numeric, dateStyle, timeStyle, timeZone, exactFormat, invalidLabel, live])

  const hideTooltip = Boolean(disableTooltip) || !snapshot.valid

  return (
    <span
      {...rest}
      ref={mergedRef}
      className={cls('relative-time-wrapper', className)}
      data-dismissed={dismissed ? '' : undefined}
      onMouseLeave={() => setDismissed(false)}
    >
      <time
        className="relative-time"
        tabIndex={0}
        dateTime={snapshot.iso || undefined}
        title={snapshot.valid ? snapshot.exact : undefined}
        aria-describedby={hideTooltip ? undefined : tipId}
        data-invalid={snapshot.valid ? undefined : ''}
        onKeyDown={event => {
          if (event.key === 'Escape') setDismissed(true)
        }}
        onBlur={() => setDismissed(false)}
      >
        {snapshot.relative}
      </time>
      {!hideTooltip && (
        <span id={tipId} role="tooltip" className="relative-time-tooltip">
          {snapshot.exact}
        </span>
      )}
    </span>
  )
}
