import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
import type { ImageGalleryOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-gallery'

export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'

export interface ImageGalleryProps extends ImageGalleryOptions, Omit<HTMLAttributes<HTMLElement>, keyof ImageGalleryOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ImageGallery(props: ImageGalleryProps) {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const {
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels, i18n,
    className, style, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<ImageGalleryController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ImageGalleryController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const view = imageGalleryView(options)
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const [content] = useState(() => (
    <>
      <ul className="image-gallery-grid" role="list" hidden={view.thumbs.length === 0}>
        {view.thumbs.map((thumb, position) => (
          <li key={position} className="image-gallery-item">
            <button type="button" className="image-gallery-thumb" aria-label={thumb.name}>
              <img
                className="image-gallery-thumb-img"
                loading="lazy"
                decoding="async"
                src={thumb.src}
                alt={thumb.alt}
                width={thumb.width}
                height={thumb.height}
              />
              {thumb.caption && <span className="image-gallery-thumb-caption">{thumb.caption}</span>}
            </button>
          </li>
        ))}
      </ul>
      {view.thumbs.length === 0 && <p className="image-gallery-empty">{view.empty}</p>}
    </>
  ))

  return (
    <section
      aria-label={view.label}
      {...rest}
      ref={mergedRef}
      className={cls('image-gallery', className)}
      style={{ ...imageGalleryStyle(props), ...style }}
    >
      {content}
    </section>
  )
}
