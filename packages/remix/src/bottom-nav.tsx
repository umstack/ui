import '@umstack/core/css/bottom-nav'
import { on } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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
import { useI18n } from './i18n.js'

export type { BottomNavItem, BottomNavOptions, BottomNavPosition }

export interface BottomNavProps extends BottomNavOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

export function BottomNav(handle: Handle<BottomNavProps>) {
  const i18n = useI18n(handle)
  let internalValue = handle.props.defaultValue

  const onNavKeyDown = on<HTMLElement, 'keydown'>('keydown', event => {
    handleBottomNavKeyDown(event, event.currentTarget)
  })

  const onNavClick = on<HTMLElement, 'click'>('click', event => {
    const target = (event.target as Element | null)?.closest<HTMLElement>('.bottom-nav-item')
    if (!target) return
    const itemValue = target.dataset.value
    const item = handle.props.items.find(entry => entry.value === itemValue)
    if (!item) return
    if (!acceptsSelection(event, item.disabled)) return
    if (handle.props.value === undefined) {
      internalValue = item.value
      void handle.update()
    }
    handle.props.onSelect?.(item.value, item, event)
  })

  return () => {
    const props = handle.props
    const activeValue = resolveBottomNavValue(props.items, props.value, internalValue)
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [onNavKeyDown, onNavClick, ...props.mix] : [onNavKeyDown, onNavClick, props.mix])
      : [onNavKeyDown, onNavClick]

    return (
      <nav
        class={cls('bottom-nav', props.class)}
        aria-label={props.label ?? i18n().t('navigation.bottom', 'Bottom navigation')}
        data-position={props.position ?? 'sticky'}
        mix={mix}
      >
        <ul class="bottom-nav-list">
          {props.items.map(item => {
            const disabled = Boolean(item.disabled)
            const active = !disabled && item.value === activeValue
            const href = disabled ? undefined : safeNavigationHref(item.href)
            const inner = (
              <>
                <span class="bottom-nav-icon-wrap">
                  {item.icon && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d={item.icon} />
                    </svg>
                  )}
                  {item.badge !== undefined && item.badge !== '' && (
                    <span class="bottom-nav-badge" aria-hidden="true">{item.badge}</span>
                  )}
                </span>
                <span class="bottom-nav-label">{item.label}</span>
                {item.badge !== undefined && item.badge !== '' && (
                  <span class="bottom-nav-sr"> ({item.badgeLabel ?? String(item.badge)})</span>
                )}
              </>
            )

            return (
              <li key={item.value} class="bottom-nav-entry">
                {item.href !== undefined ? (
                  <a
                    class="bottom-nav-item"
                    href={href}
                    data-value={item.value}
                    data-active={active ? 'true' : undefined}
                    data-disabled={disabled ? 'true' : undefined}
                    aria-current={active ? 'page' : undefined}
                    aria-disabled={disabled ? 'true' : undefined}
                    tabIndex={disabled ? -1 : undefined}
                  >
                    {inner}
                  </a>
                ) : (
                  <button
                    type="button"
                    class="bottom-nav-item"
                    data-value={item.value}
                    data-active={active ? 'true' : undefined}
                    data-disabled={disabled ? 'true' : undefined}
                    aria-current={active ? 'page' : undefined}
                    aria-disabled={disabled ? 'true' : undefined}
                    disabled={disabled}
                  >
                    {inner}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </nav>
    )
  }
}
