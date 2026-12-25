import { createIconElement, renderIconSvg } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface SolidIconProps extends IconRenderOptions {
  readonly icon: IconDefinition
  readonly class?: string
}

/** What Solid's server renderer takes as finished markup. The symbol is in the global registry. */
interface SolidServerNode {
  readonly t: string
  readonly $: symbol
}

/**
 * Solid component without a build step or a runtime import. It returns a function, which Solid runs
 * again when a prop changes. On the server it gives the same icon as markup. Solid's JSX types accept
 * an element and not a function, so the declared result is the element.
 */
export function UmIcon(props: SolidIconProps): Element {
  const render = () => {
    const options: IconRenderOptions = {
      size: props.size,
      strokeWidth: props.strokeWidth,
      label: props.label,
      className: props.className ?? props.class,
      mirrorRtl: props.mirrorRtl,
    }
    if (typeof document !== 'undefined') return createIconElement(props.icon, options)
    const markup: SolidServerNode = { t: renderIconSvg(props.icon, options), $: Symbol.for('solid.ssrNode') }
    return markup as unknown as Element
  }
  return render as unknown as Element
}
