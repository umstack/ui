import '@umstack/core/css/relative-time'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  RelativeTimeController,
  cls,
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

export interface RelativeTimeProps extends RelativeTimeOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function RelativeTime(handle: Handle<RelativeTimeProps>) {
  const tipId = `${handle.id}-relative-time-tip`
  let dismissed = false
  let snapshot: RelativeTimeSnapshot = formatRelativeTime(handle.props.value, handle.props)
  let controller: RelativeTimeController | undefined

  const bind = ref((_node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new RelativeTimeController({
      getOptions: () => handle.props,
      onUpdate: next => {
        if (next.relative !== snapshot.relative || next.exact !== snapshot.exact || next.iso !== snapshot.iso || next.valid !== snapshot.valid) {
          snapshot = next
          handle.update()
        } else {
          snapshot = next
        }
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
    snapshot = formatRelativeTime(handle.props.value, handle.props)
    handle.queueTask(() => controller?.sync())
    const hideTooltip = Boolean(disableTooltip) || !snapshot.valid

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
          tabIndex={0}
          dateTime={snapshot.iso || undefined}
          title={snapshot.valid ? snapshot.exact : undefined}
          aria-describedby={hideTooltip ? undefined : tipId}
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
        {!hideTooltip && (
          <span id={tipId} role="tooltip" class="relative-time-tooltip">
            {snapshot.exact}
          </span>
        )}
      </span>
    )
  }
}
