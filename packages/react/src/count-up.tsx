import '@umstack/core/css/count-up'
import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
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

export function CountUp(props: CountUpProps) {
  const {
    value, from, duration, easing, locale, decimals, formatOptions,
    prefix, suffix, startOnVisible, disableAnimation, invalidLabel, onComplete,
    className, ref, ...rest
  } = props
  const spanRef = useRef<HTMLSpanElement>(null)
  const mergedRef = useMergedRef(spanRef, ref)
  const latest = useRef(props)
  latest.current = props
  const controllerRef = useRef<CountUpController | undefined>(undefined)

  const [display, setDisplay] = useState(() => formatCountUpValue(value, {
    locale, decimals, formatOptions, prefix, suffix, invalidLabel,
  }))
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    const controller = controllerRef.current ??= new CountUpController({
      getOptions: () => latest.current,
      getElement: () => spanRef.current,
      onFrame: (text, isAnimating) => {
        setDisplay(text)
        setAnimating(isAnimating)
      },
    })
    controller.connect()
    return () => controller.disconnect()
  }, [])

  useEffect(() => {
    controllerRef.current?.sync()
  }, [value, from, duration, easing, locale, decimals, formatOptions, prefix, suffix, startOnVisible, disableAnimation, invalidLabel])

  return (
    <span
      {...rest}
      ref={mergedRef}
      className={cls('count-up', className)}
      data-animating={animating ? '' : undefined}
    >
      {display}
    </span>
  )
}
