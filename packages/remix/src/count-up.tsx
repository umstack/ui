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
  let frame: { text: string; animating: boolean; finalText: string } | undefined
  let controller: CountUpController | undefined

  const bind = ref((node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new CountUpController({
      getOptions: () => handle.props,
      getElement: () => node,
      onFrame: (text, animating, finalText) => {
        const changed = text !== frame?.text || animating !== frame.animating || finalText !== frame.finalText
        frame = { text, animating, finalText }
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
    const { id, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    const text = frame?.text ?? formatCountUpValue(handle.props.value, handle.props)
    return (
      <span
        id={id}
        class={cls('count-up', className)}
        data-animating={frame?.animating ? '' : undefined}
        mix={[bind, mix]}
      >
        {frame?.animating
          ? [
              <span key="current" aria-hidden="true">{text}</span>,
              <span key="final" class="count-up-final">{frame.finalText}</span>,
            ]
          : text}
      </span>
    )
  }
}
