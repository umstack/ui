import '@umstack/core/css/tab-bar'
import { createEffect, createMemo, createSignal, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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
import { useI18n } from './i18n.js'

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

export interface TabBarProps extends TabBarOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect' | 'onClose' | 'children' | 'class'> {
  class?: string
}

const closePath = 'M18 6L6 18M6 6l12 12'

const icon = (path: string, className?: string) => (
  <svg class={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <path d={path} />
  </svg>
)

const tabContent = (entry: () => TabBarItemView) => (
  <>
    {entry().item.label}
    <Show when={entry().item.badge !== undefined && entry().item.badge !== ''}>
      <span class="tab-bar-badge">{entry().item.badge}</span>
    </Show>
  </>
)

export function TabBar(props: TabBarProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'items', 'label', 'value', 'defaultValue', 'overflow', 'maxVisible',
    'closable', 'addable', 'reorderable', 'labels', 'i18n', 'onSelect', 'onClose', 'onAdd', 'onReorder',
    'class', 'aria-label',
  )

  const [internalValue, setInternalValue] = createSignal<string | undefined>(untrack(() => props.defaultValue))
  const [menuOpen, setMenuOpen] = createSignal(false)
  const [visibleCount, setVisibleCount] = createSignal<number | undefined>(undefined)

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
    i18n: i18n(),
  })

  const view = createMemo(() =>
    buildTabBarView(readOptions(), resolveTabBarValue(props.items, props.value, internalValue()), visibleCount()))

  let rootEl: HTMLElement | undefined
  let controller: TabBarController | undefined

  // A bar of links and a tab list have different root elements. The memo keeps one controller for each.
  const isLinkNav = createMemo(() => view().isLinkNav)
  createEffect(isLinkNav, () => {
    const next = new TabBarController({
      root: rootEl!,
      getOptions: () => untrack(readOptions),
      getValue: () => untrack(internalValue),
      setValue: value => { setInternalValue(value) },
      onVisibleCountChange: count => { setVisibleCount(count) },
      onMenuOpenChange: open => { setMenuOpen(open) },
      onSelect: (item, event) => untrack(() => props.onSelect)?.(item.value, item, event),
      onClose: item => untrack(() => props.onClose)?.(item.value, item),
      onAdd: () => untrack(() => props.onAdd)?.(),
      onReorder: event => untrack(() => props.onReorder)?.(event),
    })
    controller = next
    next.connect()
    return () => {
      next.disconnect()
      if (controller === next) controller = undefined
    }
  })

  createEffect(() => [view(), menuOpen()], () => { controller?.sync() })

  const effectiveLabel = () => props['aria-label'] ?? props.label ?? i18n().t('tabBar.label', 'Tabs')

  const renderContent = () => (
    <>
      <div
        class="tab-bar-list"
        role={isLinkNav() ? undefined : 'tablist'}
        aria-label={isLinkNav() ? undefined : effectiveLabel()}
      >
        <For each={view().entries} keyed={entry => entry.item.value}>{entry => (
          <div
            class="tab-bar-entry"
            data-value={entry().item.value}
            data-active={entry().active ? 'true' : undefined}
            draggable={props.reorderable && !entry().disabled ? 'true' : undefined}
            hidden={entry().hidden}
          >
            <Show
              when={entry().item.href !== undefined}
              fallback={
                <button
                  type="button"
                  role="tab"
                  class="tab-bar-tab"
                  data-value={entry().item.value}
                  data-active={entry().active ? 'true' : undefined}
                  data-disabled={entry().disabled ? 'true' : undefined}
                  aria-selected={entry().active ? 'true' : 'false'}
                  aria-controls={entry().item.panelId}
                  aria-disabled={entry().disabled ? 'true' : undefined}
                  disabled={entry().disabled}
                  tabindex={entry().tabStop ? 0 : -1}
                >{tabContent(entry)}</button>
              }
            >
              <a
                class="tab-bar-tab"
                href={entry().href}
                data-value={entry().item.value}
                data-active={entry().active ? 'true' : undefined}
                data-disabled={entry().disabled ? 'true' : undefined}
                aria-current={entry().active ? 'page' : undefined}
                aria-disabled={entry().disabled ? 'true' : undefined}
                tabindex={entry().disabled ? -1 : undefined}
              >{tabContent(entry)}</a>
            </Show>
            <Show when={entry().closable}>
              <button
                type="button"
                class="tab-bar-close"
                aria-label={view().labels.close(entry().item.label)}
                aria-hidden={isLinkNav() ? undefined : 'true'}
                tabindex={isLinkNav() ? undefined : -1}
              >{icon(closePath)}</button>
            </Show>
          </div>
        )}</For>
      </div>

      <Show when={(props.overflow ?? 'more') === 'more'}>
        <div class="tab-bar-more" hidden={view().overflow.length === 0}>
          <button type="button" class="tab-bar-more-trigger" aria-haspopup="menu" aria-expanded={menuOpen() ? 'true' : 'false'}>
            {view().labels.moreCount(view().overflow.length)}
          </button>
          <div class="tab-bar-more-menu" role="menu" aria-label={view().labels.moreMenu} hidden={!menuOpen()}>
            <For each={view().overflow} keyed={entry => entry.item.value}>{entry => (
              <div class="tab-bar-more-row" data-value={entry().item.value} role="none">
                <Show
                  when={entry().item.href !== undefined}
                  fallback={
                    <button
                      type="button"
                      role="menuitem"
                      class="tab-bar-more-item"
                      data-value={entry().item.value}
                      data-disabled={entry().disabled ? 'true' : undefined}
                      aria-disabled={entry().disabled ? 'true' : undefined}
                      disabled={entry().disabled}
                      tabindex={-1}
                    >{tabContent(entry)}</button>
                  }
                >
                  <a
                    role="menuitem"
                    class="tab-bar-more-item"
                    href={entry().href}
                    data-value={entry().item.value}
                    data-disabled={entry().disabled ? 'true' : undefined}
                    aria-disabled={entry().disabled ? 'true' : undefined}
                    tabindex={-1}
                  >{tabContent(entry)}</a>
                </Show>
                <Show when={entry().closable}>
                  <button
                    type="button"
                    class="tab-bar-close"
                    aria-label={view().labels.close(entry().item.label)}
                    aria-hidden="true"
                    tabindex={-1}
                  >{icon(closePath)}</button>
                </Show>
              </div>
            )}</For>
          </div>
        </div>
      </Show>

      <Show when={(props.reorderable || view().closeCurrent) && view().current}>{current => (
        <div class="tab-bar-actions" data-value={current().item.value}>
          <Show when={props.reorderable}>
            <button
              type="button"
              class="tab-bar-move-btn"
              data-step="-1"
              aria-label={view().labels.movePrevious(current().item.label)}
              aria-disabled={current().canMovePrev ? undefined : 'true'}
            >{icon('M15 6l-6 6 6 6', 'um-mirror-rtl')}</button>
            <button
              type="button"
              class="tab-bar-move-btn"
              data-step="1"
              aria-label={view().labels.moveNext(current().item.label)}
              aria-disabled={current().canMoveNext ? undefined : 'true'}
            >{icon('M9 6l6 6-6 6', 'um-mirror-rtl')}</button>
          </Show>
          <Show when={view().closeCurrent}>
            <button type="button" class="tab-bar-close tab-bar-close-current" aria-label={view().labels.close(current().item.label)}>
              {icon(closePath)}
            </button>
          </Show>
        </div>
      )}</Show>

      <Show when={props.addable}>
        <button type="button" class="tab-bar-add" aria-label={view().labels.add}>{icon('M12 5v14M5 12h14')}</button>
      </Show>
    </>
  )

  return (
    <Show
      when={isLinkNav()}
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
