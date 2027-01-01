import '@umstack/core/css/bottom-nav'
import {
  acceptsSelection,
  cls,
  handleBottomNavKeyDown,
  resolveBottomNavValue,
  safeNavigationHref,
  type BottomNavItem,
  type BottomNavOptions,
  type BottomNavPosition,
} from '@umstack/core'
import { useState, type HTMLAttributes, type MouseEvent, type Ref } from 'react'
import { useI18n } from './i18n.js'

export type { BottomNavItem, BottomNavOptions, BottomNavPosition }

export interface BottomNavProps extends BottomNavOptions, Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'children' | 'defaultValue'> {
  ref?: Ref<HTMLElement>
}

export function BottomNav({
  items,
  label,
  value,
  defaultValue,
  position = 'sticky',
  onSelect,
  className,
  onKeyDown,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: BottomNavProps) {
  const i18n = useI18n()
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(defaultValue)
  const activeValue = resolveBottomNavValue(items, value, internalValue)

  const handleActivate = (item: BottomNavItem, event: MouseEvent<HTMLElement>) => {
    if (!acceptsSelection(event, item.disabled)) return
    if (!isControlled) setInternalValue(item.value)
    onSelect?.(item.value, item, event.nativeEvent)
  }

  return (
    <nav
      {...rest}
      ref={ref}
      className={cls('bottom-nav', className)}
      aria-label={ariaLabel ?? label ?? i18n.t('navigation.bottom', 'Bottom navigation')}
      data-position={position}
      onKeyDown={event => {
        onKeyDown?.(event)
        handleBottomNavKeyDown(event.nativeEvent, event.currentTarget)
      }}
    >
      <ul className="bottom-nav-list">
        {items.map(item => {
          const disabled = Boolean(item.disabled)
          const active = !disabled && item.value === activeValue
          const href = disabled ? undefined : safeNavigationHref(item.href)
          const content = (
            <>
              <span className="bottom-nav-icon-wrap">
                {item.icon && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={item.icon} />
                  </svg>
                )}
                {item.badge !== undefined && item.badge !== '' && (
                  <span className="bottom-nav-badge" aria-hidden="true">{item.badge}</span>
                )}
              </span>
              <span className="bottom-nav-label">{item.label}</span>
              {item.badge !== undefined && item.badge !== '' && (
                <span className="bottom-nav-sr"> ({item.badgeLabel ?? String(item.badge)})</span>
              )}
            </>
          )

          return (
            <li key={item.value} className="bottom-nav-entry">
              {item.href !== undefined ? (
                <a
                  className="bottom-nav-item"
                  href={href}
                  data-value={item.value}
                  data-active={active ? 'true' : undefined}
                  data-disabled={disabled ? 'true' : undefined}
                  aria-current={active ? 'page' : undefined}
                  aria-disabled={disabled ? 'true' : undefined}
                  tabIndex={disabled ? -1 : undefined}
                  onClick={event => handleActivate(item, event)}
                >
                  {content}
                </a>
              ) : (
                <button
                  type="button"
                  className="bottom-nav-item"
                  data-value={item.value}
                  data-active={active ? 'true' : undefined}
                  data-disabled={disabled ? 'true' : undefined}
                  aria-current={active ? 'page' : undefined}
                  aria-disabled={disabled ? 'true' : undefined}
                  disabled={disabled}
                  onClick={event => handleActivate(item, event)}
                >
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
