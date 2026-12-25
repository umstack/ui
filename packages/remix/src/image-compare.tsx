import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ImageCompareController, imageCompareView } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ImageCompare(handle: Handle<ImageCompareProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: ImageCompareController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ImageCompareController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initialProps = options()
  const initial = imageCompareView(initialProps)

  return () => {
    const { id, disabled, readOnly, class: className, mix } = handle.props
    const view = imageCompareView(options())
    handle.queueTask(() => controller?.sync())
    return (
      <section
        id={id}
        class={cls('image-compare', className)}
        aria-label={view.label}
        data-orientation={view.orientation}
        data-disabled={disabled ? 'true' : undefined}
        data-readonly={readOnly ? 'true' : undefined}
        mix={[bind, mix]}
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
            defaultValue={initial.position}
            name={initialProps.name}
            disabled={initialProps.disabled}
            aria-readonly={initialProps.readOnly ? 'true' : undefined}
            aria-orientation={initial.orientation}
            aria-label={initial.sliderLabel}
            aria-valuetext={initial.valueText}
          />
        </div>
      </section>
    )
  }
}
