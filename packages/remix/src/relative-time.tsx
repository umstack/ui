import '@umstack/core/css/relative-time'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  RelativeTimeController,
  cls,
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

export interface RelativeTimeProps extends RelativeTimeOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function RelativeTime(handle: Handle<RelativeTimeProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const tipId = `${handle.id}-relative-time-tip`
  let dismissed = false
  let snapshot: RelativeTimeSnapshot = initialRelativeTime(handle.props.value, options())
  let controller: RelativeTimeController | undefined

  const bind = ref((_node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new RelativeTimeController({
      getOptions: options,
      onUpdate: next => {
        const changed = next.relative !== snapshot.relative || next.exact !== snapshot.exact
          || next.iso !== snapshot.iso || next.valid !== snapshot.valid
        snapshot = next
        if (changed) void handle.update()
      },
    })
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, class: className, mix, disableTooltip } = handle.props
    // Without a controller yet, the server and the first client render must agree.
    if (!controller) snapshot = initialRelativeTime(handle.props.value, options())
    handle.queueTask(() => controller?.sync())
    const showTooltip = !disableTooltip && snapshot.valid

    return (
      <span
        id={id}
        class={cls('relative-time-wrapper', className)}
        data-dismissed={dismissed ? '' : undefined}
        mix={[
          bind,
          on('mouseleave', () => {
            if (dismissed) { dismissed = false; handle.update() }
          }),
          mix,
        ]}
      >
        <time
          class="relative-time"
          tabIndex={showTooltip ? 0 : undefined}
          dateTime={snapshot.iso || undefined}
          title={disableTooltip && snapshot.valid ? snapshot.exact : undefined}
          aria-describedby={showTooltip ? tipId : undefined}
          data-invalid={snapshot.valid ? undefined : ''}
          mix={[
            on('keydown', event => {
              if (event.key === 'Escape' && !dismissed) {
                dismissed = true
                handle.update()
              }
            }),
            on('blur', () => {
              if (dismissed) { dismissed = false; handle.update() }
            }),
          ]}
        >
          {snapshot.relative}
        </time>
        {showTooltip && (
          <span id={tipId} role="tooltip" class="relative-time-tooltip">
            {snapshot.exact}
          </span>
        )}
      </span>
    )
  }
}
