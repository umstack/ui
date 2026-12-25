import '@umstack/core/css/account-switcher'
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
import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useMergedRef } from './merge-refs.js'

export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions }

export interface AccountSwitcherProps
  extends AccountSwitcherOptions, Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children' | 'defaultValue'> {
  ref?: Ref<HTMLDivElement>
}

export function AccountSwitcher(props: AccountSwitcherProps) {
  const {
    items,
    actions,
    value,
    defaultValue,
    label,
    searchable,
    labels,
    onSelect,
    onAction,
    className,
    ref,
    ...rest
  } = props

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const activeValue = resolveAccountSwitcherValue(items, value, internalValue)
  const view = buildAccountSwitcherView({ items, actions, value, defaultValue, label, searchable, labels }, activeValue, query)

  const rootRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<AccountSwitcherController | null>(null)
  const labelsRef = useRef(view.labels)
  labelsRef.current = view.labels

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const controller = new AccountSwitcherController({
      root,
      onOpenChange: next => {
        setOpen(next)
        if (!next) setQuery('')
      },
      getLabels: () => labelsRef.current,
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  const triggerLabel = label ?? view.labels.switcher

  const handleSelect = (item: AccountSwitcherItem, event: Event) => {
    if (item.disabled) {
      event.preventDefault()
      return
    }
    if (!isControlled) setInternalValue(item.value)
    controllerRef.current?.announceSelection(item.name)
    controllerRef.current?.setOpen(false, false)
    setOpen(false)
    setQuery('')
    onSelect?.(item.value, item, event)
  }

  const handleAction = (action: AccountSwitcherAction, event: Event) => {
    if (action.disabled) {
      event.preventDefault()
      return
    }
    controllerRef.current?.setOpen(false, false)
    setOpen(false)
    setQuery('')
    onAction?.(action.value, action, event)
  }

  return (
    <div {...rest} ref={mergedRef} className={cls('account-switcher', className)}>
      <button
        type="button"
        className="account-switcher-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => controllerRef.current?.setOpen(!open, false)}
      >
        <span className="account-switcher-avatar" aria-hidden="true">
          {view.activeItem?.avatar ? <img src={view.activeItem.avatar} alt="" /> : view.activeInitials}
        </span>
        <span className="account-switcher-meta">
          <span className="account-switcher-name">{view.activeItem?.name ?? triggerLabel}</span>
          {view.activeItem?.subtitle && <span className="account-switcher-subtitle">{view.activeItem.subtitle}</span>}
        </span>
        <svg className="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div className="account-switcher-panel" role="menu" aria-label={triggerLabel} hidden={!open}>
        {view.showSearch && (
          <input
            type="search"
            className="account-switcher-search"
            aria-label={view.labels.search}
            placeholder={view.labels.search}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        )}
        {view.totalMatches === 0 ? (
          <p className="account-switcher-empty">{view.labels.empty}</p>
        ) : (
          view.groups.map(group => (
            <div key={group.name || '__default'} className="account-switcher-group" role="group" aria-label={group.name || undefined}>
              {group.name && <div className="account-switcher-group-label">{group.name}</div>}
              {group.items.map(entry => {
                const inner = (
                  <>
                    <span className="account-switcher-avatar" aria-hidden="true">
                      {entry.item.avatar ? <img src={entry.item.avatar} alt="" /> : entry.initials}
                    </span>
                    <span className="account-switcher-meta">
                      <span className="account-switcher-name">{entry.item.name}</span>
                      {entry.item.subtitle && <span className="account-switcher-subtitle">{entry.item.subtitle}</span>}
                    </span>
                    {entry.item.badge && <span className="account-switcher-badge">{entry.item.badge}</span>}
                    {entry.active && (
                      <svg className="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    )}
                  </>
                )
                return entry.item.href !== undefined ? (
                  <a
                    key={entry.item.value}
                    role="menuitemradio"
                    aria-checked={entry.active}
                    className="account-switcher-option"
                    href={entry.href}
                    data-value={entry.item.value}
                    data-active={entry.active ? 'true' : undefined}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    tabIndex={-1}
                    onClick={e => handleSelect(entry.item, e.nativeEvent)}
                  >
                    {inner}
                  </a>
                ) : (
                  <button
                    key={entry.item.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={entry.active}
                    className="account-switcher-option"
                    data-value={entry.item.value}
                    data-active={entry.active ? 'true' : undefined}
                    data-disabled={entry.disabled ? 'true' : undefined}
                    aria-disabled={entry.disabled ? 'true' : undefined}
                    disabled={entry.disabled}
                    tabIndex={-1}
                    onClick={e => handleSelect(entry.item, e.nativeEvent)}
                  >
                    {inner}
                  </button>
                )
              })}
            </div>
          ))
        )}
        {view.actions.length > 0 && (
          <div className="account-switcher-actions" role="group" aria-label={view.labels.actions}>
            {view.actions.map(entry =>
              entry.action.href !== undefined ? (
                <a
                  key={entry.action.value}
                  role="menuitem"
                  className="account-switcher-action"
                  href={entry.href}
                  data-action={entry.action.value}
                  data-disabled={entry.disabled ? 'true' : undefined}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  tabIndex={-1}
                  onClick={e => handleAction(entry.action, e.nativeEvent)}
                >
                  {entry.action.label}
                </a>
              ) : (
                <button
                  key={entry.action.value}
                  type="button"
                  role="menuitem"
                  className="account-switcher-action"
                  data-action={entry.action.value}
                  data-disabled={entry.disabled ? 'true' : undefined}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  disabled={entry.disabled}
                  tabIndex={-1}
                  onClick={e => handleAction(entry.action, e.nativeEvent)}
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
