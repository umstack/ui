import '@umstack/core/css/countdown'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  CountdownController,
  cls,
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
    Omit<HTMLAttributes<HTMLDivElement>, keyof CountdownOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function Countdown(props: CountdownProps) {
  const {
    target, now, locale, variant = 'default', size, color, showDays, showSeconds,
    padZero, paused, urgentThresholdMs, labels, i18n, onTick, onComplete, className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = i18n ?? contextI18n
  const options = { ...props, i18n: resolvedI18n }
  const latest = useRef(options)

  const [{ view, announcement }, setShown] = useState<{ view: CountdownView; announcement: string }>(() => ({
    view: initialCountdown(options),
    announcement: '',
  }))
  // One controller for the life of the component: it remembers which deadline it has already reported.
  const [controller] = useState(() => new CountdownController({
    getOptions: () => latest.current,
    onUpdate: (next, text) => setShown({ view: next, announcement: text }),
  }))

  useIsomorphicLayoutEffect(() => { latest.current = options })
  useIsomorphicLayoutEffect(() => {
    controller.connect()
  }, [target, now, locale, variant, showDays, showSeconds, padZero, paused, urgentThresholdMs, labels, resolvedI18n])
  useIsomorphicLayoutEffect(() => () => controller.disconnect(), [controller])

  return (
    <div
      {...rest}
      ref={ref}
      className={cls('countdown', className)}
      data-variant={variant}
      data-size={size}
      data-color={color}
      data-urgent={view.urgent ? '' : undefined}
      data-completed={view.parts.completed ? '' : undefined}
      data-invalid={view.parts.invalid ? '' : undefined}
    >
      <time
        className="countdown-time"
        role="timer"
        dateTime={view.isoDuration || undefined}
        aria-label={view.ariaLabel}
      >
        {view.parts.invalid || view.parts.completed ? (
          <span className="countdown-status-text">{view.text}</span>
        ) : (
          view.segments.map((segment, index) => (
            <Fragment key={segment.unit}>
              {index > 0 && variant === 'default' && (
                <span className="countdown-separator" aria-hidden="true">:</span>
              )}
              <span className="countdown-segment" data-unit={segment.unit}>
                <span className="countdown-value">{segment.formatted}</span>
                {variant !== 'default' && <span className="countdown-unit">{segment.label}</span>}
              </span>
            </Fragment>
          ))
        )}
      </time>
      <span className="countdown-live" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  )
}
