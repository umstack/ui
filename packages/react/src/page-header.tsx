import '@umstack/core/css/page-header'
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
import { createElement, useState, type HTMLAttributes, type MouseEvent, type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'

export type {
  PageHeaderBreadcrumb,
  PageHeaderHeadingLevel,
  PageHeaderOptions,
  PageHeaderTab,
  PageHeaderVariant,
}

export interface PageHeaderProps extends PageHeaderOptions, Omit<HTMLAttributes<HTMLElement>, 'title'> {
  actions?: ReactNode
  badge?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function PageHeader({
  title,
  subtitle,
  headingLevel = 1,
  backHref,
  backLabel,
  breadcrumbs,
  breadcrumbsLabel,
  tabs,
  tabsLabel,
  activeTab,
  defaultActiveTab,
  variant = 'bordered',
  sticky,
  onTabSelect,
  actions,
  badge,
  children,
  className,
  ref,
  ...rest
}: PageHeaderProps) {
  const i18n = useI18n()
  const isTabControlled = activeTab !== undefined
  const [internalTab, setInternalTab] = useState(defaultActiveTab)
  const resolvedTab = resolvePageHeaderActiveTab(tabs, activeTab, internalTab)
  const tabViews = resolvePageHeaderTabs(tabs, resolvedTab)
  const crumbs = resolvePageHeaderBreadcrumbs(breadcrumbs)
  const safeBack = safeNavigationHref(backHref)
  const level = normalizePageHeaderLevel(headingLevel)

  const handleTabClick = (tab: PageHeaderTab, event: MouseEvent<HTMLElement>) => {
    if (!acceptsSelection(event, tab.disabled)) return
    if (!isTabControlled) setInternalTab(tab.value)
    onTabSelect?.(tab.value, tab, event.nativeEvent)
  }

  return (
    <header
      {...rest}
      ref={ref}
      className={cls('page-header', className)}
      data-variant={variant}
      data-sticky={sticky ? 'true' : undefined}
      data-has-tabs={tabViews.length > 0 ? 'true' : 'false'}
    >
      {(safeBack || crumbs.length > 0) && (
        <div className="page-header-top">
          {safeBack && (
            <a className="page-header-back" href={safeBack}>
              <svg className="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {backLabel ?? i18n.t('navigation.back', 'Back')}
            </a>
          )}
          {crumbs.length > 0 && (
            <nav aria-label={breadcrumbsLabel ?? i18n.t('breadcrumbs.label', 'Breadcrumb')}>
              <ol className="page-header-breadcrumbs">
                {crumbs.map((crumb, index) => (
                  <li
                    key={`${crumb.label}-${index}`}
                    className="page-header-crumb"
                    data-current={crumb.current ? 'true' : undefined}
                    aria-current={crumb.current ? 'page' : undefined}
                  >
                    {crumb.href ? (
                      <a className="page-header-crumb-link" href={crumb.href}>{crumb.label}</a>
                    ) : (
                      <span>{crumb.label}</span>
                    )}
                    {!crumb.current && <span className="page-header-crumb-sep" aria-hidden="true">/</span>}
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      )}

      <div className="page-header-row">
        <div className="page-header-heading">
          <div className="page-header-title-row">
            {createElement(`h${level}`, { className: 'page-header-title' }, title)}
            {badge != null && <div className="page-header-badge">{badge}</div>}
          </div>
          {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
        </div>
        {actions != null && <div className="page-header-actions">{actions}</div>}
      </div>

      {children != null && <div className="page-header-extra">{children}</div>}

      {tabViews.length > 0 && (
        <nav className="page-header-tabs-nav" aria-label={tabsLabel ?? i18n.t('navigation.pageSections', 'Page sections')}>
          <ul className="page-header-tabs">
            {tabViews.map(view => (
              <li key={view.tab.value}>
                {view.tab.href !== undefined ? (
                  <a
                    className="page-header-tab"
                    href={view.href}
                    data-value={view.tab.value}
                    data-active={view.active ? 'true' : undefined}
                    data-disabled={view.disabled ? 'true' : undefined}
                    aria-current={view.active ? 'page' : undefined}
                    aria-disabled={view.disabled ? 'true' : undefined}
                    tabIndex={view.disabled ? -1 : undefined}
                    onClick={event => handleTabClick(view.tab, event)}
                  >
                    {view.tab.label}
                    {view.tab.badge !== undefined && view.tab.badge !== '' && (
                      <span className="page-header-tab-badge">{view.tab.badge}</span>
                    )}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="page-header-tab"
                    data-value={view.tab.value}
                    data-active={view.active ? 'true' : undefined}
                    data-disabled={view.disabled ? 'true' : undefined}
                    aria-current={view.active ? 'page' : undefined}
                    aria-disabled={view.disabled ? 'true' : undefined}
                    disabled={view.disabled}
                    onClick={event => handleTabClick(view.tab, event)}
                  >
                    {view.tab.label}
                    {view.tab.badge !== undefined && view.tab.badge !== '' && (
                      <span className="page-header-tab-badge">{view.tab.badge}</span>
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
