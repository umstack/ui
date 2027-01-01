import '@umstack/core/css/tab-bar'
import {
  buildTabBarView,
  cls,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarItemView,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarReorderEvent,
} from '@umstack/core'
import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

export interface TabBarProps extends TabBarOptions, Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'children' | 'defaultValue'> {
  ref?: Ref<HTMLElement>
}

const closePath = 'M18 6L6 18M6 6l12 12'

function icon(path: string, className?: string) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

function tabContent({ item }: TabBarItemView) {
  return (
    <>
      {item.label}
      {item.badge !== undefined && item.badge !== '' && <span className="tab-bar-badge">{item.badge}</span>}
    </>
  )
}

export function TabBar(props: TabBarProps) {
  const {
    items,
    label,
    value,
    defaultValue,
    overflow = 'more',
    maxVisible,
    closable,
    addable,
    reorderable,
    labels,
    i18n,
    onSelect,
    onClose,
    onAdd,
    onReorder,
    className,
    ref,
    'aria-label': ariaLabel,
    ...rest
  } = props

  const contextI18n = useI18n()
  const resolvedI18n = i18n ?? contextI18n
  const [internalValue, setInternalValue] = useState(defaultValue)
  const [menuOpen, setMenuOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState<number>()

  const options: TabBarOptions = { items, value, overflow, maxVisible, closable, addable, reorderable, labels, i18n: resolvedI18n, onSelect, onClose, onAdd, onReorder }
  const view = buildTabBarView(options, resolveTabBarValue(items, value, internalValue), visibleCount)

  const rootRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<TabBarController>(null)
  const latestRef = useRef({ options, internalValue })
  latestRef.current = { options, internalValue }

  useLayoutEffect(() => {
    const controller = new TabBarController({
      root: rootRef.current!,
      getOptions: () => latestRef.current.options,
      getValue: () => latestRef.current.internalValue,
      setValue: setInternalValue,
      onVisibleCountChange: setVisibleCount,
      onMenuOpenChange: setMenuOpen,
      onSelect: (item, event) => latestRef.current.options.onSelect?.(item.value, item, event),
      onClose: item => latestRef.current.options.onClose?.(item.value, item),
      onAdd: () => latestRef.current.options.onAdd?.(),
      onReorder: event => latestRef.current.options.onReorder?.(event),
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [view.isLinkNav])

  useLayoutEffect(() => { controllerRef.current?.sync() })

  const effectiveLabel = ariaLabel ?? label ?? resolvedI18n.t('tabBar.label', 'Tabs')
  const current = view.current
  const body = (
    <>
      <div
        className="tab-bar-list"
        role={view.isLinkNav ? undefined : 'tablist'}
        aria-label={view.isLinkNav ? undefined : effectiveLabel}
      >
        {view.entries.map(entry => (
          <div
            key={entry.item.value}
            className="tab-bar-entry"
            data-value={entry.item.value}
            data-active={entry.active ? 'true' : undefined}
            draggable={reorderable && !entry.disabled ? true : undefined}
            hidden={entry.hidden}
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
              >
                {tabContent(entry)}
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
                aria-controls={entry.item.panelId}
                aria-disabled={entry.disabled ? 'true' : undefined}
                disabled={entry.disabled}
                tabIndex={entry.tabStop ? 0 : -1}
              >
                {tabContent(entry)}
              </button>
            )}
            {entry.closable && (
              <button
                type="button"
                className="tab-bar-close"
                aria-label={view.labels.close(entry.item.label)}
                aria-hidden={view.isLinkNav ? undefined : true}
                tabIndex={view.isLinkNav ? undefined : -1}
              >
                {icon(closePath)}
              </button>
            )}
          </div>
        ))}
      </div>

      {overflow === 'more' && (
        <div className="tab-bar-more" hidden={view.overflow.length === 0}>
          <button type="button" className="tab-bar-more-trigger" aria-haspopup="menu" aria-expanded={menuOpen}>
            {view.labels.moreCount(view.overflow.length)}
          </button>
          <div className="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
            {view.overflow.map(entry => (
              <div key={entry.item.value} className="tab-bar-more-row" data-value={entry.item.value} role="none">
                {entry.item.href !== undefined ? (
                  <a
                    role="menuitem"
                    className="tab-bar-more-item"
                    href={entry.href}
                    data-value={entry.item.value}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    tabIndex={-1}
                  >
                    {tabContent(entry)}
                  </a>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className="tab-bar-more-item"
                    data-value={entry.item.value}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    disabled={entry.disabled}
                    tabIndex={-1}
                  >
                    {tabContent(entry)}
                  </button>
                )}
                {entry.closable && (
                  <button
                    type="button"
                    className="tab-bar-close"
                    aria-label={view.labels.close(entry.item.label)}
                    aria-hidden
                    tabIndex={-1}
                  >
                    {icon(closePath)}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {current && (reorderable || view.closeCurrent) && (
        <div className="tab-bar-actions" data-value={current.item.value}>
          {reorderable && (
            <>
              <button
                type="button"
                className="tab-bar-move-btn"
                data-step="-1"
                aria-label={view.labels.movePrevious(current.item.label)}
                aria-disabled={current.canMovePrev ? undefined : 'true'}
              >
                {icon('M15 6l-6 6 6 6', 'um-mirror-rtl')}
              </button>
              <button
                type="button"
                className="tab-bar-move-btn"
                data-step="1"
                aria-label={view.labels.moveNext(current.item.label)}
                aria-disabled={current.canMoveNext ? undefined : 'true'}
              >
                {icon('M9 6l6 6-6 6', 'um-mirror-rtl')}
              </button>
            </>
          )}
          {view.closeCurrent && (
            <button type="button" className="tab-bar-close tab-bar-close-current" aria-label={view.labels.close(current.item.label)}>
              {icon(closePath)}
            </button>
          )}
        </div>
      )}

      {addable && (
        <button type="button" className="tab-bar-add" aria-label={view.labels.add}>
          {icon('M12 5v14M5 12h14')}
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
