import '@umstack/core/css/tab-bar'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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

export interface TabBarProps extends TabBarOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

const closePath = 'M18 6L6 18M6 6l12 12'

function icon(path: string, className?: string) {
  return (
    <svg class={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

function tabContent({ item }: TabBarItemView) {
  return (
    <>
      {item.label}
      {item.badge !== undefined && item.badge !== '' && <span class="tab-bar-badge">{item.badge}</span>}
    </>
  )
}

export function TabBar(handle: Handle<TabBarProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let internalValue = handle.props.defaultValue
  let menuOpen = false
  let visibleCount: number | undefined
  let controller: TabBarController | undefined

  const update = () => {
    if (!handle.signal.aborted) void handle.update()
  }

  const bindRoot = ref((node: HTMLElement, signal) => {
    const next = new TabBarController({
      root: node,
      getOptions: options,
      getValue: () => internalValue,
      setValue: value => { internalValue = value; update() },
      onVisibleCountChange: count => { visibleCount = count; update() },
      onMenuOpenChange: open => { menuOpen = open; update() },
      onSelect: (item, event) => handle.props.onSelect?.(item.value, item, event),
      onClose: item => handle.props.onClose?.(item.value, item),
      onAdd: () => handle.props.onAdd?.(),
      onReorder: event => handle.props.onReorder?.(event),
    })
    controller = next
    next.connect()
    signal.addEventListener('abort', () => {
      next.disconnect()
      if (controller === next) controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const overflow = props.overflow ?? 'more'
    const label = props.label ?? options().i18n.t('tabBar.label', 'Tabs')
    const view = buildTabBarView(options(), resolveTabBarValue(props.items, props.value, internalValue), visibleCount)
    const current = view.current
    const mix = [bindRoot, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]

    handle.queueTask(() => controller?.sync())

    const body = (
      <>
        <div
          class="tab-bar-list"
          role={view.isLinkNav ? undefined : 'tablist'}
          aria-label={view.isLinkNav ? undefined : label}
        >
          {view.entries.map(entry => (
            <div
              key={entry.item.value}
              class="tab-bar-entry"
              data-value={entry.item.value}
              data-active={entry.active ? 'true' : undefined}
              draggable={props.reorderable && !entry.disabled ? true : undefined}
              hidden={entry.hidden}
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
                  {tabContent(entry)}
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
                  class="tab-bar-close"
                  aria-label={view.labels.close(entry.item.label)}
                  aria-hidden={view.isLinkNav ? undefined : 'true'}
                  tabIndex={view.isLinkNav ? undefined : -1}
                >
                  {icon(closePath)}
                </button>
              )}
            </div>
          ))}
        </div>

        {overflow === 'more' && (
          <div class="tab-bar-more" hidden={view.overflow.length === 0}>
            <button type="button" class="tab-bar-more-trigger" aria-haspopup="menu" aria-expanded={menuOpen ? 'true' : 'false'}>
              {view.labels.moreCount(view.overflow.length)}
            </button>
            <div class="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
              {view.overflow.map(entry => (
                <div key={entry.item.value} class="tab-bar-more-row" data-value={entry.item.value} role="none">
                  {entry.item.href !== undefined ? (
                    <a
                      role="menuitem"
                      class="tab-bar-more-item"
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
                      class="tab-bar-more-item"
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
                      class="tab-bar-close"
                      aria-label={view.labels.close(entry.item.label)}
                      aria-hidden="true"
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

        {current && (props.reorderable || view.closeCurrent) && (
          <div class="tab-bar-actions" data-value={current.item.value}>
            {props.reorderable && (
              <>
                <button
                  type="button"
                  class="tab-bar-move-btn"
                  data-step="-1"
                  aria-label={view.labels.movePrevious(current.item.label)}
                  aria-disabled={current.canMovePrev ? undefined : 'true'}
                >
                  {icon('M15 6l-6 6 6 6', 'um-mirror-rtl')}
                </button>
                <button
                  type="button"
                  class="tab-bar-move-btn"
                  data-step="1"
                  aria-label={view.labels.moveNext(current.item.label)}
                  aria-disabled={current.canMoveNext ? undefined : 'true'}
                >
                  {icon('M9 6l6 6-6 6', 'um-mirror-rtl')}
                </button>
              </>
            )}
            {view.closeCurrent && (
              <button type="button" class="tab-bar-close tab-bar-close-current" aria-label={view.labels.close(current.item.label)}>
                {icon(closePath)}
              </button>
            )}
          </div>
        )}

        {props.addable && (
          <button type="button" class="tab-bar-add" aria-label={view.labels.add}>
            {icon('M12 5v14M5 12h14')}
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
