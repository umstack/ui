import '@umstack/core/css/countdown'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  CountdownController,
  cls,
  initialCountdown,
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
    Omit<HTMLAttributes<HTMLDivElement>, keyof CountdownOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function Countdown(props: CountdownProps) {
  const {
    target, now, locale, variant = 'default', size, color, showDays, showSeconds,
    padZero, paused, urgentThresholdMs, labels, onTick, onComplete, className, ref, ...rest
  } = props
  const latest = useRef(props)

  const [{ view, announcement }, setShown] = useState<{ view: CountdownView; announcement: string }>(() => ({
    view: initialCountdown(props),
    announcement: '',
  }))
  // One controller for the life of the component: it remembers which deadline it has already reported.
  const [controller] = useState(() => new CountdownController({
    getOptions: () => latest.current,
    onUpdate: (next, text) => setShown({ view: next, announcement: text }),
  }))

  useIsomorphicLayoutEffect(() => { latest.current = props })
  useIsomorphicLayoutEffect(() => {
    controller.connect()
  }, [target, now, locale, variant, showDays, showSeconds, padZero, paused, urgentThresholdMs, labels])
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
