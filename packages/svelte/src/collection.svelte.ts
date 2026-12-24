import { CollectionController } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import { getContext, setContext, untrack } from 'svelte'
import type { Attachment } from 'svelte/attachments'

export interface CollectionContext {
  fromKey: boolean
  suppressClick: boolean
  isDisabled: (key: string) => boolean
  /** Ask for one synchronization after the current flush, however many items ask. */
  invalidate: () => void
}

export const collectionContextKey = Symbol('um-collection')

const MUTATION_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-key', 'data-item-disabled', 'data-selected-prop', 'data-text-value'],
}

export function sameKeyList(a: readonly string[], b: readonly string[] | undefined): boolean {
  if (!b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export function createCollection(
  kind: 'listbox' | 'menu',
  readOptions: () => CollectionOptions,
) {
  let controller: CollectionController | undefined
  let revision = $state(0)

  const ctx: CollectionContext = {
    fromKey: false,
    suppressClick: false,
    isDisabled: (key: string) => Boolean(controller?.state.isDisabled(key)),
    invalidate: () => untrack(() => { revision += 1 }),
  }

  setContext<CollectionContext>(collectionContextKey, ctx)

  const attachRoot: Attachment<HTMLElement> = (node) => {
    controller = new CollectionController(node, kind)
    controller.update(untrack(readOptions))
    const observer = new MutationObserver(() => {
      if (controller) controller.update(untrack(readOptions))
    })
    observer.observe(node, MUTATION_OPTIONS)
    return () => {
      observer.disconnect()
      controller = undefined
    }
  }

  $effect(() => {
    revision
    const opts = readOptions()
    untrack(() => {
      controller?.update(opts)
    })
  })

  function focus(options?: FocusOptions) {
    controller?.focus(undefined, options)
  }

  function onclick(event: MouseEvent) {
    if (ctx.suppressClick) return
    controller?.click(event)
  }

  function onkeydown(event: KeyboardEvent) {
    ctx.fromKey = true
    try {
      controller?.keydown(event)
    } finally {
      ctx.fromKey = false
    }
  }

  function onfocusin(event: FocusEvent) {
    controller?.focusIn(event)
  }

  function onfocusout(event: FocusEvent) {
    controller?.focusOut(event)
  }

  return {
    attachRoot,
    focus,
    onclick,
    onkeydown,
    onfocusin,
    onfocusout,
  }
}

export function getCollectionContext(): CollectionContext | undefined {
  return getContext<CollectionContext | undefined>(collectionContextKey)
}

export function createCollectionItemAttachment(
  ctx: CollectionContext | undefined,
  getHandlers: () => { onAction?: (key: string) => void; hasClick: boolean },
): Attachment<HTMLElement> {
  return (node) => {
    if (!ctx) return
    const handleCollectionAction = (event: Event) => {
      const key = (event as CustomEvent<{ key: string }>).detail.key
      const { onAction, hasClick } = getHandlers()
      onAction?.(key)
      if (ctx.fromKey && hasClick) {
        ctx.suppressClick = true
        try {
          node.click()
        } finally {
          ctx.suppressClick = false
        }
      }
    }
    node.addEventListener('collectionaction', handleCollectionAction)
    ctx.invalidate()
    return () => {
      node.removeEventListener('collectionaction', handleCollectionAction)
      ctx.invalidate()
    }
  }
}
