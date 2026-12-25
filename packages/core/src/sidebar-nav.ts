export interface SidebarNavCollapseLabels {
  collapseLabel?: string
  expandLabel?: string
}

export const defaultSidebarNavLabels: Required<SidebarNavCollapseLabels> = {
  collapseLabel: 'Collapse navigation',
  expandLabel: 'Expand navigation',
}

/** Accessible label for the sidebar collapse toggle button. */
export function sidebarNavToggleLabel(collapsed: boolean, labels?: SidebarNavCollapseLabels): string {
  return collapsed
    ? (labels?.expandLabel ?? defaultSidebarNavLabels.expandLabel)
    : (labels?.collapseLabel ?? defaultSidebarNavLabels.collapseLabel)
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
