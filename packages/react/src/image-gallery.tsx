import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, ImageGalleryController } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions, Omit<HTMLAttributes<HTMLElement>, keyof ImageGalleryOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ImageGallery(props: ImageGalleryProps) {
  const {
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<ImageGalleryController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ImageGalleryController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label} {...rest} ref={mergedRef} className={cls('image-gallery', className)} />
}
