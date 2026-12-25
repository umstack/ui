import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ImageCompareController, imageCompareView } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ImageCompareOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ImageCompare(props: ImageCompareProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'beforeSrc', 'beforeAlt', 'afterSrc', 'afterAlt', 'beforeLabel', 'afterLabel', 'label', 'position', 'defaultPosition', 'step', 'orientation', 'disabled', 'readOnly', 'name', 'onPositionChange', 'labels', 'i18n', 'class', 'ref')
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => ({ ...imageCompareView(options), name: props.name, disabled: props.disabled, readOnly: props.readOnly }))
  let root!: HTMLElement
  let controller: ImageCompareController | undefined
  onSettled(() => {
    const current = controller = new ImageCompareController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.beforeSrc, props.beforeAlt, props.afterSrc, props.afterAlt, props.beforeLabel, props.afterLabel, props.label, props.position, props.step, props.orientation, props.disabled, props.readOnly, props.name, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={imageCompareView(options).label}
      data-orientation={props.orientation === 'vertical' ? 'vertical' : 'horizontal'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['image-compare', props.class]}
    >
      <div class="image-compare-stage" style={{ '--image-compare-position': `${initial.position}%` }}>
        <img class="image-compare-after" src={initial.after.src} alt={initial.after.alt} />
        <div class="image-compare-before-layer">
          <img class="image-compare-before" src={initial.before.src} alt={initial.before.alt} />
        </div>
        {initial.before.badge && <span class="image-compare-badge image-compare-badge-before" aria-hidden="true">{initial.before.badge}</span>}
        {initial.after.badge && <span class="image-compare-badge image-compare-badge-after" aria-hidden="true">{initial.after.badge}</span>}
        <div class="image-compare-divider" aria-hidden="true"><span class="image-compare-handle" /></div>
        <input
          class="image-compare-range"
          type="range"
          min="0"
          max="100"
          step={initial.step}
          value={initial.position}
          name={initial.name}
          disabled={initial.disabled}
          aria-readonly={initial.readOnly ? 'true' : undefined}
          aria-orientation={initial.orientation}
          aria-label={initial.sliderLabel}
          aria-valuetext={initial.valueText}
        />
      </div>
    </section>
  )
}
