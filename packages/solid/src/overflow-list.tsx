import '@umstack/core/css/overflow-list'
import { useI18n } from './i18n.js'
import { For, Show, createEffect, createMemo, createSignal, createUniqueId, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  OverflowListController,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowListOptions,
} from '@umstack/core'

export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels, OverflowListOptions } from '@umstack/core'

export interface OverflowListProps
  extends OverflowListOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof OverflowListOptions | 'children'> {}

export function OverflowList(props: OverflowListProps) {
  const rest = omit(
    props,
    'items',
    'label',
    'gap',
    'minVisible',
    'maxVisible',
    'collapseFrom',
    'labels',
    'onSelect',
    'onOverflowChange',
    'class',
    'style',
  )
  const menuId = createUniqueId()
  let root!: HTMLDivElement
  let controller: OverflowListController | undefined

  const initialVisible = untrack(() => (
    props.maxVisible !== undefined && Number.isFinite(props.maxVisible)
      ? Math.min(Math.max(0, Math.floor(props.maxVisible)), props.items.length)
      : props.items.length
  ))
  const [state, setState] = createSignal({
    visibleCount: initialVisible,
    menuOpen: false,
    activeMenuIndex: -1,
  })

  const i18n = useI18n()
  const copy = createMemo(() => overflowListLabels(props.labels, props.label, i18n()))
  const collapseFrom = createMemo(() => props.collapseFrom ?? 'end')
  const partitioned = createMemo(() => partitionOverflowItems(props.items, state().visibleCount, collapseFrom()))
  const visibleKeys = createMemo(() => new Set(partitioned().visible.map(item => item.key)))
  const hiddenItems = createMemo(() => partitioned().hidden)
  const trackStyle = createMemo(() => overflowListStyle({ gap: props.gap }))

  onSettled(() => {
    const current = controller = new OverflowListController({
      getOptions: () => props,
      onUpdate: next => setState(next),
    })
    untrack(() => current.connect(root))
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [...props.items, props.maxVisible, props.minVisible, props.gap, props.collapseFrom],
    () => { untrack(() => controller?.sync()) },
  )

  const renderTrigger = () => (
    <li class="overflow-list-entry" hidden={hiddenItems().length === 0}>
      <button
        type="button"
        class="overflow-list-trigger"
        hidden={hiddenItems().length === 0}
        aria-haspopup="menu"
        aria-expanded={state().menuOpen ? 'true' : 'false'}
        aria-controls={menuId}
        aria-label={formatOverflowCount(hiddenItems().length, copy().overflowTriggerLabel)}
        onClick={() => controller?.toggleMenu()}
        onKeyDown={event => controller?.handleTriggerKeyDown(event)}
      >
        {formatOverflowCount(hiddenItems().length, copy().moreText)}
      </button>
    </li>
  )

  return (
    <div
      {...rest}
      ref={node => { root = node }}
      class={['overflow-list', props.class]}
      style={props.style}
    >
      <ul class="overflow-list-track" role="list" aria-label={copy().listLabel} style={trackStyle()}>
        <Show when={collapseFrom() === 'start'}>{renderTrigger()}</Show>
        <For each={props.items}>
          {item => (
            <li
              class="overflow-list-entry"
              data-overflow-item={item.key}
              hidden={!visibleKeys().has(item.key)}
            >
              <Show
                when={item.href && !item.disabled}
                fallback={
                  <button
                    type="button"
                    class="overflow-list-item"
                    disabled={item.disabled}
                    aria-disabled={item.disabled ? 'true' : undefined}
                    onClick={() => controller?.selectItem(item, false)}
                  >
                    <span>{item.label}</span>
                    <Show when={item.badge}><span class="overflow-list-badge">{item.badge}</span></Show>
                  </button>
                }
              >
                <a
                  class="overflow-list-item"
                  href={item.href}
                  onClick={() => controller?.selectItem(item, false)}
                >
                  <span>{item.label}</span>
                  <Show when={item.badge}><span class="overflow-list-badge">{item.badge}</span></Show>
                </a>
              </Show>
            </li>
          )}
        </For>
        <Show when={collapseFrom() !== 'start'}>{renderTrigger()}</Show>
      </ul>

      <div
        id={menuId}
        class="overflow-list-menu"
        role="menu"
        aria-label={copy().overflowMenuLabel}
        hidden={!state().menuOpen || hiddenItems().length === 0}
        onKeyDown={event => controller?.handleMenuKeyDown(event)}
      >
        <For each={hiddenItems()}>
          {(item, idx) => (
            <Show
              when={item.href && !item.disabled}
              fallback={
                <button
                  type="button"
                  class="overflow-list-menu-item"
                  role="menuitem"
                  disabled={item.disabled}
                  aria-disabled={item.disabled ? 'true' : undefined}
                  tabindex={idx() === state().activeMenuIndex ? 0 : -1}
                  onClick={() => controller?.selectItem(item, true)}
                >
                  <span>{item.label}</span>
                  <Show when={item.badge}><span class="overflow-list-badge">{item.badge}</span></Show>
                </button>
              }
            >
              <a
                class="overflow-list-menu-item"
                role="menuitem"
                href={item.href}
                tabindex={idx() === state().activeMenuIndex ? 0 : -1}
                onClick={() => controller?.selectItem(item, true)}
              >
                <span>{item.label}</span>
                <Show when={item.badge}><span class="overflow-list-badge">{item.badge}</span></Show>
              </a>
            </Show>
          )}
        </For>
      </div>
    </div>
  )
}
