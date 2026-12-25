import { isHydrating } from 'solid-js'
import { Dynamic, isServer } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import type { View, ViewNode } from '@umstack/core'

const solidNodes = (nodes: readonly ViewNode[]): JSX.Element =>
  nodes.map(node => typeof node === 'string' ? node : <Dynamic component={node.tag} {...node.attributes}>{solidNodes(node.children)}</Dynamic>) as unknown as JSX.Element

/** The content of a core view on a server and while Solid hydrates. In other cases the core controller writes all of it. */
export function firstContent(createView: () => View): { attributes: View['attributes']; children: () => JSX.Element } {
  if (!isServer && !isHydrating()) return { attributes: {}, children: () => undefined }
  const view = createView()
  return { attributes: view.attributes, children: () => solidNodes(view.children) }
}
