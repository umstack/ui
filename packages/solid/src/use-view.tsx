import { createEffect, isHydrating, merge, onSettled, untrack } from 'solid-js'
import { Dynamic, isServer } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { firstView } from '@umstack/core'
import type { I18nContextValue, View, ViewNode } from '@umstack/core'
import { useI18n } from './i18n.js'

interface Controller {
  view: () => View
  connect: () => void
  disconnect: () => void
  sync: () => void
}

const solidNodes = (nodes: readonly ViewNode[]): JSX.Element =>
  nodes.map(node => typeof node === 'string' ? node : <Dynamic component={node.tag} {...node.attributes}>{solidNodes(node.children)}</Dynamic>) as unknown as JSX.Element

/**
 * Connects a core controller that owns the content of an element. Solid writes that content only on a server and while it
 * hydrates. In other cases the controller writes all of it. `track` reads the props that change the content.
 */
export function useView<Options extends { i18n?: I18nContextValue }, Root extends HTMLElement>(
  props: Options & { ref?: (element: Root) => void },
  track: () => unknown,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = options => firstView(Controller, options),
): { attributes: View['attributes']; children: () => JSX.Element; ref: (element: Root) => void } {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } }) as Options
  let root!: Root
  let controller: Controller | undefined
  const first = isServer || isHydrating() ? untrack(() => createView(options)) : undefined
  onSettled(() => {
    const current = controller = new Controller(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(() => [track(), options.i18n], () => { untrack(() => controller?.sync()) })

  return {
    attributes: first?.attributes ?? {},
    children: () => first && solidNodes(first.children),
    ref(element) {
      root = element
      untrack(() => props.ref?.(element))
    },
  }
}
