import '@umstack/core/css/page-header'
import { on } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  acceptsSelection,
  cls,
  normalizePageHeaderLevel,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  resolvePageHeaderTabs,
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

export interface PageHeaderProps extends PageHeaderOptions {
  actions?: RemixNode
  badge?: RemixNode
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLElement>
}

function renderHeading(level: PageHeaderHeadingLevel, title: string) {
  switch (level) {
    case 2: return <h2 class="page-header-title">{title}</h2>
    case 3: return <h3 class="page-header-title">{title}</h3>
    case 4: return <h4 class="page-header-title">{title}</h4>
    case 5: return <h5 class="page-header-title">{title}</h5>
    case 6: return <h6 class="page-header-title">{title}</h6>
    default: return <h1 class="page-header-title">{title}</h1>
  }
}

export function PageHeader(handle: Handle<PageHeaderProps>) {
  const i18n = useI18n(handle)
  let internalTab = handle.props.defaultActiveTab

  const onTabsClick = on<HTMLElement, 'click'>('click', event => {
    const target = (event.target as Element | null)?.closest<HTMLElement>('.page-header-tab')
    if (!target) return
    const tab = handle.props.tabs?.find(entry => entry.value === target.dataset.value)
    if (!tab) return
    if (!acceptsSelection(event, tab.disabled)) return
    if (handle.props.activeTab === undefined) {
      internalTab = tab.value
      void handle.update()
    }
    handle.props.onTabSelect?.(tab.value, tab, event)
  })

  return () => {
    const props = handle.props
    const resolvedTab = resolvePageHeaderActiveTab(props.tabs, props.activeTab, internalTab)
    const tabViews = resolvePageHeaderTabs(props.tabs, resolvedTab)
    const crumbs = resolvePageHeaderBreadcrumbs(props.breadcrumbs)
    const safeBack = safeNavigationHref(props.backHref)
    const level = normalizePageHeaderLevel(props.headingLevel)

    return (
      <header
        class={cls('page-header', props.class)}
        data-variant={props.variant ?? 'bordered'}
        data-sticky={props.sticky ? 'true' : undefined}
        data-has-tabs={tabViews.length > 0 ? 'true' : 'false'}
        mix={props.mix}
      >
        {(safeBack || crumbs.length > 0) && (
          <div class="page-header-top">
            {safeBack && (
              <a class="page-header-back" href={safeBack}>
                <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                {props.backLabel ?? i18n().t('navigation.back', 'Back')}
              </a>
            )}
            {crumbs.length > 0 && (
              <nav aria-label={props.breadcrumbsLabel ?? i18n().t('breadcrumbs.label', 'Breadcrumb')}>
                <ol class="page-header-breadcrumbs">
                  {crumbs.map((crumb, index) => (
                    <li
                      key={`${crumb.label}-${index}`}
                      class="page-header-crumb"
                      data-current={crumb.current ? 'true' : undefined}
                      aria-current={crumb.current ? 'page' : undefined}
                    >
                      {crumb.href ? (
                        <a class="page-header-crumb-link" href={crumb.href}>{crumb.label}</a>
                      ) : (
                        <span>{crumb.label}</span>
                      )}
                      {!crumb.current && <span class="page-header-crumb-sep" aria-hidden="true">/</span>}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </div>
        )}

        <div class="page-header-row">
          <div class="page-header-heading">
            <div class="page-header-title-row">
              {renderHeading(level, props.title)}
              {props.badge != null && <div class="page-header-badge">{props.badge}</div>}
            </div>
            {props.subtitle && <p class="page-header-subtitle">{props.subtitle}</p>}
          </div>
          {props.actions != null && <div class="page-header-actions">{props.actions}</div>}
        </div>

        {props.children != null && <div class="page-header-extra">{props.children}</div>}

        {tabViews.length > 0 && (
          <nav class="page-header-tabs-nav" aria-label={props.tabsLabel ?? i18n().t('navigation.pageSections', 'Page sections')} mix={onTabsClick}>
            <ul class="page-header-tabs">
              {tabViews.map(view => (
                <li key={view.tab.value}>
                  {view.tab.href !== undefined ? (
                    <a
                      class="page-header-tab"
                      href={view.href}
                      data-value={view.tab.value}
                      data-active={view.active ? 'true' : undefined}
                      data-disabled={view.disabled ? 'true' : undefined}
                      aria-current={view.active ? 'page' : undefined}
                      aria-disabled={view.disabled ? 'true' : undefined}
                      tabIndex={view.disabled ? -1 : undefined}
                    >
                      {view.tab.label}
                      {view.tab.badge !== undefined && view.tab.badge !== '' && (
                        <span class="page-header-tab-badge">{view.tab.badge}</span>
                      )}
                    </a>
                  ) : (
                    <button
                      type="button"
                      class="page-header-tab"
                      data-value={view.tab.value}
                      data-active={view.active ? 'true' : undefined}
                      data-disabled={view.disabled ? 'true' : undefined}
                      aria-current={view.active ? 'page' : undefined}
                      aria-disabled={view.disabled ? 'true' : undefined}
                      disabled={view.disabled}
                    >
                      {view.tab.label}
                      {view.tab.badge !== undefined && view.tab.badge !== '' && (
                        <span class="page-header-tab-badge">{view.tab.badge}</span>
                      )}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    )
  }
}
