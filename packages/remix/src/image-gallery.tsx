import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ImageGalleryController } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ImageGallery(handle: Handle<ImageGalleryProps>) {
  let controller: ImageGalleryController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ImageGalleryController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('image-gallery', className)} aria-label={label} mix={[bind, mix]} />
  }
}
