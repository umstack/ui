import { CollectionController } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import { createContext, createEffect, onSettled, untrack, useContext } from 'solid-js'
import type { JSX } from '@solidjs/web'

export interface CollectionContextValue {
  fromKey: () => boolean
  setSuppressClick: (value: boolean) => void
  isDisabled: (key: string) => boolean
  sync: () => void
}

export const CollectionContext = createContext<CollectionContextValue | null>(null)

const MUTATION_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-key', 'data-item-disabled', 'data-selected-prop', 'data-text-value'],
}

export function useCollection(
  kind: 'listbox' | 'menu',
  getOptions: () => CollectionOptions,
) {
  let root: HTMLDivElement | undefined
  let controller: CollectionController | undefined
  let fromKey = false
  let suppressClick = false

  // Callbacks read the latest props through untrack(getOptions) so swapping handlers works without remounting.
  const applyUpdate = (snapshot: CollectionOptions) => {
    controller?.update({
      ...snapshot,
      onSelectionChange: (keys) => untrack(getOptions).onSelectionChange?.(keys),
      onAction: (key) => untrack(getOptions).onAction?.(key),
      onClose: (reason) => untrack(getOptions).onClose?.(reason),
    })
  }

  const readSnapshot = (): CollectionOptions => {
    const opts = getOptions()
    return {
      selectionMode: opts.selectionMode,
      selectedKeys: opts.selectedKeys === undefined ? undefined : [...opts.selectedKeys],
      defaultSelectedKeys: opts.defaultSelectedKeys === undefined ? undefined : [...opts.defaultSelectedKeys],
      disabledKeys: opts.disabledKeys === undefined ? undefined : [...opts.disabledKeys],
      disabled: opts.disabled,
      disallowEmptySelection: opts.disallowEmptySelection,
      orientation: opts.orientation,
      loop: opts.loop,
      closeOnSelect: opts.closeOnSelect,
    }
  }

  const sync = () => {
    if (!controller) return
    applyUpdate(untrack(readSnapshot))
  }

  onSettled(() => {
    const node = root
    if (!node) return
    controller = new CollectionController(node, kind)
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(node, MUTATION_OPTIONS)
    const abort = new AbortController()
    node.addEventListener('focusin', (event) => controller?.focusIn(event), { signal: abort.signal })
    node.addEventListener('focusout', (event) => controller?.focusOut(event), { signal: abort.signal })
    return () => {
      abort.abort()
      observer.disconnect()
      controller = undefined
    }
  })

  createEffect(readSnapshot, (snapshot) => {
    if (!controller) return
    applyUpdate(snapshot)
  })

  const contextValue: CollectionContextValue = {
    fromKey: () => fromKey,
    setSuppressClick: (value) => { suppressClick = value },
    isDisabled: (key) => Boolean(controller?.state.isDisabled(key)),
    sync,
  }

  const onClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
    if (suppressClick) return
    controller?.click(event)
  }

  const onKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
    fromKey = true
    try {
      controller?.keydown(event)
    } finally {
      fromKey = false
    }
  }

  return {
    contextValue,
    setRoot: (node: HTMLDivElement) => { root = node },
    onClick,
    onKeyDown,
  }
}

export interface UseCollectionItemOptions {
  key: () => string
  disabled: () => boolean | undefined
  selected: () => boolean | undefined
  textValue: () => string | undefined
  onAction: () => ((key: string) => void) | undefined
  hasOnClick: () => boolean
}

export function useCollectionItem(options: UseCollectionItemOptions) {
  const ctx = useContext(CollectionContext)
  let itemEl: HTMLDivElement | undefined

  if (ctx) {
    onSettled(() => {
      const node = itemEl
      if (!node) return
      ctx.sync()
      const handleCollectionAction = (event: Event) => {
        const key = (event as CustomEvent<{ key: string }>).detail.key
        untrack(options.onAction)?.(key)
        if (ctx.fromKey() && untrack(options.hasOnClick)) {
          ctx.setSuppressClick(true)
          try {
            node.click()
          } finally {
            ctx.setSuppressClick(false)
          }
        }
      }
      node.addEventListener('collectionaction', handleCollectionAction)
      return () => {
        node.removeEventListener('collectionaction', handleCollectionAction)
        ctx.sync()
      }
    })

    createEffect(
      () => [options.key(), options.disabled(), options.selected(), options.textValue()] as const,
      () => {
        ctx.sync()
      },
    )
  }

  return {
    ctx,
    setItem: (node: HTMLDivElement) => { itemEl = node },
  }
}
