import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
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
    className, style, ref, ...rest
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

  const view = imageGalleryView(props)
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
