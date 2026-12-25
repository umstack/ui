import '@umstack/core/css/count-up'
import { createEffect, createSignal, omit, onSettled, untrack } from 'solid-js'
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
  const [display, setDisplay] = createSignal(untrack(() => formatCountUpValue(props.value, props)))
  const [animating, setAnimating] = createSignal(false)

  onSettled(() => {
    const current = controller = new CountUpController({
      getOptions: () => props,
      getElement: () => root,
      onFrame: (text, isAnimating) => {
        setDisplay(text)
        setAnimating(isAnimating)
      },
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
      {display()}
    </span>
  )
}
