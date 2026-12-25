import { createIconElement } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface SolidIconProps extends IconRenderOptions {
  readonly icon: IconDefinition
  readonly class?: string
}

/**
 * Solid component returning a real `SVGSVGElement` directly, requiring no extra runtime transform.
 */
export function UmIcon(props: SolidIconProps): SVGSVGElement {
  return createIconElement(props.icon, {
    size: props.size,
    strokeWidth: props.strokeWidth,
    label: props.label,
    className: props.className ?? props.class,
    mirrorRtl: props.mirrorRtl,
  })
}
