import { h, onBeforeUnmount, onMounted, watch } from 'vue'
import type { VNode } from 'vue'
import type { I18nContextValue, View, ViewNode } from '@umstack/core'
import { useI18n } from './i18n.js'

interface Controller {
  connect: () => void
  disconnect: () => void
  sync: () => void
}

const vueNodes = (nodes: readonly ViewNode[]): (VNode | string)[] =>
  nodes.map(node => typeof node === 'string' ? node : h(node.tag, node.attributes, vueNodes(node.children)))

/** The content that Vue writes. Its input never changes, so Vue never touches what the controller changes later. */
export const ViewContent = ({ nodes }: { nodes: readonly ViewNode[] }) => vueNodes(nodes)
ViewContent.props = ['nodes']

/** Connects a core controller that owns the content of an element. Vue writes only the first content. */
export function useView<Props extends { i18n?: I18nContextValue }, Options extends object>(
  props: Props,
  events: Partial<Options>,
  createView: (options: Options) => View,
  Controller: new (root: HTMLElement, readOptions: () => Options) => Controller,
) {
  const contextI18n = useI18n()
  const readOptions = () => ({ ...props, i18n: props.i18n ?? contextI18n.value, ...events }) as unknown as Options
  let root: HTMLElement
  const view = createView(readOptions())
  let controller: Controller | undefined

  onMounted(() => {
    controller = new Controller(root, readOptions)
    controller.connect()
  })
  watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
  onBeforeUnmount(() => controller?.disconnect())
  return { view, setRoot(element: unknown) { if (element) root = element as HTMLElement } }
}
