import '@umstack/core/css/tab-bar'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

export interface TabBarProps extends TabBarOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

export function TabBar(handle: Handle<TabBarProps>) {
  let internalValue = handle.props.defaultValue
  let menuOpen = false
  let measuredSplit: TabBarOverflowSplit | undefined
  let controller: TabBarController | undefined

  const handleSelect = (item: TabBarItem, event?: Event) => {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (handle.props.value === undefined) internalValue = item.value
    controller?.setMenuOpen(false, false)
    menuOpen = false
    handle.props.onSelect?.(item.value, item, event)
    void handle.update()
  }

  const handleClose = (item: TabBarItem) => {
    const active = resolveTabBarValue(handle.props.items, handle.props.value, internalValue)
    if (handle.props.value === undefined) {
      internalValue = nextTabAfterClose(handle.props.items, item.value, active)
    }
    handle.props.onClose?.(item.value, item)
    void handle.update()
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const item = handle.props.items[fromIndex]
    if (!item) return
    handle.props.onReorder?.({ value: item.value, fromIndex, toIndex })
  }

  const bindRoot = ref((node: HTMLElement, signal) => {
    controller = new TabBarController({
      root: node,
      getOptions: () => handle.props,
      onOverflowChange: split => {
        measuredSplit = split
        if (!handle.signal.aborted) void handle.update()
      },
      onMenuOpenChange: open => {
        menuOpen = open
        if (!handle.signal.aborted) void handle.update()
      },
      requestSelect: handleSelect,
      requestClose: handleClose,
      requestReorder: handleReorder,
    })
    controller.connect()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const onRootClick = on<HTMLElement, 'click'>('click', event => {
    const target = event.target as Element | null
    if (!target) return
    const closeBtn = target.closest<HTMLButtonElement>('.tab-bar-close')
    if (closeBtn) {
      event.stopPropagation()
      const val = closeBtn.dataset.closeValue
      const item = handle.props.items.find(entry => entry.value === val)
      if (item) {
        handleClose(item)
        controller?.announceClose(item)
      }
      return
    }
    if (target.closest('.tab-bar-add')) {
      handle.props.onAdd?.()
      return
    }
    if (target.closest('.tab-bar-more-trigger')) {
      const next = !menuOpen
      controller?.setMenuOpen(next, false)
      menuOpen = next
      void handle.update()
      if (next) queueMicrotask(() => controller?.focusMenuItem(0))
      return
    }
    const tabOrItem = target.closest<HTMLElement>('.tab-bar-tab, .tab-bar-more-item')
    if (tabOrItem) {
      const item = handle.props.items.find(entry => entry.value === tabOrItem.dataset.value)
      if (item) handleSelect(item, event)
    }
  })

  return () => {
    const props = handle.props
    const overflow = props.overflow ?? 'more'
    const label = props.label ?? 'Tabs'
    const active = resolveTabBarValue(props.items, props.value, internalValue)
    const fallbackSplit = computeTabBarOverflow(props.items.length, { overflow, maxVisible: props.maxVisible })
    const split = measuredSplit && measuredSplit.visibleIndices.length + measuredSplit.overflowIndices.length === props.items.length
      ? measuredSplit
      : fallbackSplit
    const view = buildTabBarView(props, active, split)
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindRoot, onRootClick, ...props.mix] : [bindRoot, onRootClick, props.mix])
      : [bindRoot, onRootClick]

    handle.queueTask(() => controller?.measure())

    const body = (
      <>
        <div
          class="tab-bar-list"
          role={view.isLinkNav ? undefined : 'tablist'}
          aria-label={view.isLinkNav ? undefined : label}
        >
          {view.visible.map(entry => (
            <div
              key={entry.item.value}
              class="tab-bar-entry"
              data-value={entry.item.value}
              data-index={entry.index}
              data-active={entry.active ? 'true' : undefined}
              draggable={props.reorderable && !entry.disabled ? true : undefined}
            >
              {entry.item.href !== undefined ? (
                <a
                  class="tab-bar-tab"
                  href={entry.href}
                  data-value={entry.item.value}
                  data-active={entry.active ? 'true' : undefined}
                  data-disabled={entry.disabled ? 'true' : undefined}
                  aria-current={entry.active ? 'page' : undefined}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  tabIndex={entry.disabled ? -1 : undefined}
                >
                  {entry.item.label}
                  {entry.item.badge !== undefined && entry.item.badge !== '' && (
                    <span class="tab-bar-badge">{entry.item.badge}</span>
                  )}
                </a>
              ) : (
                <button
                  type="button"
                  role="tab"
                  class="tab-bar-tab"
                  data-value={entry.item.value}
                  data-active={entry.active ? 'true' : undefined}
                  data-disabled={entry.disabled ? 'true' : undefined}
                  aria-selected={entry.active ? 'true' : 'false'}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  disabled={entry.disabled}
                  tabIndex={entry.active ? 0 : -1}
                >
                  {entry.item.label}
                  {entry.item.badge !== undefined && entry.item.badge !== '' && (
                    <span class="tab-bar-badge">{entry.item.badge}</span>
                  )}
                </button>
              )}
              {entry.closable && (
                <button
                  type="button"
                  class="tab-bar-close"
                  data-close-value={entry.item.value}
                  aria-label={view.labels.close(entry.item.label)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>

        {view.overflow.length > 0 && (
          <div class="tab-bar-more">
            <button
              type="button"
              class="tab-bar-more-trigger"
              aria-haspopup="menu"
              aria-expanded={menuOpen ? 'true' : 'false'}
              data-has-active={view.overflowHasActive ? 'true' : undefined}
            >
              {view.labels.moreCount(view.overflow.length)}
            </button>
            <div class="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
              {view.overflow.map(entry => (
                <div key={entry.item.value} class="tab-bar-more-row">
                  {entry.item.href !== undefined ? (
                    <a
                      role="menuitem"
                      class="tab-bar-more-item"
                      href={entry.href}
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-current={entry.active ? 'page' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                      tabIndex={-1}
                    >
                      {entry.item.label}
                    </a>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      class="tab-bar-more-item"
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                      disabled={entry.disabled}
                      tabIndex={-1}
                    >
                      {entry.item.label}
                    </button>
                  )}
                  {entry.closable && (
                    <button
                      type="button"
                      class="tab-bar-close"
                      data-close-value={entry.item.value}
                      aria-label={view.labels.close(entry.item.label)}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {props.addable && (
          <button type="button" class="tab-bar-add" aria-label={view.labels.add}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </>
    )

    if (view.isLinkNav) {
      return (
        <nav class={cls('tab-bar', props.class)} aria-label={label} data-overflow={overflow} mix={mix}>
          {body}
        </nav>
      )
    }

    return (
      <div class={cls('tab-bar', props.class)} data-overflow={overflow} mix={mix}>
        {body}
      </div>
    )
  }
}
