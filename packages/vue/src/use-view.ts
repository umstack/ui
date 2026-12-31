import { h, inject, onBeforeUnmount, onMounted, ssrContextKey, watch } from 'vue'
import type { VNode } from 'vue'
import { firstView } from '@umstack/core'
import type { View, ViewNode } from '@umstack/core'

interface Controller {
  view: () => View
  connect: () => void
  disconnect: () => void
  sync: () => void
}

interface Binding {
  /** What a server writes. Missing in a browser. */
  first: View | undefined
  setRoot: (element: unknown) => void
}

const vueNodes = (nodes: readonly ViewNode[]): (VNode | string)[] =>
  nodes.map(node => typeof node === 'string' ? node : h(node.tag, node.attributes, vueNodes(node.children)))

/**
 * The element whose content a core controller owns. Vue writes that content only on a server. In a browser it knows
 * nothing about it, so it neither compares what the server sent, which can be in another time zone, nor touches what the
 * controller changes.
 */
export const ViewRoot = ({ binding: { first, setRoot }, tag = 'section' }: { binding: Binding; tag?: string }) =>
  first ? h(tag, first.attributes, vueNodes(first.children)) : h(tag, { ref: setRoot })
ViewRoot.props = ['binding', 'tag']

/** Connects a core controller to the element of `ViewRoot`. */
export function useView<Props extends object, Options extends object>(
  props: Props,
  events: Partial<Options>,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = options => firstView(Controller, options),
): Binding {
  const readOptions = () => ({ ...props, ...events }) as unknown as Options
  let root: HTMLElement
  let controller: Controller | undefined

  onMounted(() => {
    controller = new Controller(root, readOptions)
    controller.connect()
  })
  watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
  onBeforeUnmount(() => controller?.disconnect())
  return {
    first: inject(ssrContextKey, undefined) ? createView(readOptions()) : undefined,
    setRoot(element) { if (element) root = element as HTMLElement },
  }
}
