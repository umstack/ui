import '@umstack/core/css/tab-bar'
import { createEffect, createMemo, createSignal, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

export interface TabBarProps extends TabBarOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect' | 'onClose' | 'children' | 'class'> {
  class?: string
}

export function TabBar(props: TabBarProps) {
  const rest = omit(
    props,
    'items', 'label', 'value', 'defaultValue', 'overflow', 'maxVisible',
    'closable', 'addable', 'reorderable', 'labels', 'onSelect', 'onClose', 'onAdd', 'onReorder',
    'class', 'aria-label',
  )

  const [internalValue, setInternalValue] = createSignal<string | undefined>(untrack(() => props.defaultValue))
  const [menuOpen, setMenuOpen] = createSignal(false)
  const [measuredSplit, setMeasuredSplit] = createSignal<TabBarOverflowSplit | undefined>(undefined)

  const readOptions = (): TabBarOptions => ({
    items: props.items,
    label: props.label,
    value: props.value,
    defaultValue: props.defaultValue,
    overflow: props.overflow,
    maxVisible: props.maxVisible,
    closable: props.closable,
    addable: props.addable,
    reorderable: props.reorderable,
    labels: props.labels,
  })

  const activeValue = createMemo(() => resolveTabBarValue(props.items, props.value, internalValue()))
  const view = createMemo(() => {
    const fallback = computeTabBarOverflow(props.items.length, { overflow: props.overflow, maxVisible: props.maxVisible })
    const split = measuredSplit() && measuredSplit()!.visibleIndices.length + measuredSplit()!.overflowIndices.length === props.items.length
      ? measuredSplit()!
      : fallback
    return buildTabBarView(readOptions(), activeValue(), split)
  })

  let rootEl: HTMLElement | undefined
  let controller: TabBarController | undefined

  const handleSelect = (item: TabBarItem, event?: Event) => {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (untrack(() => props.value) === undefined) setInternalValue(item.value)
    controller?.setMenuOpen(false, false)
    setMenuOpen(false)
    untrack(() => props.onSelect)?.(item.value, item, event)
  }

  const handleClose = (item: TabBarItem) => {
    if (untrack(() => props.value) === undefined) {
      setInternalValue(nextTabAfterClose(untrack(() => props.items), item.value, untrack(activeValue)))
    }
    untrack(() => props.onClose)?.(item.value, item)
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const item = untrack(() => props.items)[fromIndex]
    if (!item) return
    untrack(() => props.onReorder)?.({ value: item.value, fromIndex, toIndex })
  }

  onSettled(() => {
    if (!rootEl) return
    controller = new TabBarController({
      root: rootEl,
      getOptions: () => untrack(readOptions),
      onOverflowChange: setMeasuredSplit,
      onMenuOpenChange: setMenuOpen,
      requestSelect: handleSelect,
      requestClose: handleClose,
      requestReorder: handleReorder,
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [props.items, props.overflow, props.maxVisible] as const,
    () => {
      setMeasuredSplit(undefined)
      controller?.measure()
    },
  )

  const effectiveLabel = () => props['aria-label'] ?? props.label ?? 'Tabs'

  const renderContent = () => (
    <>
      <div
        class="tab-bar-list"
        role={view().isLinkNav ? undefined : 'tablist'}
        aria-label={view().isLinkNav ? undefined : effectiveLabel()}
      >
        <For each={view().visible}>{entry => (
          <div
            class="tab-bar-entry"
            data-value={entry.item.value}
            data-index={entry.index}
            data-active={entry.active ? 'true' : undefined}
            draggable={props.reorderable && !entry.disabled ? 'true' : undefined}
          >
            <Show
              when={entry.item.href !== undefined}
              fallback={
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
                  tabindex={entry.active ? 0 : -1}
                  onClick={event => handleSelect(entry.item, event)}
                >
                  {entry.item.label}
                  <Show when={entry.item.badge !== undefined && entry.item.badge !== ''}>
                    <span class="tab-bar-badge">{entry.item.badge}</span>
                  </Show>
                </button>
              }
            >
              <a
                class="tab-bar-tab"
                href={entry.href}
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-current={entry.active ? 'page' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                tabindex={entry.disabled ? -1 : undefined}
                onClick={event => handleSelect(entry.item, event)}
              >
                {entry.item.label}
                <Show when={entry.item.badge !== undefined && entry.item.badge !== ''}>
                  <span class="tab-bar-badge">{entry.item.badge}</span>
                </Show>
              </a>
            </Show>
            <Show when={entry.closable}>
              <button
                type="button"
                class="tab-bar-close"
                aria-label={view().labels.close(entry.item.label)}
                onClick={event => {
                  event.stopPropagation()
                  handleClose(entry.item)
                  controller?.announceClose(entry.item)
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </Show>
          </div>
        )}</For>
      </div>

      <Show when={view().overflow.length > 0}>
        <div class="tab-bar-more">
          <button
            type="button"
            class="tab-bar-more-trigger"
            aria-haspopup="menu"
            aria-expanded={menuOpen() ? 'true' : 'false'}
            data-has-active={view().overflowHasActive ? 'true' : undefined}
            onClick={() => {
              const next = !menuOpen()
              controller?.setMenuOpen(next, false)
              setMenuOpen(next)
              if (next) queueMicrotask(() => controller?.focusMenuItem(0))
            }}
          >
            {view().labels.moreCount(view().overflow.length)}
          </button>
          <div class="tab-bar-more-menu" role="menu" aria-label={view().labels.moreMenu} hidden={!menuOpen()}>
            <For each={view().overflow}>{entry => (
              <div class="tab-bar-more-row">
                <Show
                  when={entry.item.href !== undefined}
                  fallback={
                    <button
                      type="button"
                      role="menuitem"
                      class="tab-bar-more-item"
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                      disabled={entry.disabled}
                      tabindex={-1}
                      onClick={event => handleSelect(entry.item, event)}
                    >{entry.item.label}</button>
                  }
                >
                  <a
                    role="menuitem"
                    class="tab-bar-more-item"
                    href={entry.href}
                    data-value={entry.item.value}
                    data-active={entry.active ? 'true' : undefined}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-current={entry.active ? 'page' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    tabindex={-1}
                    onClick={event => handleSelect(entry.item, event)}
                  >{entry.item.label}</a>
                </Show>
                <Show when={entry.closable}>
                  <button
                    type="button"
                    class="tab-bar-close"
                    aria-label={view().labels.close(entry.item.label)}
                    onClick={event => {
                      event.stopPropagation()
                      handleClose(entry.item)
                      controller?.announceClose(entry.item)
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </Show>
              </div>
            )}</For>
          </div>
        </div>
      </Show>

      <Show when={props.addable}>
        <button type="button" class="tab-bar-add" aria-label={view().labels.add} onClick={() => props.onAdd?.()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </Show>
    </>
  )

  return (
    <Show
      when={view().isLinkNav}
      fallback={
        <div
          {...rest}
          ref={el => { rootEl = el }}
          class={cls('tab-bar', props.class)}
          data-overflow={props.overflow ?? 'more'}
        >
          {renderContent()}
        </div>
      }
    >
      <nav
        {...rest}
        ref={el => { rootEl = el }}
        class={cls('tab-bar', props.class)}
        aria-label={effectiveLabel()}
        data-overflow={props.overflow ?? 'more'}
      >
        {renderContent()}
      </nav>
    </Show>
  )
}
