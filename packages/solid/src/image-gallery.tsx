import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ImageGalleryOptions | 'children' | 'ref' | 'style'> {
  style?: JSX.CSSProperties
  ref?: (element: HTMLElement) => void
}

export function ImageGallery(props: ImageGalleryProps) {
  const rest = omit(props, 'items', 'label', 'columns', 'index', 'defaultIndex', 'open', 'defaultOpen', 'loop', 'zoomable', 'onIndexChange', 'onOpenChange', 'labels', 'class', 'style', 'ref')
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => imageGalleryView(props))
  let root!: HTMLElement
  let controller: ImageGalleryController | undefined
  onSettled(() => {
    const current = controller = new ImageGalleryController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.columns, props.index, props.open, props.loop, props.zoomable, props.labels, props.style],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={imageGalleryView(props).label}
      style={{ ...imageGalleryStyle(props), ...props.style }}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['image-gallery', props.class]}
    >
      <ul class="image-gallery-grid" role="list" hidden={initial.thumbs.length === 0}>
        {initial.thumbs.map(thumb => (
          <li class="image-gallery-item">
            <button type="button" class="image-gallery-thumb" aria-label={thumb.name}>
              <img
                class="image-gallery-thumb-img"
                loading="lazy"
                decoding="async"
                src={thumb.src}
                alt={thumb.alt}
                width={thumb.width}
                height={thumb.height}
              />
              {thumb.caption && <span class="image-gallery-thumb-caption">{thumb.caption}</span>}
            </button>
          </li>
        ))}
      </ul>
      {initial.thumbs.length === 0 && <p class="image-gallery-empty">{initial.empty}</p>}
    </section>
  )
}
