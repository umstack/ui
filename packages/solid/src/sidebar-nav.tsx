import { createEffect, createSignal, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { sidebarNavToggleLabel, syncSidebarNavTitles, type SidebarNavGroupOptions, type SidebarNavOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sidebar-nav'

export interface SidebarNavProps extends SidebarNavOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'children'> {
  children?: JSX.Element
}

export function SidebarNav(props: SidebarNavProps) {
  const i18n = useI18n()
  const rest = omit(
    props,
    'label', 'aria-label', 'class', 'children',
    'collapsed', 'defaultCollapsed', 'collapsible', 'collapseLabel', 'expandLabel', 'onCollapsedChange',
  )
  const [internalCollapsed, setInternalCollapsed] = createSignal(untrack(() => Boolean(props.defaultCollapsed)))
  const resolvedCollapsed = () => (props.collapsed !== undefined ? props.collapsed : internalCollapsed())
  let navEl: HTMLElement | undefined

  createEffect(resolvedCollapsed, collapsed => {
    syncSidebarNavTitles(navEl, collapsed)
  })

  const handleToggle = () => {
    const next = !resolvedCollapsed()
    if (props.collapsed === undefined) setInternalCollapsed(next)
    props.onCollapsedChange?.(next)
  }

  return (
    <nav
      {...rest}
      ref={el => { navEl = el; syncSidebarNavTitles(el, untrack(resolvedCollapsed)) }}
      class={['sidebar-nav', props.class]}
      aria-label={props['aria-label'] ?? props.label}
      data-collapsible={props.collapsible ? 'true' : undefined}
      data-collapsed={resolvedCollapsed() ? 'true' : undefined}
    >
      <Show when={props.collapsible}>
        <button
          type="button"
          class="sidebar-nav-toggle"
          aria-expanded={resolvedCollapsed() ? 'false' : 'true'}
          aria-label={sidebarNavToggleLabel(resolvedCollapsed(), {
            collapseLabel: props.collapseLabel,
            expandLabel: props.expandLabel,
          }, i18n())}
          onClick={handleToggle}
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </Show>
      {props.children}
    </nav>
  )
}

export interface SidebarNavGroupProps extends SidebarNavGroupOptions, Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, 'title' | 'children'> {
  children?: JSX.Element
}

export function SidebarNavGroup(props: SidebarNavGroupProps) {
  const rest = omit(props, 'title', 'defaultOpen', 'class', 'children')
  const initialOpen = untrack(() => Boolean(props.defaultOpen))
  return (
    <details
      {...rest}
      class={['sidebar-nav-group', props.class]}
      open={initialOpen || undefined}
    >
      <summary class="sidebar-nav-title">{props.title}</summary>
      <div class="sidebar-nav-items">{props.children}</div>
    </details>
  )
}
