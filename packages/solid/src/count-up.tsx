import '@umstack/core/css/count-up'
import { createEffect, createMemo, createSignal, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CountUpController, formatCountUpValue, type CountUpOptions } from '@umstack/core'

export type { CountUpEasing, CountUpFormatOptions, CountUpOptions } from '@umstack/core'

export interface CountUpProps
  extends CountUpOptions,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof CountUpOptions | 'children' | 'ref'> {
  ref?: (element: HTMLSpanElement) => void
}

export function CountUp(props: CountUpProps) {
  const rest = omit(
    props,
    'value', 'from', 'duration', 'easing', 'locale', 'decimals', 'formatOptions',
    'prefix', 'suffix', 'startOnVisible', 'disableAnimation', 'invalidLabel', 'onComplete', 'class', 'ref',
  )
  let root!: HTMLSpanElement
  let controller: CountUpController | undefined
  const [shown, setShown] = createSignal(untrack(() => {
    const finalText = formatCountUpValue(props.value, props)
    return { text: finalText, animating: false, finalText }
  }))
  const animating = createMemo(() => shown().animating)

  onSettled(() => {
    const current = controller = new CountUpController({
      getOptions: () => props,
      getElement: () => root,
      onFrame: (text, animating, finalText) => { setShown({ text, animating, finalText }) },
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.value, props.from, props.duration, props.easing, props.locale, props.decimals, props.formatOptions, props.prefix, props.suffix, props.startOnVisible, props.disableAnimation, props.invalidLabel],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <span
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['count-up', props.class]}
      data-animating={animating() ? '' : undefined}
    >
      <Show when={animating()} fallback={shown().text}>
        <span aria-hidden="true">{shown().text}</span>
        <span class="count-up-final">{shown().finalText}</span>
      </Show>
    </span>
  )
}
