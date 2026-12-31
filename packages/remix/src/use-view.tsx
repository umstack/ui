import type { Handle, RemixNode } from '@remix-run/component'
import { createElement, ref } from '@remix-run/component'
import { firstView } from '@umstack/core'
import type { I18nContextValue, View, ViewNode } from '@umstack/core'
import { useI18n } from './i18n.js'

interface Controller {
  view: () => View
  connect: () => void
  disconnect: () => void
  sync: () => void
}

const remixNodes = (nodes: readonly ViewNode[]): RemixNode[] => nodes.map(node =>
  typeof node === 'string' ? node : createElement(node.tag, node.attributes, ...remixNodes(node.children)))

/**
 * Connects a core controller that owns the content of an element. Remix writes that content only on a server. In a
 * browser it knows nothing about it, so it keeps the elements of the server, and the controller takes them over.
 * Call the result in each render.
 */
export function useView<Options extends { i18n?: I18nContextValue }>(
  handle: Handle<Options>,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = options => firstView(Controller, options),
) {
  const contextI18n = useI18n(handle)
  const readOptions = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const first = typeof document === 'undefined' ? createView(readOptions()) : undefined
  let controller: Controller | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new Controller(node, readOptions)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  const view = { attributes: first?.attributes, content: first && remixNodes(first.children), bind }
  return () => {
    handle.queueTask(() => controller?.sync())
    return view
  }
}
