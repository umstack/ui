import '@umstack/core/css/tabs'
import { cls } from './cls.js'
import { inlineArrowStep } from '@umstack/core'
import type { TabsVariant, SemanticColor, Size, Radius } from '@umstack/core'
import {
  createContext,
  useContext,
  useId,
  useMemo,
  useState,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
  type ReactNode,
  type Ref,
} from 'react'
import { useMergedRef } from './merge-refs.js'

interface TabsContextValue {
  baseId: string
  selectedKey: string | undefined
  tabStopKey: string | undefined
  selectTab: (key: string) => void
  registerTab: (key: string, el: HTMLButtonElement) => void
  unregisterTab: (key: string) => void
  cursorRef: Ref<HTMLSpanElement>
  variant?: TabsVariant
}

const TabsContext = createContext<TabsContextValue | null>(null)

export interface TabsProps {
  id?: string
  variant?: TabsVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  selectedKey?: string
  defaultSelectedKey?: string
  onSelectionChange?: (key: string) => void
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Tabs({
  id,
  variant,
  color,
  size,
  radius,
  fullWidth,
  selectedKey: controlledKey,
  defaultSelectedKey,
  onSelectionChange,
  className,
  children,
  ref,
}: TabsProps) {
  const generatedId = useId()
  const baseId = id ?? `tabs-${generatedId}`
  const [internalKey, setInternalKey] = useState<string | undefined>(defaultSelectedKey)
  const [enabledKeys, setEnabledKeys] = useState<string[]>()
  const isControlled = controlledKey !== undefined
  const requestedKey = controlledKey ?? internalKey
  const firstEnabledKey = enabledKeys?.[0]
  const selectedKey = !enabledKeys || (requestedKey !== undefined && enabledKeys.includes(requestedKey))
    ? requestedKey
    : isControlled ? undefined : firstEnabledKey
  const tabStopKey = selectedKey ?? firstEnabledKey

  const tabsRef = useRef<Map<string, HTMLButtonElement>>(new Map())
  const cursorRef = useRef<HTMLSpanElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const sync = () => {
      const keys = Array.from(root.querySelectorAll<HTMLButtonElement>('button.tab[data-key]:not(:disabled)'))
        .filter(tab => tab.closest('.tabs') === root)
        .map(tab => tab.dataset.key!)
      setEnabledKeys(previous => previous?.length === keys.length && previous.every((key, index) => key === keys[index])
        ? previous : keys)
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'data-key'] })
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!isControlled && selectedKey !== internalKey) setInternalKey(selectedKey)
  }, [internalKey, isControlled, selectedKey])

  const selectTab = useCallback(
    (key: string) => {
      if (!isControlled) setInternalKey(key)
      onSelectionChange?.(key)
    },
    [isControlled, onSelectionChange],
  )

  const registerTab = useCallback((key: string, el: HTMLButtonElement) => {
    tabsRef.current.set(key, el)
  }, [])

  const unregisterTab = useCallback((key: string) => {
    tabsRef.current.delete(key)
  }, [])

  // Keep the cursor behind the selected tab, also after tabs change or resize.
  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor) return
    const tab = selectedKey === undefined ? undefined : tabsRef.current.get(selectedKey)
    if (!tab) {
      delete cursor.dataset.animated
      return
    }
    const place = () => {
      // rtl: offsetLeft is physical, so the cursor's `left` is right in both directions.
      cursor.style.left = `${tab.offsetLeft}px`
      cursor.style.top = `${tab.offsetTop}px`
      cursor.style.width = `${tab.offsetWidth}px`
      cursor.style.height = `${tab.offsetHeight}px`
      cursor.dataset.animated = 'true'
    }
    place()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(place)
    for (const registered of tabsRef.current.values()) observer.observe(registered)
    return () => observer.disconnect()
  }, [enabledKeys, selectedKey, variant])

  const contextValue = useMemo<TabsContextValue>(
    () => ({ baseId, selectedKey, tabStopKey, selectTab, registerTab, unregisterTab, cursorRef, variant }),
    [baseId, selectedKey, tabStopKey, selectTab, registerTab, unregisterTab, variant],
  )

  const setRootRef = useMergedRef(rootRef, ref)

  return (
    <TabsContext value={contextValue}>
      <div
        id={id}
        ref={setRootRef}
        className={cls('tabs', className)}
        data-variant={variant}
        data-color={color}
        data-size={size}
        data-radius={radius}
        {...(fullWidth ? { 'data-full-width': '' } : {})}
      >
        {children}
      </div>
    </TabsContext>
  )
}

export interface TabListProps {
  ariaLabel?: string
  className?: string
  children?: ReactNode
}

export function TabList({ ariaLabel, className, children }: TabListProps) {
  const ctx = useContext(TabsContext)

  return (
    <div className={cls('tabs-list', className)} role="tablist" aria-label={ariaLabel}>
      {ctx && ctx.variant !== 'underlined' && <span className="tab-cursor" aria-hidden="true" ref={ctx.cursorRef} />}
      {children}
    </div>
  )
}

export interface TabProps {
  id: string
  disabled?: boolean
  className?: string
  children?: ReactNode
}

export function Tab({ id, disabled, className, children }: TabProps) {
  const ctx = useContext(TabsContext)
  const isSelected = !disabled && ctx?.selectedKey === id
  const btnRef = useRef<HTMLButtonElement>(null)
  const registerTab = ctx?.registerTab
  const unregisterTab = ctx?.unregisterTab

  useEffect(() => {
    if (btnRef.current) registerTab?.(id, btnRef.current)
    return () => unregisterTab?.(id)
  }, [id, registerTab, unregisterTab])

  const handleClick = () => {
    if (!disabled) ctx?.selectTab(id)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = inlineArrowStep(e.key, e.currentTarget)
    if (!step && e.key !== 'Home' && e.key !== 'End') return
    const tablist = btnRef.current?.closest('[role="tablist"]')
    if (!tablist) return
    const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('button.tab[data-key]:not(:disabled)'))
      .filter(tab => tab.closest('[role="tablist"]') === tablist)
    const currentIndex = tabs.indexOf(btnRef.current!)
    if (currentIndex < 0) return

    let newIndex: number | undefined
    if (step) newIndex = (currentIndex + step + tabs.length) % tabs.length
    else if (e.key === 'Home') newIndex = 0
    else if (e.key === 'End') newIndex = tabs.length - 1

    if (newIndex !== undefined) {
      e.preventDefault()
      const newTab = tabs[newIndex]
      if (!newTab) return
      newTab.focus()
      const key = newTab.dataset.key
      if (key) ctx?.selectTab(key)
    }
  }

  const encodedKey = encodeURIComponent(id)
  const tabId = ctx ? `${ctx.baseId}-tab-${encodedKey}` : `tab-${encodedKey}`
  const panelId = ctx ? `${ctx.baseId}-panel-${encodedKey}` : `panel-${encodedKey}`

  return (
    <button
      type="button"
      ref={btnRef}
      className={cls('tab', className)}
      role="tab"
      id={tabId}
      aria-selected={isSelected}
      aria-controls={panelId}
      data-key={id}
      data-selected={isSelected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      disabled={disabled}
      tabIndex={!disabled && ctx?.tabStopKey === id ? 0 : -1}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </button>
  )
}

export interface TabPanelProps {
  id: string
  className?: string
  children?: ReactNode
}

export function TabPanel({ id, className, children }: TabPanelProps) {
  const ctx = useContext(TabsContext)
  const isHidden = ctx?.selectedKey !== id
  const encodedKey = encodeURIComponent(id)
  const tabId = ctx ? `${ctx.baseId}-tab-${encodedKey}` : `tab-${encodedKey}`
  const panelId = ctx ? `${ctx.baseId}-panel-${encodedKey}` : `panel-${encodedKey}`

  return (
    <div
      className={cls('tab-panel', className)}
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      hidden={isHidden}
      data-key={id}
      data-hidden={isHidden ? 'true' : undefined}
    >
      {children}
    </div>
  )
}
