import '@umstack/core/css/overflow-list'
import { useI18n } from './i18n.js'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  OverflowListController,
  cls,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowCollapseFrom,
  type OverflowListOptions,
} from '@umstack/core'

export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels, OverflowListOptions } from '@umstack/core'

export interface OverflowListProps extends OverflowListOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function OverflowList(handle: Handle<OverflowListProps>) {
  const menuId = `${handle.id}-overflow-menu`
  const i18n = useI18n(handle)
  let controller: OverflowListController | undefined
  let state = {
    visibleCount: handle.props.maxVisible !== undefined && Number.isFinite(handle.props.maxVisible)
      ? Math.min(Math.max(0, Math.floor(handle.props.maxVisible)), handle.props.items.length)
      : handle.props.items.length,
    menuOpen: false,
    activeMenuIndex: -1,
  }

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new OverflowListController({
      getOptions: () => handle.props,
      onUpdate: next => {
        state = next
        handle.update()
      },
    })
    current.connect(node)
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const collapseFrom: OverflowCollapseFrom = props.collapseFrom === 'start' ? 'start' : 'end'
    const copy = overflowListLabels(props.labels, props.label, i18n())
    const { visible, hidden } = partitionOverflowItems(props.items, state.visibleCount, collapseFrom)
    const visibleKeys = new Set(visible.map(item => item.key))
    handle.queueTask(() => controller?.sync())

    const triggerNode = (
      <li class="overflow-list-entry" hidden={hidden.length === 0}>
        <button
          type="button"
          class="overflow-list-trigger"
          hidden={hidden.length === 0}
          aria-haspopup="menu"
          aria-expanded={state.menuOpen}
          aria-controls={menuId}
          aria-label={formatOverflowCount(hidden.length, copy.overflowTriggerLabel)}
          mix={[
            on('click', () => controller?.toggleMenu()),
            on('keydown', event => controller?.handleTriggerKeyDown(event)),
          ]}
        >
          {formatOverflowCount(hidden.length, copy.moreText)}
        </button>
      </li>
    )

    return (
      <div
        class={cls('overflow-list', props.class)}
        mix={[bind, props.mix]}
      >
        <ul class="overflow-list-track" role="list" aria-label={copy.listLabel} style={overflowListStyle({ gap: props.gap })}>
          {collapseFrom === 'start' ? triggerNode : null}
          {props.items.map(item => {
            const isVisible = visibleKeys.has(item.key)
            const isLink = Boolean(item.href && !item.disabled)
            return (
              <li
                key={item.key}
                class="overflow-list-entry"
                data-overflow-item={item.key}
                hidden={!isVisible}
              >
                {isLink ? (
                  <a
                    class="overflow-list-item"
                    href={item.href}
                    mix={on('click', () => controller?.selectItem(item, false))}
                  >
                    <span>{item.label}</span>
                    {item.badge ? <span class="overflow-list-badge">{item.badge}</span> : null}
                  </a>
                ) : (
                  <button
                    type="button"
                    class="overflow-list-item"
                    disabled={item.disabled}
                    aria-disabled={item.disabled ? 'true' : undefined}
                    mix={on('click', () => controller?.selectItem(item, false))}
                  >
                    <span>{item.label}</span>
                    {item.badge ? <span class="overflow-list-badge">{item.badge}</span> : null}
                  </button>
                )}
              </li>
            )
          })}
          {collapseFrom !== 'start' ? triggerNode : null}
        </ul>
        <div
          id={menuId}
          class="overflow-list-menu"
          role="menu"
          aria-label={copy.overflowMenuLabel}
          hidden={!state.menuOpen || hidden.length === 0}
          mix={on('keydown', event => controller?.handleMenuKeyDown(event))}
        >
          {hidden.map((item, idx) => {
            const isLink = Boolean(item.href && !item.disabled)
            const tabIndex = idx === state.activeMenuIndex ? 0 : -1
            return isLink ? (
              <a
                key={item.key}
                class="overflow-list-menu-item"
                role="menuitem"
                href={item.href}
                tabIndex={tabIndex}
                mix={on('click', () => controller?.selectItem(item, true))}
              >
                <span>{item.label}</span>
                {item.badge ? <span class="overflow-list-badge">{item.badge}</span> : null}
              </a>
            ) : (
              <button
                key={item.key}
                type="button"
                class="overflow-list-menu-item"
                role="menuitem"
                disabled={item.disabled}
                aria-disabled={item.disabled ? 'true' : undefined}
                tabIndex={tabIndex}
                mix={on('click', () => controller?.selectItem(item, true))}
              >
                <span>{item.label}</span>
                {item.badge ? <span class="overflow-list-badge">{item.badge}</span> : null}
              </button>
            )
          })}
        </div>
      </div>
    )
  }
}
