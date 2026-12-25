import { createIconElement, iconSvgAttributes, renderIconSvg } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

/**
 * Mount or update a namespaced SVG icon inside an Angular host element (e.g. from an `effect()`
 * or `viewChild` ref) without `DomSanitizer` or `innerHTML`.
 */
export function mountUmIcon(
  host: HTMLElement,
  icon: IconDefinition,
  options: IconRenderOptions = {},
): () => void {
  host.replaceChildren(createIconElement(icon, options, host.ownerDocument))
  return () => { host.replaceChildren() }
}

export { iconSvgAttributes, renderIconSvg }
