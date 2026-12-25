import { createIconElement, iconSvgAttributes, renderIconSvg } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface SvelteIconParams extends IconRenderOptions {
  readonly icon: IconDefinition
}

/**
 * Svelte action (`<span use:umIcon={{ icon: iconCheck, size: 20 }}>`) that mounts and updates
 * a namespaced SVG element without `innerHTML`.
 */
export function umIcon(node: HTMLElement, params: SvelteIconParams) {
  const render = (next: SvelteIconParams) => {
    node.replaceChildren(createIconElement(next.icon, next, node.ownerDocument))
  }
  render(params)
  return {
    update(next: SvelteIconParams) {
      render(next)
    },
    destroy() {
      node.replaceChildren()
    },
  }
}

export { iconSvgAttributes, renderIconSvg }
