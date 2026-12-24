import { CollectionController } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { mergeRefs, useMergedRef } from './merge-refs.js'

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export interface CollectionContextValue {
  fromKeyRef: RefObject<boolean>
  suppressClickRef: RefObject<boolean>
  isDisabled: (key: string) => boolean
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
  options: CollectionOptions,
  children: ReactNode,
  ref: Ref<HTMLDivElement> | undefined,
) {
  const rootRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<CollectionController | null>(null)
  const optionsRef = useRef(options)
  optionsRef.current = options
  // The controller outlives a render, so its callbacks must read the latest props.
  const update = useCallback(() => {
    controllerRef.current?.update({
      ...optionsRef.current,
      onSelectionChange: keys => optionsRef.current.onSelectionChange?.(keys),
      onAction: key => optionsRef.current.onAction?.(key),
      onClose: reason => optionsRef.current.onClose?.(reason),
    })
  }, [])
  const fromKeyRef = useRef(false)
  const suppressClickRef = useRef(false)

  const contextValue = useMemo<CollectionContextValue>(
    () => ({
      fromKeyRef,
      suppressClickRef,
      isDisabled: (key: string) => Boolean(controllerRef.current?.state.isDisabled(key)),
    }),
    [],
  )

  useIsomorphicLayoutEffect(() => {
    const node = rootRef.current
    if (!node) return
    controllerRef.current = new CollectionController(node, kind)
    update()
    const observer = new MutationObserver(update)
    observer.observe(node, MUTATION_OPTIONS)
    return () => {
      observer.disconnect()
      controllerRef.current = null
    }
  }, [kind, update])

  const {
    selectionMode,
    selectedKeys,
    defaultSelectedKeys,
    disabledKeys,
    disabled,
    disallowEmptySelection,
    orientation,
    loop,
    closeOnSelect,
  } = options

  useIsomorphicLayoutEffect(() => {
    update()
  }, [
    update,
    children,
    selectionMode,
    selectedKeys,
    defaultSelectedKeys,
    disabledKeys,
    disabled,
    disallowEmptySelection,
    orientation,
    loop,
    closeOnSelect,
  ])

  const handleClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) return
    controllerRef.current?.click(event.nativeEvent)
  }, [])

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    fromKeyRef.current = true
    try {
      controllerRef.current?.keydown(event.nativeEvent)
    } finally {
      fromKeyRef.current = false
    }
  }, [])

  const handleFocus = useCallback((event: FocusEvent<HTMLDivElement>) => {
    controllerRef.current?.focusIn(event.nativeEvent)
  }, [])

  const handleBlur = useCallback((event: FocusEvent<HTMLDivElement>) => {
    controllerRef.current?.focusOut(event.nativeEvent)
  }, [])

  const setRootRef = useMergedRef(rootRef, ref)

  return {
    contextValue,
    rootProps: {
      ref: setRootRef,
      'data-collection': kind,
      onClick: handleClick,
      onKeyDown: handleKeyDown,
      onFocus: handleFocus,
      onBlur: handleBlur,
    },
  }
}

export function useCollectionItem(
  ref: Ref<HTMLDivElement> | undefined,
  onAction: ((key: string) => void) | undefined,
  hasOnClick: boolean,
) {
  const ctx = useContext(CollectionContext)
  const itemRef = useRef<HTMLDivElement>(null)
  const callbacksRef = useRef({ onAction, hasOnClick })
  callbacksRef.current = { onAction, hasOnClick }

  const needsListener = Boolean(ctx && (onAction || hasOnClick))

  useEffect(() => {
    if (!ctx || !needsListener) return
    const node = itemRef.current
    if (!node) return
    const handleCollectionAction = (event: Event) => {
      const key = (event as CustomEvent<{ key: string }>).detail.key
      callbacksRef.current.onAction?.(key)
      if (ctx.fromKeyRef.current && callbacksRef.current.hasOnClick) {
        ctx.suppressClickRef.current = true
        try {
          node.click()
        } finally {
          ctx.suppressClickRef.current = false
        }
      }
    }
    node.addEventListener('collectionaction', handleCollectionAction)
    return () => node.removeEventListener('collectionaction', handleCollectionAction)
  }, [ctx, needsListener])

  const setItemRef = useMemo(
    () => (ctx ? (ref ? mergeRefs(itemRef, ref) : itemRef) : ref),
    [ctx, ref],
  )

  return { ctx, setItemRef }
}
