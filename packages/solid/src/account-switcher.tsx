import '@umstack/core/css/account-switcher'
import { createMemo, createSignal, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  AccountSwitcherController,
  buildAccountSwitcherView,
  cls,
  resolveAccountSwitcherValue,
  type AccountSwitcherAction,
  type AccountSwitcherItem,
  type AccountSwitcherLabels,
  type AccountSwitcherOptions,
} from '@umstack/core'

export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions }

export interface AccountSwitcherProps
  extends AccountSwitcherOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children' | 'class'> {
  class?: string
}

export function AccountSwitcher(props: AccountSwitcherProps) {
  const rest = omit(props, 'items', 'actions', 'value', 'defaultValue', 'label', 'searchable', 'labels', 'onSelect', 'onAction', 'class')
  const [internalValue, setInternalValue] = createSignal<string | undefined>(untrack(() => props.defaultValue))
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  let rootEl: HTMLDivElement | undefined
  let controller: AccountSwitcherController | undefined

  const activeValue = createMemo(() => resolveAccountSwitcherValue(props.items, props.value, internalValue()))
  const view = createMemo(() =>
    buildAccountSwitcherView(
      { items: props.items, actions: props.actions, value: props.value, defaultValue: props.defaultValue, label: props.label, searchable: props.searchable, labels: props.labels },
      activeValue(),
      query(),
    ),
  )
  const triggerLabel = () => props.label ?? view().labels.switcher

  onSettled(() => {
    if (!rootEl) return
    controller = new AccountSwitcherController({
      root: rootEl,
      onOpenChange: next => {
        setOpen(next)
        if (!next) setQuery('')
      },
      getLabels: () => untrack(() => view().labels),
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  const handleSelect = (item: AccountSwitcherItem, event: MouseEvent) => {
    if (item.disabled) {
      event.preventDefault()
      return
    }
    if (untrack(() => props.value) === undefined) setInternalValue(item.value)
    controller?.announceSelection(item.name)
    controller?.setOpen(false, false)
    setOpen(false)
    setQuery('')
    untrack(() => props.onSelect)?.(item.value, item, event)
  }

  const handleAction = (action: AccountSwitcherAction, event: MouseEvent) => {
    if (action.disabled) {
      event.preventDefault()
      return
    }
    controller?.setOpen(false, false)
    setOpen(false)
    setQuery('')
    untrack(() => props.onAction)?.(action.value, action, event)
  }

  return (
    <div {...rest} ref={el => { rootEl = el }} class={cls('account-switcher', props.class)}>
      <button
        type="button"
        class="account-switcher-trigger"
        aria-haspopup="menu"
        aria-expanded={open() ? 'true' : 'false'}
        onClick={() => controller?.setOpen(!open(), false)}
      >
        <span class="account-switcher-avatar" aria-hidden="true">
          <Show when={view().activeItem?.avatar} fallback={view().activeInitials}>
            <img src={view().activeItem!.avatar} alt="" />
          </Show>
        </span>
        <span class="account-switcher-meta">
          <span class="account-switcher-name">{view().activeItem?.name ?? triggerLabel()}</span>
          <Show when={view().activeItem?.subtitle}>
            <span class="account-switcher-subtitle">{view().activeItem!.subtitle}</span>
          </Show>
        </span>
        <svg class="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div class="account-switcher-panel" role="menu" aria-label={triggerLabel()} hidden={!open()}>
        <Show when={view().showSearch}>
          <input
            type="search"
            class="account-switcher-search"
            aria-label={view().labels.search}
            placeholder={view().labels.search}
            value={query()}
            onInput={e => setQuery(e.currentTarget.value)}
          />
        </Show>
        <Show
          when={view().totalMatches > 0}
          fallback={<p class="account-switcher-empty">{view().labels.empty}</p>}
        >
          <For each={view().groups}>{group => (
            <div class="account-switcher-group" role="group" aria-label={group.name || undefined}>
              <Show when={group.name}>
                <div class="account-switcher-group-label">{group.name}</div>
              </Show>
              <For each={group.items}>{entry => {
                const inner = () => (
                  <>
                    <span class="account-switcher-avatar" aria-hidden="true">
                      <Show when={entry.item.avatar} fallback={entry.initials}>
                        <img src={entry.item.avatar} alt="" />
                      </Show>
                    </span>
                    <span class="account-switcher-meta">
                      <span class="account-switcher-name">{entry.item.name}</span>
                      <Show when={entry.item.subtitle}>
                        <span class="account-switcher-subtitle">{entry.item.subtitle}</span>
                      </Show>
                    </span>
                    <Show when={entry.item.badge}>
                      <span class="account-switcher-badge">{entry.item.badge}</span>
                    </Show>
                    <Show when={entry.active}>
                      <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </Show>
                  </>
                )
                return (
                  <Show
                    when={entry.item.href !== undefined}
                    fallback={
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={entry.active ? 'true' : 'false'}
                        class="account-switcher-option"
                        data-value={entry.item.value}
                        data-active={entry.active ? 'true' : undefined}
                        data-disabled={entry.disabled ? 'true' : undefined}
                        aria-disabled={entry.disabled ? 'true' : undefined}
                        disabled={entry.disabled}
                        tabindex={-1}
                        onClick={e => handleSelect(entry.item, e)}
                      >
                        {inner()}
                      </button>
                    }
                  >
                    <a
                      role="menuitemradio"
                      aria-checked={entry.active ? 'true' : 'false'}
                      class="account-switcher-option"
                      href={entry.href}
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                      tabindex={-1}
                      onClick={e => handleSelect(entry.item, e)}
                    >
                      {inner()}
                    </a>
                  </Show>
                )
              }}</For>
            </div>
          )}</For>
        </Show>
        <Show when={view().actions.length > 0}>
          <div class="account-switcher-actions" role="group" aria-label={view().labels.actions}>
            <For each={view().actions}>{entry => (
              <Show
                when={entry.action.href !== undefined}
                fallback={
                  <button
                    type="button"
                    role="menuitem"
                    class="account-switcher-action"
                    data-action={entry.action.value}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    disabled={entry.disabled}
                    tabindex={-1}
                    onClick={e => handleAction(entry.action, e)}
                  >{entry.action.label}</button>
                }
              >
                <a
                  role="menuitem"
                  class="account-switcher-action"
                  href={entry.href}
                  data-action={entry.action.value}
                  data-disabled={entry.disabled ? 'true' : undefined}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  tabindex={-1}
                  onClick={e => handleAction(entry.action, e)}
                >{entry.action.label}</a>
              </Show>
            )}</For>
          </div>
        </Show>
      </div>
    </div>
  )
}
