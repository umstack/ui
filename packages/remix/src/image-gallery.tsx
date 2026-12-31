import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ImageGallery(handle: Handle<ImageGalleryProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: ImageGalleryController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ImageGalleryController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = imageGalleryView(options())

  return () => {
    const { id, class: className, mix } = handle.props
    const view = imageGalleryView(options())
    handle.queueTask(() => controller?.sync())
    return (
      <section
        id={id}
        class={cls('image-gallery', className)}
        style={imageGalleryStyle(handle.props)}
        aria-label={view.label}
        mix={[bind, mix]}
      >
        <ul class="image-gallery-grid" role="list" hidden={initial.thumbs.length === 0}>
          {initial.thumbs.map((thumb, position) => (
            <li key={position} class="image-gallery-item">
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
}
