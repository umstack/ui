import { safeNavigationHref } from './bottom-nav.js'

export interface PageHeaderBreadcrumb {
  label: string
  href?: string
  current?: boolean
}

export interface PageHeaderTab {
  value: string
  label: string
  /** Renders a real `<a href>` when set, otherwise a `<button type="button">`. */
  href?: string
  badge?: string | number
  disabled?: boolean
}

export type PageHeaderHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6
export type PageHeaderVariant = 'default' | 'bordered'

export interface PageHeaderOptions {
  /** Main page heading text. */
  title: string
  /** Optional supporting summary beneath the title. */
  subtitle?: string
  /** Heading level 1..6. Defaults to 1. */
  headingLevel?: PageHeaderHeadingLevel
  /** Optional real back-link URL. */
  backHref?: string
  /** Back-link visible and accessible text. Defaults to "Back". */
  backLabel?: string
  /** Breadcrumb path items above the heading. */
  breadcrumbs?: readonly PageHeaderBreadcrumb[]
  /** Accessible name for the breadcrumb nav. Defaults to "Breadcrumb". */
  breadcrumbsLabel?: string
  /** Optional page-section navigation tabs along the bottom edge. */
  tabs?: readonly PageHeaderTab[]
  /** Accessible name for the tabs nav. Defaults to "Page sections". */
  tabsLabel?: string
  /** Controlled active tab value. */
  activeTab?: string
  /** Initial active tab value when uncontrolled. */
  defaultActiveTab?: string
  /** Visual border style. Defaults to "bordered". */
  variant?: PageHeaderVariant
  /** Sticks the header to the top of its scroll container. */
  sticky?: boolean
  /** Called when a tab is clicked. */
  onTabSelect?: (value: string, tab: PageHeaderTab, event: Event) => void
}

export interface PageHeaderBreadcrumbView {
  label: string
  href: string | undefined
  current: boolean
}

export interface PageHeaderTabView {
  tab: PageHeaderTab
  href: string | undefined
  active: boolean
  disabled: boolean
}

export function normalizePageHeaderLevel(level: number | undefined): PageHeaderHeadingLevel {
  if (level === 1 || level === 2 || level === 3 || level === 4 || level === 5 || level === 6) {
    return level
  }
  return 1
}

export function resolvePageHeaderBreadcrumbs(
  breadcrumbs: readonly PageHeaderBreadcrumb[] | undefined,
): PageHeaderBreadcrumbView[] {
  if (!breadcrumbs || breadcrumbs.length === 0) return []
  return breadcrumbs.map((crumb, index) => {
    const isLast = index === breadcrumbs.length - 1
    const current = crumb.current ?? isLast
    return {
      label: crumb.label,
      href: current ? undefined : safeNavigationHref(crumb.href),
      current,
    }
  })
}

export function resolvePageHeaderActiveTab(
  tabs: readonly PageHeaderTab[] | undefined,
  controlled: string | undefined,
  internal: string | undefined,
): string | undefined {
  if (!tabs || tabs.length === 0) return undefined
  if (controlled !== undefined) return controlled
  if (internal !== undefined && tabs.some(t => t.value === internal && !t.disabled)) return internal
  return tabs.find(t => !t.disabled)?.value
}

export function resolvePageHeaderTabs(
  tabs: readonly PageHeaderTab[] | undefined,
  activeValue: string | undefined,
): PageHeaderTabView[] {
  if (!tabs || tabs.length === 0) return []
  return tabs.map(tab => ({
    tab,
    href: tab.disabled ? undefined : safeNavigationHref(tab.href),
    active: !tab.disabled && tab.value === activeValue,
    disabled: Boolean(tab.disabled),
  }))
}
