import { useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type Ref } from 'react'
import { cls, ImageCompareController, imageCompareView } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions, Omit<HTMLAttributes<HTMLElement>, keyof ImageCompareOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ImageCompare(props: ImageCompareProps) {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const {
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels, i18n, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<ImageCompareController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ImageCompareController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const view = imageCompareView(options)
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const [content] = useState(() => (
    <div className="image-compare-stage" style={{ '--image-compare-position': `${view.position}%` } as CSSProperties}>
      <img className="image-compare-after" src={view.after.src} alt={view.after.alt} />
      <div className="image-compare-before-layer">
        <img className="image-compare-before" src={view.before.src} alt={view.before.alt} />
      </div>
      {view.before.badge && <span className="image-compare-badge image-compare-badge-before" aria-hidden="true">{view.before.badge}</span>}
      {view.after.badge && <span className="image-compare-badge image-compare-badge-after" aria-hidden="true">{view.after.badge}</span>}
      <div className="image-compare-divider" aria-hidden="true"><span className="image-compare-handle" /></div>
      <input
        className="image-compare-range"
        type="range"
        min={0}
        max={100}
        step={view.step}
        defaultValue={view.position}
        name={name}
        disabled={disabled}
        aria-readonly={readOnly || undefined}
        aria-orientation={view.orientation}
        aria-label={view.sliderLabel}
        aria-valuetext={view.valueText}
      />
    </div>
  ))

  return (
    <section
      aria-label={view.label}
      data-orientation={view.orientation}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      {...rest}
      ref={mergedRef}
      className={cls('image-compare', className)}
    >
      {content}
    </section>
  )
}
