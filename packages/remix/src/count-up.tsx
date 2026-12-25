import '@umstack/core/css/count-up'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  CountUpController,
  cls,
  formatCountUpValue,
  type CountUpOptions,
} from '@umstack/core'

export type { CountUpEasing, CountUpFormatOptions, CountUpOptions } from '@umstack/core'

export interface CountUpProps extends CountUpOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function CountUp(handle: Handle<CountUpProps>) {
  let display = formatCountUpValue(handle.props.value, handle.props)
  let animating = false
  let controller: CountUpController | undefined

  const bind = ref((node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new CountUpController({
      getOptions: () => handle.props,
      getElement: () => node,
      onFrame: (text, isAnimating) => {
        if (text !== display || isAnimating !== animating) {
          display = text
          animating = isAnimating
          handle.update()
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
    const { id, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <span
        id={id}
        class={cls('count-up', className)}
        data-animating={animating ? '' : undefined}
        mix={[bind, mix]}
      >
        {display}
      </span>
    )
  }
}
