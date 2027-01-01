import '@umstack/core/css/relative-time'
import { useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  RelativeTimeController,
  cls,
  initialRelativeTime,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
} from '@umstack/core'
import { useI18n } from './i18n.js'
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

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function RelativeTime(props: RelativeTimeProps) {
  const {
    value, now, locale, styleFormat, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, i18n, live, disableTooltip, className, ref, ...rest
  } = props
  const tipId = useId()
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const mergedRef = useMergedRef(wrapperRef, ref)
  const contextI18n = useI18n()
  const resolvedI18n = i18n ?? contextI18n
  const options = { ...props, i18n: resolvedI18n }
  const latest = useRef(options)

  const [dismissed, setDismissed] = useState(false)
  const [snapshot, setSnapshot] = useState<RelativeTimeSnapshot>(() => initialRelativeTime(value, options))
  const [controller] = useState(() => new RelativeTimeController({
    getOptions: () => latest.current,
    onUpdate: setSnapshot,
  }))

  useIsomorphicLayoutEffect(() => { latest.current = options })
  useIsomorphicLayoutEffect(() => {
    controller.connect()
  }, [value, now, locale, styleFormat, numeric, dateStyle, timeStyle, timeZone, exactFormat, invalidLabel, live, resolvedI18n])
  useIsomorphicLayoutEffect(() => () => controller.disconnect(), [controller])

  const showTooltip = !disableTooltip && snapshot.valid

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
        tabIndex={showTooltip ? 0 : undefined}
        dateTime={snapshot.iso || undefined}
        title={disableTooltip && snapshot.valid ? snapshot.exact : undefined}
        aria-describedby={showTooltip ? tipId : undefined}
        data-invalid={snapshot.valid ? undefined : ''}
        onKeyDown={event => {
          if (event.key === 'Escape') setDismissed(true)
        }}
        onBlur={() => setDismissed(false)}
      >
        {snapshot.relative}
      </time>
      {showTooltip && (
        <span id={tipId} role="tooltip" className="relative-time-tooltip">
          {snapshot.exact}
        </span>
      )}
    </span>
  )
}
