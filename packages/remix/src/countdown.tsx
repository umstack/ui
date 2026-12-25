import '@umstack/core/css/countdown'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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

export interface CountdownProps extends CountdownOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Countdown(handle: Handle<CountdownProps>) {
  let view: CountdownView = formatCountdown(handle.props)
  let announcement = ''
  let controller: CountdownController | undefined

  const bind = ref((_node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new CountdownController({
      getOptions: () => handle.props,
      onUpdate: (next, announced) => {
        const changed = next.text !== view.text
          || next.urgent !== view.urgent
          || next.parts.completed !== view.parts.completed
          || next.parts.invalid !== view.parts.invalid
        view = next
        if (announced) {
          announcement = handle.props.labels?.completedAnnouncement ?? handle.props.labels?.completed ?? 'Countdown finished'
        }
        if (changed || announced) handle.update()
      },
    })
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, class: className, mix, variant = 'default', size, color } = handle.props
    view = formatCountdown(handle.props)
    handle.queueTask(() => controller?.sync())

    return (
      <div
        id={id}
        class={cls('countdown', className)}
        data-variant={variant}
        data-size={size}
        data-color={color}
        data-urgent={view.urgent ? '' : undefined}
        data-completed={view.parts.completed ? '' : undefined}
        data-invalid={view.parts.invalid ? '' : undefined}
        mix={[bind, mix]}
      >
        <time
          class="countdown-time"
          role="timer"
          dateTime={view.isoDuration || undefined}
          aria-label={view.ariaLabel}
        >
          {view.parts.invalid || view.parts.completed ? (
            <span class="countdown-status-text">{view.text}</span>
          ) : (
            view.segments.map((segment, index) => (
              <span class="countdown-segment" data-unit={segment.unit} key={segment.unit}>
                {index > 0 && variant === 'default' && (
                  <span class="countdown-separator" aria-hidden="true">:</span>
                )}
                <span class="countdown-value">{segment.formatted}</span>
                {variant !== 'default' && <span class="countdown-unit">{segment.label}</span>}
              </span>
            ))
          )}
        </time>
        <span class="countdown-live" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </div>
    )
  }
}
