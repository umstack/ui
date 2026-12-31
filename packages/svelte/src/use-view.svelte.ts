import { onMount, untrack } from 'svelte'
import { firstView } from '@umstack/core'
import type { I18nContextValue, View } from '@umstack/core'
import { useI18n } from './i18n.svelte.js'

interface Controller {
  view: () => View
  connect: () => void
  disconnect: () => void
  sync: () => void
}

/**
 * Connects a core controller that owns the content of an element. The result is the first content, for `ViewContent`.
 * It stays the same, so Svelte never touches what the controller changes later.
 */
export function useView<Options extends { i18n?: I18nContextValue }>(
  readRoot: () => HTMLElement,
  readProps: () => Options,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = options => firstView(Controller, options),
): View {
  const contextI18n = useI18n(readRoot)
  const readOptions = () => {
    const props = readProps()
    return { ...props, i18n: props.i18n ?? contextI18n.current }
  }
  let controller: Controller | undefined
  onMount(() => {
    controller = new Controller(readRoot(), readOptions)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    readOptions()
    untrack(() => controller?.sync())
  })
  return untrack(() => createView(readOptions()))
}
