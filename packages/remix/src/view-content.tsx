import type { Handle, RemixNode } from '@remix-run/component'
import { createElement } from '@remix-run/component'
import type { ViewNode } from '@umstack/core'

const remixNodes = (nodes: readonly ViewNode[]): RemixNode[] => nodes.map(node =>
  typeof node === 'string' ? node : createElement(node.tag, node.attributes, ...remixNodes(node.children)))

/** The first content of a core view. It always renders the same nodes, so Remix never touches what the controller changes later. */
export function ViewContent(handle: Handle<{ nodes: readonly ViewNode[] }>) {
  const content = remixNodes(handle.props.nodes)
  return () => content
}
