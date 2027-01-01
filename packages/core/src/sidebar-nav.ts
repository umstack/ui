import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'

export interface SidebarNavCollapseLabels {
  collapseLabel?: string
  expandLabel?: string
}

const sidebarNavLabels = /* @__PURE__ */ labelTable<Required<SidebarNavCollapseLabels>>(({ t }) => ({
  collapseLabel: t('sidebarNav.collapseLabel', 'Collapse navigation'),
  expandLabel: t('sidebarNav.expandLabel', 'Expand navigation'),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultSidebarNavLabels: Required<SidebarNavCollapseLabels> = /* @__PURE__ */ sidebarNavLabels()

/** Accessible label for the sidebar collapse toggle button. */
export function sidebarNavToggleLabel(collapsed: boolean, labels?: SidebarNavCollapseLabels, i18n?: I18nContextValue): string {
  const texts = sidebarNavLabels(undefined, i18n)
  return collapsed ? labels?.expandLabel ?? texts.expandLabel : labels?.collapseLabel ?? texts.collapseLabel
}

/**
 * Mirrors the text of each link and group onto a native `title` while the sidebar is folded to icons,
 * leaving author-supplied titles untouched and restoring on expand.
 */
export function syncSidebarNavTitles(nav: HTMLElement | null | undefined, collapsed: boolean): void {
  if (!nav) return
  for (const item of nav.querySelectorAll<HTMLElement>('.nav-link, .sidebar-nav-title')) {
    const automatic = item.dataset.sidebarAutoTitle === 'true'
    if (collapsed && (automatic || !item.hasAttribute('title'))) {
      const label = (item.querySelector('.nav-link-label') ?? item).textContent?.trim()
      if (label) {
        item.setAttribute('title', label)
        item.dataset.sidebarAutoTitle = 'true'
      }
    } else if (!collapsed && automatic) {
      item.removeAttribute('title')
      delete item.dataset.sidebarAutoTitle
    }
  }
}
