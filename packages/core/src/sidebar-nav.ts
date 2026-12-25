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
 * Mirrors each nav link's text onto a native `title` while the sidebar is folded to icons,
 * leaving author-supplied titles untouched and restoring on expand.
 */
export function syncSidebarNavTitles(nav: HTMLElement | null | undefined, collapsed: boolean): void {
  if (!nav) return
  for (const link of nav.querySelectorAll<HTMLElement>('.nav-link')) {
    if (collapsed) {
      if (!link.hasAttribute('title')) {
        const label = link.querySelector<HTMLElement>('.nav-link-label')?.textContent?.trim()
          || link.textContent?.trim()
          || ''
        if (label) {
          link.setAttribute('title', label)
          link.dataset.sidebarAutoTitle = 'true'
        }
      }
    } else if (link.dataset.sidebarAutoTitle === 'true') {
      link.removeAttribute('title')
      delete link.dataset.sidebarAutoTitle
    }
  }
}
