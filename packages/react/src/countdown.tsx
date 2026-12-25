import '@umstack/core/css/countdown'
import { Fragment, useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  CountdownController,
  cls,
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
    Omit<HTMLAttributes<HTMLDivElement>, keyof CountdownOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

export function Countdown(props: CountdownProps) {
  const {
    target, now, locale, variant = 'default', size, color, showDays, showSeconds,
    padZero, paused, urgentThresholdMs, labels, onTick, onComplete, className, ref, ...rest
  } = props
  const latest = useRef(props)
  latest.current = props

  const [view, setView] = useState<CountdownView>(() => formatCountdown(props))
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const controller = new CountdownController({
      getOptions: () => latest.current,
      onUpdate: (nextView, announced) => {
        setView(nextView)
        if (announced) {
          setAnnouncement(latest.current.labels?.completedAnnouncement ?? latest.current.labels?.completed ?? 'Countdown finished')
        }
      },
    })
    controller.connect()
    return () => controller.disconnect()
  }, [target, now, locale, variant, showDays, showSeconds, padZero, paused, urgentThresholdMs, labels])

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
