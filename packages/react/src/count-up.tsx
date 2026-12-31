import '@umstack/core/css/count-up'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import {
  CountUpController,
  cls,
  formatCountUpValue,
  type CountUpOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { CountUpEasing, CountUpFormatOptions, CountUpOptions } from '@umstack/core'

export interface CountUpProps
  extends CountUpOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, keyof CountUpOptions | 'children'> {
  ref?: Ref<HTMLSpanElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function CountUp(props: CountUpProps) {
  const {
    value, from, duration, easing, locale, decimals, formatOptions,
    prefix, suffix, startOnVisible, disableAnimation, invalidLabel, onComplete,
    className, ref, ...rest
  } = props
  const spanRef = useRef<HTMLSpanElement>(null)
  const mergedRef = useMergedRef(spanRef, ref)
  const latest = useRef(props)

  const [{ text, animating, finalText }, setShown] = useState(() => {
    const finalText = formatCountUpValue(value, props)
    return { text: finalText, animating: false, finalText }
  })
  const [controller] = useState(() => new CountUpController({
    getOptions: () => latest.current,
    getElement: () => spanRef.current,
    onFrame: (text, animating, finalText) => setShown({ text, animating, finalText }),
  }))

  useIsomorphicLayoutEffect(() => { latest.current = props })
  useIsomorphicLayoutEffect(() => {
    controller.connect()
    return () => controller.disconnect()
  }, [controller])
  useIsomorphicLayoutEffect(() => {
    controller.sync()
  }, [value, from, duration, easing, locale, decimals, formatOptions, prefix, suffix, startOnVisible, disableAnimation, invalidLabel])

  return (
    <span
      {...rest}
      ref={mergedRef}
      className={cls('count-up', className)}
      data-animating={animating ? '' : undefined}
    >
      {animating
        ? <><span aria-hidden="true">{text}</span><span className="count-up-final">{finalText}</span></>
        : text}
    </span>
  )
}
