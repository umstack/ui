import type { Handle } from '@remix-run/component'
import { jsx } from '@remix-run/component/jsx-runtime'
import { iconSvgAttributes } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface RemixIconProps extends IconRenderOptions {
  readonly icon: IconDefinition
  readonly class?: string
}

/** Remix 3 icon component using `@remix-run/component` (no React). */
export function UmIcon(handle: Handle<RemixIconProps>) {
  return () => {
    const { icon, size, strokeWidth, label, className, class: classAttr, mirrorRtl } = handle.props
    const attrs = iconSvgAttributes(icon, {
      size,
      strokeWidth,
      label,
      className: className ?? classAttr,
      mirrorRtl,
    })
    return jsx('svg', {
      ...attrs,
      children: icon.nodes.map((node, index) => jsx(node.tag, { ...node.attrs }, String(index))),
    })
  }
}
