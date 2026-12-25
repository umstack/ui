import { createIconElement, iconSvgAttributes, renderIconSvg } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface SvelteIconParams extends IconRenderOptions {
  readonly icon: IconDefinition
}

/**
 * Svelte attachment: `<span {@attach umIcon({ icon: iconCheck, size: 20 })}></span>`. Svelte runs it
 * again when a value in the call changes. Builds the SVG without `innerHTML`.
 */
export function umIcon(params: SvelteIconParams): (node: HTMLElement) => () => void {
  return (node) => {
    node.replaceChildren(createIconElement(params.icon, params, node.ownerDocument))
    return () => { node.replaceChildren() }
  }
}

export { iconSvgAttributes, renderIconSvg }
