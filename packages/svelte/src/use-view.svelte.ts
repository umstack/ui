import { onMount, untrack } from 'svelte'
import { firstView } from '@umstack/core'
import type { View } from '@umstack/core'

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
export function useView<Options>(
  readRoot: () => HTMLElement,
  readOptions: () => Options,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = options => firstView(Controller, options),
): View {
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
