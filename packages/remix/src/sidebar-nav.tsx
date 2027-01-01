import { on, ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, sidebarNavToggleLabel, syncSidebarNavTitles } from '@umstack/core'
import type { SidebarNavGroupOptions, SidebarNavOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sidebar-nav'

export interface SidebarNavProps extends SidebarNavOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function SidebarNav(handle: Handle<SidebarNavProps>) {
  const i18n = useI18n(handle)
  let internalCollapsed = Boolean(handle.props.defaultCollapsed)
  let navNode: HTMLElement | undefined

  const bindNav = ref((node: HTMLElement, signal) => {
    navNode = node
    const resolved = handle.props.collapsed ?? internalCollapsed
    syncSidebarNavTitles(node, resolved)
    signal.addEventListener('abort', () => { navNode = undefined }, { once: true })
  })

  const handleToggle = on<HTMLButtonElement, 'click'>('click', () => {
    const props = handle.props
    const resolved = props.collapsed ?? internalCollapsed
    const next = !resolved
    if (props.collapsed === undefined) {
      internalCollapsed = next
      void handle.update()
    }
    props.onCollapsedChange?.(next)
  })

  return () => {
    const props = handle.props
    const resolvedCollapsed = props.collapsed ?? internalCollapsed
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindNav, ...props.mix] : [bindNav, props.mix])
      : bindNav
    handle.queueTask(() => syncSidebarNavTitles(navNode, resolvedCollapsed))
    return (
      <nav
        class={cls('sidebar-nav', props.class)}
        aria-label={props.label}
        data-collapsible={props.collapsible ? 'true' : undefined}
        data-collapsed={resolvedCollapsed ? 'true' : undefined}
        mix={mix}
      >
        {props.collapsible && (
          <button
            type="button"
            class="sidebar-nav-toggle"
            aria-expanded={!resolvedCollapsed ? 'true' : 'false'}
            aria-label={sidebarNavToggleLabel(resolvedCollapsed, {
              collapseLabel: props.collapseLabel,
              expandLabel: props.expandLabel,
            }, i18n())}
            mix={handleToggle}
          >
            <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}
        {props.children}
      </nav>
    )
  }
}

export interface SidebarNavGroupProps extends SidebarNavGroupOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDetailsElement>
}

export function SidebarNavGroup(handle: Handle<SidebarNavGroupProps>) {
  let opened = Boolean(handle.props.defaultOpen)
  const handleToggle = on<HTMLDetailsElement, 'toggle'>('toggle', event => {
    opened = event.currentTarget.open
  })

  return () => {
    const props = handle.props
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [...props.mix, handleToggle] : [props.mix, handleToggle])
      : handleToggle

    return (
      <details
        class={cls('sidebar-nav-group', props.class)}
        open={opened || undefined}
        mix={mix}
      >
        <summary class="sidebar-nav-title">{props.title}</summary>
        <div class="sidebar-nav-items">{props.children}</div>
      </details>
    )
  }
}
