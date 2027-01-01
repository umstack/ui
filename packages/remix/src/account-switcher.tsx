import '@umstack/core/css/account-switcher'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  acceptsSelection,
  AccountSwitcherController,
  buildAccountSwitcherView,
  cls,
  resolveAccountSwitcherValue,
  type AccountSwitcherAction,
  type AccountSwitcherItem,
  type AccountSwitcherLabels,
  type AccountSwitcherOptions,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions }

export interface AccountSwitcherProps extends AccountSwitcherOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function AccountSwitcher(handle: Handle<AccountSwitcherProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let internalValue = handle.props.defaultValue
  let open = false
  let query = ''
  let controller: AccountSwitcherController | undefined

  const getActive = () => resolveAccountSwitcherValue(handle.props.items, handle.props.value, internalValue)

  const bindRoot = ref((node: HTMLDivElement, signal) => {
    controller = new AccountSwitcherController({
      root: node,
      onOpenChange: next => {
        open = next
        if (!next) query = ''
        if (!handle.signal.aborted) void handle.update()
      },
      getLabels: () => buildAccountSwitcherView(options(), getActive(), query).labels,
    })
    controller.connect()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const onSearchInput = on<HTMLInputElement, 'input'>('input', event => {
    query = event.currentTarget.value
    void handle.update()
  })

  const onRootClick = on<HTMLDivElement, 'click'>('click', event => {
    const target = event.target as Element | null
    if (!target) return
    if (target.closest('.account-switcher-trigger')) {
      controller?.setOpen(!open, false)
      return
    }
    const option = target.closest<HTMLElement>('.account-switcher-option')
    if (option) {
      const item = handle.props.items.find(i => i.value === option.dataset.value)
      if (!item) return
      if (!acceptsSelection(event, item.disabled)) return
      if (handle.props.value === undefined) internalValue = item.value
      controller?.announceSelection(item.name)
      controller?.setOpen(false, false)
      open = false
      query = ''
      handle.props.onSelect?.(item.value, item, event)
      void handle.update()
      return
    }
    const actionEl = target.closest<HTMLElement>('.account-switcher-action')
    if (actionEl) {
      const action = handle.props.actions?.find(a => a.value === actionEl.dataset.action)
      if (!action) return
      if (!acceptsSelection(event, action.disabled)) return
      controller?.setOpen(false, false)
      open = false
      query = ''
      handle.props.onAction?.(action.value, action, event)
      void handle.update()
    }
  })

  return () => {
    const props = handle.props
    const view = buildAccountSwitcherView(options(), getActive(), query)
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindRoot, onRootClick, ...props.mix] : [bindRoot, onRootClick, props.mix])
      : [bindRoot, onRootClick]

    return (
      <div class={cls('account-switcher', props.class)} mix={mix}>
        <button type="button" class="account-switcher-trigger" aria-label={view.triggerLabel} aria-expanded={open ? 'true' : 'false'}>
          <span class="account-switcher-avatar" aria-hidden="true">
            {view.activeItem?.avatar ? <img src={view.activeItem.avatar} alt="" /> : view.activeInitials}
          </span>
          <span class="account-switcher-meta">
            <span class="account-switcher-name">{view.activeItem?.name ?? view.switcherLabel}</span>
            {view.activeItem?.subtitle && <span class="account-switcher-subtitle">{view.activeItem.subtitle}</span>}
          </span>
          <svg class="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        <div class="account-switcher-panel" role="group" aria-label={view.switcherLabel} hidden={!open}>
          {view.showSearch && (
            <input
              type="search"
              class="account-switcher-search"
              aria-label={view.labels.search}
              placeholder={view.labels.search}
              value={query}
              mix={onSearchInput}
            />
          )}
          {view.totalMatches === 0 ? (
            <p class="account-switcher-empty">{view.labels.empty}</p>
          ) : (
            view.groups.map(group => (
              <div key={group.name || '__default'} class="account-switcher-group" role="group" aria-label={group.name || undefined}>
                {group.name && <div class="account-switcher-group-label">{group.name}</div>}
                {group.items.map(entry => {
                  const inner = (
                    <>
                      <span class="account-switcher-avatar" aria-hidden="true">
                        {entry.item.avatar ? <img src={entry.item.avatar} alt="" /> : entry.initials}
                      </span>
                      <span class="account-switcher-meta">
                        <span class="account-switcher-name">{entry.item.name}</span>
                        {entry.item.subtitle && <span class="account-switcher-subtitle">{entry.item.subtitle}</span>}
                      </span>
                      {entry.item.badge && <span class="account-switcher-badge">{entry.item.badge}</span>}
                      {entry.active && (
                        <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </>
                  )
                  return entry.item.href !== undefined ? (
                    <a
                      key={entry.item.value}
                      aria-current={entry.active ? 'true' : undefined}
                      class="account-switcher-option"
                      href={entry.href}
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      key={entry.item.value}
                      type="button"
                      aria-current={entry.active ? 'true' : undefined}
                      class="account-switcher-option"
                      data-value={entry.item.value}
                      data-active={entry.active ? 'true' : undefined}
                      data-disabled={entry.disabled ? 'true' : undefined}
                      aria-disabled={entry.disabled ? 'true' : undefined}
                      disabled={entry.disabled}
                    >
                      {inner}
                    </button>
                  )
                })}
              </div>
            ))
          )}
          {view.actions.length > 0 && (
            <div class="account-switcher-actions" role="group" aria-label={view.labels.actions}>
              {view.actions.map(entry =>
                entry.action.href !== undefined ? (
                  <a
                    key={entry.action.value}
                    class="account-switcher-action"
                    href={entry.href}
                    data-action={entry.action.value}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                  >
                    {entry.action.label}
                  </a>
                ) : (
                  <button
                    key={entry.action.value}
                    type="button"
                    class="account-switcher-action"
                    data-action={entry.action.value}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    disabled={entry.disabled}
                  >
                    {entry.action.label}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    )
  }
}
