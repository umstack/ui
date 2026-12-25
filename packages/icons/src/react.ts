import { createElement, type ReactElement } from 'react'
import { iconReactAttributes } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

export interface ReactIconProps extends IconRenderOptions {
  readonly icon: IconDefinition
}

export function UmIcon({ icon, size, strokeWidth, label, className, mirrorRtl }: ReactIconProps): ReactElement {
  return createElement(
    'svg',
    iconReactAttributes(icon, { size, strokeWidth, label, className, mirrorRtl }),
    ...icon.nodes.map((node, index) => createElement(node.tag, { key: index, ...node.attrs })),
  )
}
