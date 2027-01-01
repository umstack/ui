import '@umstack/core/css/bottom-nav'
import { createSignal, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

export interface BottomNavProps extends BottomNavOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect' | 'children' | 'class'> {
  class?: string
}

export function BottomNav(props: BottomNavProps) {
  const i18n = useI18n()
  const rest = omit(props, 'items', 'label', 'value', 'defaultValue', 'position', 'onSelect', 'class', 'aria-label')
  const [internalValue, setInternalValue] = createSignal<string | undefined>(untrack(() => props.defaultValue))
  const activeValue = () => resolveBottomNavValue(props.items, props.value, internalValue())

  const handleActivate = (item: BottomNavItem, event: MouseEvent) => {
    if (!acceptsSelection(event, item.disabled)) return
    if (untrack(() => props.value) === undefined) setInternalValue(item.value)
    untrack(() => props.onSelect)?.(item.value, item, event)
  }

  return (
    <nav
      {...rest}
      class={cls('bottom-nav', props.class)}
      aria-label={props['aria-label'] ?? props.label ?? i18n().t('navigation.bottom', 'Bottom navigation')}
      data-position={props.position ?? 'sticky'}
      onKeyDown={event => handleBottomNavKeyDown(event, event.currentTarget)}
    >
      <ul class="bottom-nav-list">
        <For each={props.items}>{item => {
          const disabled = () => Boolean(item.disabled)
          const active = () => !disabled() && item.value === activeValue()
          const href = () => (disabled() ? undefined : safeNavigationHref(item.href))
          const content = () => (
            <>
              <span class="bottom-nav-icon-wrap">
                <Show when={item.icon}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d={item.icon} />
                  </svg>
                </Show>
                <Show when={item.badge !== undefined && item.badge !== ''}>
                  <span class="bottom-nav-badge" aria-hidden="true">{item.badge}</span>
                </Show>
              </span>
              <span class="bottom-nav-label">{item.label}</span>
              <Show when={item.badge !== undefined && item.badge !== ''}>
                <span class="bottom-nav-sr"> ({item.badgeLabel ?? String(item.badge)})</span>
              </Show>
            </>
          )
          return (
            <li class="bottom-nav-entry">
              <Show
                when={item.href !== undefined}
                fallback={
                  <button
                    type="button"
                    class="bottom-nav-item"
                    data-value={item.value}
                    data-active={active() ? 'true' : undefined}
                    data-disabled={disabled() ? 'true' : undefined}
                    aria-current={active() ? 'page' : undefined}
                    aria-disabled={disabled() ? 'true' : undefined}
                    disabled={disabled()}
                    onClick={event => handleActivate(item, event)}
                  >
                    {content()}
                  </button>
                }
              >
                <a
                  class="bottom-nav-item"
                  href={href()}
                  data-value={item.value}
                  data-active={active() ? 'true' : undefined}
                  data-disabled={disabled() ? 'true' : undefined}
                  aria-current={active() ? 'page' : undefined}
                  aria-disabled={disabled() ? 'true' : undefined}
                  tabindex={disabled() ? -1 : undefined}
                  onClick={event => handleActivate(item, event)}
                >
                  {content()}
                </a>
              </Show>
            </li>
          )
        }}</For>
      </ul>
    </nav>
  )
}
