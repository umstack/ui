import '@umstack/core/css/tab-bar'
import {
  buildTabBarView,
  cls,
  computeTabBarOverflow,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarOverflowSplit,
  type TabBarReorderEvent,
} from '@umstack/core'
import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useMergedRef } from './merge-refs.js'

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

export interface TabBarProps extends TabBarOptions, Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'children' | 'defaultValue'> {
  ref?: Ref<HTMLElement>
}

export function TabBar(props: TabBarProps) {
  const {
    items,
    label = 'Tabs',
    value,
    defaultValue,
    overflow = 'more',
    maxVisible,
    closable,
    addable,
    reorderable,
    labels,
    onSelect,
    onClose,
    onAdd,
    onReorder,
    className,
    ref,
    'aria-label': ariaLabel,
    ...rest
  } = props

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(defaultValue)
  const [menuOpen, setMenuOpen] = useState(false)
  const [measuredSplit, setMeasuredSplit] = useState<TabBarOverflowSplit | undefined>(undefined)

  const activeValue = resolveTabBarValue(items, value, internalValue)
  const fallbackSplit = computeTabBarOverflow(items.length, { overflow, maxVisible })
  const split = measuredSplit && measuredSplit.visibleIndices.length + measuredSplit.overflowIndices.length === items.length
    ? measuredSplit
    : fallbackSplit
  const view = buildTabBarView({ items, label, value, defaultValue, overflow, maxVisible, closable, addable, reorderable, labels }, activeValue, split)

  const rootRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<TabBarController | null>(null)
  const latestRef = useRef({ items, label, value, defaultValue, overflow, maxVisible, closable, addable, reorderable, labels, onSelect, onClose, onAdd, onReorder, isControlled, activeValue })
  latestRef.current = { items, label, value, defaultValue, overflow, maxVisible, closable, addable, reorderable, labels, onSelect, onClose, onAdd, onReorder, isControlled, activeValue }

  const handleSelect = (item: TabBarItem, event?: Event) => {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (!latestRef.current.isControlled) setInternalValue(item.value)
    controllerRef.current?.setMenuOpen(false, false)
    setMenuOpen(false)
    latestRef.current.onSelect?.(item.value, item, event)
  }

  const handleClose = (item: TabBarItem) => {
    if (!latestRef.current.isControlled) {
      setInternalValue(nextTabAfterClose(latestRef.current.items, item.value, latestRef.current.activeValue))
    }
    latestRef.current.onClose?.(item.value, item)
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const item = latestRef.current.items[fromIndex]
    if (!item) return
    latestRef.current.onReorder?.({ value: item.value, fromIndex, toIndex })
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const controller = new TabBarController({
      root,
      getOptions: () => latestRef.current,
      onOverflowChange: setMeasuredSplit,
      onMenuOpenChange: setMenuOpen,
      requestSelect: handleSelect,
      requestClose: handleClose,
      requestReorder: handleReorder,
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [view.isLinkNav])

  useEffect(() => {
    controllerRef.current?.measure()
  }, [items, overflow, maxVisible])

  const effectiveLabel = ariaLabel ?? label
  const body = (
    <>
      <div
        className="tab-bar-list"
        role={view.isLinkNav ? undefined : 'tablist'}
        aria-label={view.isLinkNav ? undefined : effectiveLabel}
      >
        {view.visible.map(entry => (
          <div
            key={entry.item.value}
            className="tab-bar-entry"
            data-value={entry.item.value}
            data-index={entry.index}
            data-active={entry.active ? 'true' : undefined}
            draggable={reorderable && !entry.disabled ? true : undefined}
          >
            {entry.item.href !== undefined ? (
              <a
                className="tab-bar-tab"
                href={entry.href}
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-current={entry.active ? 'page' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                tabIndex={entry.disabled ? -1 : undefined}
                onClick={event => handleSelect(entry.item, event.nativeEvent)}
              >
                {entry.item.label}
                {entry.item.badge !== undefined && entry.item.badge !== '' && (
                  <span className="tab-bar-badge">{entry.item.badge}</span>
                )}
              </a>
            ) : (
              <button
                type="button"
                role="tab"
                className="tab-bar-tab"
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-selected={entry.active}
                aria-disabled={entry.disabled ? 'true' : undefined}
                disabled={entry.disabled}
                tabIndex={entry.active ? 0 : -1}
                onClick={event => handleSelect(entry.item, event.nativeEvent)}
              >
                {entry.item.label}
                {entry.item.badge !== undefined && entry.item.badge !== '' && (
                  <span className="tab-bar-badge">{entry.item.badge}</span>
                )}
              </button>
            )}
            {entry.closable && (
              <button
                type="button"
                className="tab-bar-close"
                aria-label={view.labels.close(entry.item.label)}
                onClick={event => {
                  event.stopPropagation()
                  handleClose(entry.item)
                  controllerRef.current?.announceClose(entry.item)
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>

      {view.overflow.length > 0 && (
        <div className="tab-bar-more">
          <button
            type="button"
            className="tab-bar-more-trigger"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            data-has-active={view.overflowHasActive ? 'true' : undefined}
            onClick={() => {
              const next = !menuOpen
              controllerRef.current?.setMenuOpen(next, false)
              setMenuOpen(next)
              if (next) queueMicrotask(() => controllerRef.current?.focusMenuItem(0))
            }}
          >
            {view.labels.moreCount(view.overflow.length)}
          </button>
          <div className="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
            {view.overflow.map(entry => (
              <div key={entry.item.value} className="tab-bar-more-row">
                {entry.item.href !== undefined ? (
                  <a
                    role="menuitem"
                    className="tab-bar-more-item"
                    href={entry.href}
                    data-value={entry.item.value}
                    data-active={entry.active ? 'true' : undefined}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-current={entry.active ? 'page' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    tabIndex={-1}
                    onClick={event => handleSelect(entry.item, event.nativeEvent)}
                  >
                    {entry.item.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className="tab-bar-more-item"
                    data-value={entry.item.value}
                    data-active={entry.active ? 'true' : undefined}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    disabled={entry.disabled}
                    tabIndex={-1}
                    onClick={event => handleSelect(entry.item, event.nativeEvent)}
                  >
                    {entry.item.label}
                  </button>
                )}
                {entry.closable && (
                  <button
                    type="button"
                    className="tab-bar-close"
                    aria-label={view.labels.close(entry.item.label)}
                    onClick={event => {
                      event.stopPropagation()
                      handleClose(entry.item)
                      controllerRef.current?.announceClose(entry.item)
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {addable && (
        <button type="button" className="tab-bar-add" aria-label={view.labels.add} onClick={() => onAdd?.()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      )}
    </>
  )

  if (view.isLinkNav) {
    return (
      <nav
        {...rest}
        ref={mergedRef}
        className={cls('tab-bar', className)}
        aria-label={effectiveLabel}
        data-overflow={overflow}
      >
        {body}
      </nav>
    )
  }

  return (
    <div
      {...rest}
      ref={mergedRef as Ref<HTMLDivElement>}
      className={cls('tab-bar', className)}
      data-overflow={overflow}
    >
      {body}
    </div>
  )
}
