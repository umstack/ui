import { CollectionController } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import {
  getCurrentInstance,
  inject,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  shallowRef,
  watchEffect,
  type InjectionKey,
  type Ref,
} from 'vue'

export interface CollectionContextValue {
  fromKey: boolean
  suppressClick: boolean
  isDisabled: (key: string) => boolean
  /** Ask for one synchronization after the current flush, however many items ask. */
  invalidate: () => void
}

export const collectionContextKey: InjectionKey<CollectionContextValue> = Symbol('um-collection')

const MUTATION_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-key', 'data-item-disabled', 'data-selected-prop', 'data-text-value'],
}

export function useCollection(
  kind: 'listbox' | 'menu',
  rootRef: Ref<HTMLDivElement | null>,
  readOptions: () => CollectionOptions,
) {
  let controller: CollectionController | null = null
  let observer: MutationObserver | null = null
  const revision = shallowRef(0)

  const sync = () => {
    if (!controller) return
    controller.update(readOptions())
  }

  const ctx: CollectionContextValue = {
    fromKey: false,
    suppressClick: false,
    isDisabled: (key: string) => Boolean(controller?.state.isDisabled(key)),
    invalidate: () => { revision.value += 1 },
  }

  provide(collectionContextKey, ctx)

  watchEffect(() => {
    revision.value
    const opts = readOptions()
    if (controller) controller.update(opts)
  }, { flush: 'post' })

  onMounted(() => {
    const node = rootRef.value
    if (!node) return
    controller = new CollectionController(node, kind)
    sync()
    observer = new MutationObserver(sync)
    observer.observe(node, MUTATION_OPTIONS)
  })

  onUnmounted(() => {
    observer?.disconnect()
    observer = null
    controller = null
  })

  function focus(options?: FocusOptions) {
    controller?.focus(undefined, options)
  }

  function onClick(event: MouseEvent) {
    if (ctx.suppressClick) return
    controller?.click(event)
  }

  function onKeydown(event: KeyboardEvent) {
    ctx.fromKey = true
    try {
      controller?.keydown(event)
    } finally {
      ctx.fromKey = false
    }
  }

  function onFocusin(event: FocusEvent) {
    controller?.focusIn(event)
  }

  function onFocusout(event: FocusEvent) {
    controller?.focusOut(event)
  }

  return {
    focus,
    onClick,
    onKeydown,
    onFocusin,
    onFocusout,
  }
}

export function useCollectionItem(
  itemRef: Ref<HTMLDivElement | null>,
  onAction: (key: string) => void,
) {
  const ctx = inject(collectionContextKey, null)
  const instance = getCurrentInstance()
  let cleanupListener = () => {}

  onMounted(() => {
    if (!ctx) return
    const node = itemRef.value
    if (!node) return
    const handleCollectionAction = (event: Event) => {
      const key = (event as CustomEvent<{ key: string }>).detail.key
      onAction(key)
      const vnodeProps = instance?.vnode.props
      if (ctx.fromKey && (vnodeProps?.onClick || vnodeProps?.onClickOnce)) {
        ctx.suppressClick = true
        try {
          node.click()
        } finally {
          ctx.suppressClick = false
        }
      }
    }
    node.addEventListener('collectionaction', handleCollectionAction)
    cleanupListener = () => node.removeEventListener('collectionaction', handleCollectionAction)
    ctx.invalidate()
  })

  onUpdated(() => {
    ctx?.invalidate()
  })

  onUnmounted(() => {
    cleanupListener()
    ctx?.invalidate()
  })

  return ctx
}
