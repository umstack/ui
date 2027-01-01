import '@umstack/core/css/page-header'
import { createSignal, For, omit, Show, Switch, Match, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  acceptsSelection,
  cls,
  normalizePageHeaderLevel,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  safeNavigationHref,
  type PageHeaderBreadcrumb,
  type PageHeaderHeadingLevel,
  type PageHeaderOptions,
  type PageHeaderTab,
  type PageHeaderVariant,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type {
  PageHeaderBreadcrumb,
  PageHeaderHeadingLevel,
  PageHeaderOptions,
  PageHeaderTab,
  PageHeaderVariant,
}

export interface PageHeaderProps extends PageHeaderOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'title' | 'children' | 'class'> {
  class?: string
  actions?: JSX.Element
  badge?: JSX.Element
  children?: JSX.Element
}

export function PageHeader(props: PageHeaderProps) {
  const i18n = useI18n()
  const rest = omit(
    props,
    'title', 'subtitle', 'headingLevel', 'backHref', 'backLabel',
    'breadcrumbs', 'breadcrumbsLabel', 'tabs', 'tabsLabel',
    'activeTab', 'defaultActiveTab', 'variant', 'sticky', 'onTabSelect',
    'actions', 'badge', 'children', 'class',
  )

  const [internalTab, setInternalTab] = createSignal<string | undefined>(untrack(() => props.defaultActiveTab))
  const resolvedTab = () => resolvePageHeaderActiveTab(props.tabs, props.activeTab, internalTab())
  const crumbs = () => resolvePageHeaderBreadcrumbs(props.breadcrumbs)
  const safeBack = () => safeNavigationHref(props.backHref)
  const level = () => normalizePageHeaderLevel(props.headingLevel)

  const handleTabClick = (tab: PageHeaderTab, event: MouseEvent) => {
    if (!acceptsSelection(event, tab.disabled)) return
    if (untrack(() => props.activeTab) === undefined) setInternalTab(tab.value)
    untrack(() => props.onTabSelect)?.(tab.value, tab, event)
  }

  return (
    <header
      {...rest}
      class={cls('page-header', props.class)}
      data-variant={props.variant ?? 'bordered'}
      data-sticky={props.sticky ? 'true' : undefined}
      data-has-tabs={(props.tabs?.length ?? 0) > 0 ? 'true' : 'false'}
    >
      <Show when={safeBack() || crumbs().length > 0}>
        <div class="page-header-top">
          <Show when={safeBack()}>
            <a class="page-header-back" href={safeBack()}>
              <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {props.backLabel ?? i18n().t('navigation.back', 'Back')}
            </a>
          </Show>
          <Show when={crumbs().length > 0}>
            <nav aria-label={props.breadcrumbsLabel ?? i18n().t('breadcrumbs.label', 'Breadcrumb')}>
              <ol class="page-header-breadcrumbs">
                <For each={crumbs()}>{crumb => (
                  <li
                    class="page-header-crumb"
                    data-current={crumb.current ? 'true' : undefined}
                    aria-current={crumb.current ? 'page' : undefined}
                  >
                    <Show when={crumb.href} fallback={<span>{crumb.label}</span>}>
                      <a class="page-header-crumb-link" href={crumb.href}>{crumb.label}</a>
                    </Show>
                    <Show when={!crumb.current}>
                      <span class="page-header-crumb-sep" aria-hidden="true">/</span>
                    </Show>
                  </li>
                )}</For>
              </ol>
            </nav>
          </Show>
        </div>
      </Show>

      <div class="page-header-row">
        <div class="page-header-heading">
          <div class="page-header-title-row">
            <Switch fallback={<h1 class="page-header-title">{props.title}</h1>}>
              <Match when={level() === 2}><h2 class="page-header-title">{props.title}</h2></Match>
              <Match when={level() === 3}><h3 class="page-header-title">{props.title}</h3></Match>
              <Match when={level() === 4}><h4 class="page-header-title">{props.title}</h4></Match>
              <Match when={level() === 5}><h5 class="page-header-title">{props.title}</h5></Match>
              <Match when={level() === 6}><h6 class="page-header-title">{props.title}</h6></Match>
            </Switch>
            <Show when={props.badge != null}>
              <div class="page-header-badge">{props.badge}</div>
            </Show>
          </div>
          <Show when={props.subtitle}>
            <p class="page-header-subtitle">{props.subtitle}</p>
          </Show>
        </div>
        <Show when={props.actions != null}>
          <div class="page-header-actions">{props.actions}</div>
        </Show>
      </div>

      <Show when={props.children != null}>
        <div class="page-header-extra">{props.children}</div>
      </Show>

      <Show when={(props.tabs?.length ?? 0) > 0}>
        <nav class="page-header-tabs-nav" aria-label={props.tabsLabel ?? i18n().t('navigation.pageSections', 'Page sections')}>
          <ul class="page-header-tabs">
            <For each={props.tabs ?? []}>{tab => {
              const disabled = () => Boolean(tab.disabled)
              const active = () => !disabled() && tab.value === resolvedTab()
              const href = () => (disabled() ? undefined : safeNavigationHref(tab.href))
              return (
                <li>
                  <Show
                    when={tab.href !== undefined}
                    fallback={
                      <button
                        type="button"
                        class="page-header-tab"
                        data-value={tab.value}
                        data-active={active() ? 'true' : undefined}
                        data-disabled={disabled() ? 'true' : undefined}
                        aria-current={active() ? 'page' : undefined}
                        aria-disabled={disabled() ? 'true' : undefined}
                        disabled={disabled()}
                        onClick={event => handleTabClick(tab, event)}
                      >
                        {tab.label}
                        <Show when={tab.badge !== undefined && tab.badge !== ''}>
                          <span class="page-header-tab-badge">{tab.badge}</span>
                        </Show>
                      </button>
                    }
                  >
                    <a
                      class="page-header-tab"
                      href={href()}
                      data-value={tab.value}
                      data-active={active() ? 'true' : undefined}
                      data-disabled={disabled() ? 'true' : undefined}
                      aria-current={active() ? 'page' : undefined}
                      aria-disabled={disabled() ? 'true' : undefined}
                      tabindex={disabled() ? -1 : undefined}
                      onClick={event => handleTabClick(tab, event)}
                    >
                      {tab.label}
                      <Show when={tab.badge !== undefined && tab.badge !== ''}>
                        <span class="page-header-tab-badge">{tab.badge}</span>
                      </Show>
                    </a>
                  </Show>
                </li>
              )
            }}</For>
          </ul>
        </nav>
      </Show>
    </header>
  )
}
