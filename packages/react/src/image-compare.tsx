import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, ImageCompareController } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions, Omit<HTMLAttributes<HTMLElement>, keyof ImageCompareOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ImageCompare(props: ImageCompareProps) {
  const {
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<ImageCompareController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ImageCompareController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label} {...rest} ref={mergedRef} className={cls('image-compare', className)} />
}
