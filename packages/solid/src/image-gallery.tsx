import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ImageGalleryController } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ImageGalleryOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ImageGallery(props: ImageGalleryProps) {
  const rest = omit(props, 'items', 'label', 'columns', 'index', 'defaultIndex', 'open', 'defaultOpen', 'loop', 'zoomable', 'onIndexChange', 'onOpenChange', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: ImageGalleryController | undefined
  onSettled(() => {
    const current = controller = new ImageGalleryController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.columns, props.index, props.open, props.loop, props.zoomable, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['image-gallery', props.class]}
    />
  )
}
