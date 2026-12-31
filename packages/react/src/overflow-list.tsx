import '@umstack/core/css/overflow-list'
import { useI18n } from './i18n.js'
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type Ref } from 'react'
import {
  OverflowListController,
  cls,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowListOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels, OverflowListOptions } from '@umstack/core'

export interface OverflowListProps
  extends OverflowListOptions, Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
  ref?: Ref<HTMLDivElement>
}

export function OverflowList({
  items,
  label,
  gap,
  minVisible,
  maxVisible,
  collapseFrom = 'end',
  labels,
  onSelect,
  onOverflowChange,
  className,
  style,
  ref,
  ...rest
}: OverflowListProps) {
  const menuId = useId()
  const internalRef = useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)

  const latestProps = useRef<OverflowListOptions>({
    items, label, gap, minVisible, maxVisible, collapseFrom, labels, onSelect, onOverflowChange,
  })
  latestProps.current = {
    items, label, gap, minVisible, maxVisible, collapseFrom, labels, onSelect, onOverflowChange,
  }

  const initialVisible = maxVisible !== undefined && Number.isFinite(maxVisible)
    ? Math.min(Math.max(0, Math.floor(maxVisible)), items.length)
    : items.length
  const [state, setState] = useState({ visibleCount: initialVisible, menuOpen: false, activeMenuIndex: -1 })
  const controllerRef = useRef<OverflowListController | null>(null)

  useLayoutEffect(() => {
    const controller = new OverflowListController({
      getOptions: () => latestProps.current,
      onUpdate: next => setState(next),
    })
    controllerRef.current = controller
    if (internalRef.current) controller.connect(internalRef.current)
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useLayoutEffect(() => {
    controllerRef.current?.sync()
  }, [items, maxVisible, minVisible, gap, collapseFrom])

  const copy = overflowListLabels(labels, label, useI18n())
  const { visible, hidden } = partitionOverflowItems(items, state.visibleCount, collapseFrom)
  const visibleKeys = new Set(visible.map(item => item.key))
  const trackVars = overflowListStyle({ gap })
  const trackStyle = trackVars['--overflow-list-gap']
    ? ({ '--overflow-list-gap': trackVars['--overflow-list-gap'] } as CSSProperties)
    : undefined

  const triggerNode = (
    <li className="overflow-list-entry" hidden={hidden.length === 0}>
      <button
        type="button"
        className="overflow-list-trigger"
        hidden={hidden.length === 0}
        aria-haspopup="menu"
        aria-expanded={state.menuOpen}
        aria-controls={menuId}
        aria-label={formatOverflowCount(hidden.length, copy.overflowTriggerLabel)}
        onClick={() => controllerRef.current?.toggleMenu()}
        onKeyDown={event => controllerRef.current?.handleTriggerKeyDown(event.nativeEvent)}
      >
        {formatOverflowCount(hidden.length, copy.moreText)}
      </button>
    </li>
  )

  return (
    <div
      ref={mergedRef}
      {...rest}
      className={cls('overflow-list', className)}
      style={style}
    >
      <ul className="overflow-list-track" role="list" aria-label={copy.listLabel} style={trackStyle}>
        {collapseFrom === 'start' && triggerNode}
        {items.map(item => {
          const isVisible = visibleKeys.has(item.key)
          const isLink = Boolean(item.href && !item.disabled)
          return (
            <li
              key={item.key}
              className="overflow-list-entry"
              data-overflow-item={item.key}
              hidden={!isVisible}
            >
              {isLink ? (
                <a
                  className="overflow-list-item"
                  href={item.href}
                  onClick={() => controllerRef.current?.selectItem(item, false)}
                >
                  <span>{item.label}</span>
                  {item.badge && <span className="overflow-list-badge">{item.badge}</span>}
                </a>
              ) : (
                <button
                  type="button"
                  className="overflow-list-item"
                  disabled={item.disabled}
                  aria-disabled={item.disabled ? 'true' : undefined}
                  onClick={() => controllerRef.current?.selectItem(item, false)}
                >
                  <span>{item.label}</span>
                  {item.badge && <span className="overflow-list-badge">{item.badge}</span>}
                </button>
              )}
            </li>
          )
        })}
        {collapseFrom !== 'start' && triggerNode}
      </ul>
      <div
        id={menuId}
        className="overflow-list-menu"
        role="menu"
        aria-label={copy.overflowMenuLabel}
        hidden={!state.menuOpen || hidden.length === 0}
        onKeyDown={event => controllerRef.current?.handleMenuKeyDown(event.nativeEvent)}
      >
        {hidden.map((item, idx) => {
          const isLink = Boolean(item.href && !item.disabled)
          const tabIndex = idx === state.activeMenuIndex ? 0 : -1
          return isLink ? (
            <a
              key={item.key}
              className="overflow-list-menu-item"
              role="menuitem"
              href={item.href}
              tabIndex={tabIndex}
              onClick={() => controllerRef.current?.selectItem(item, true)}
            >
              <span>{item.label}</span>
              {item.badge && <span className="overflow-list-badge">{item.badge}</span>}
            </a>
          ) : (
            <button
              key={item.key}
              type="button"
              className="overflow-list-menu-item"
              role="menuitem"
              disabled={item.disabled}
              aria-disabled={item.disabled ? 'true' : undefined}
              tabIndex={tabIndex}
              onClick={() => controllerRef.current?.selectItem(item, true)}
            >
              <span>{item.label}</span>
              {item.badge && <span className="overflow-list-badge">{item.badge}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
