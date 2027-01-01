import { createIconElement, iconChevronRight } from '@umstack/icons'
import { categories, registry } from '../registry'
import { BUILTIN_DOCS_PAGES, docsPageTitle } from '../docs-pages'
import { categoryLabel, t } from '../i18n'
import { el, clear } from '../ui'
import { SidebarState } from '../shell-sidebar-state'
import './sidebar.css'

export const DOCS_GROUP_KEY = '__docs__'

export interface SidebarHandle {
  dispose: () => void
  focusFirst: () => void
  setActive: (slug: string | null, options?: { scroll?: boolean }) => void
}

interface SidebarLinkEntry {
  key: string
  link: HTMLAnchorElement
}

interface SidebarGroup {
  key: string
  details: HTMLDetailsElement
  links: SidebarLinkEntry[]
}

export function renderSidebar(
  container: HTMLElement,
  state: SidebarState = new SidebarState(),
): SidebarHandle {
  clear(container)

  const listContainer = el('div', { className: 'sidebar__list' })
  container.append(listContainer)

  const groups: SidebarGroup[] = []
  let syncing = false

  function createGroup(
    key: string,
    label: string,
    count: number,
    entries: { key: string; href: string; label: string; status?: 'stable' | 'beta' | 'planned' }[],
    extraClass?: string,
  ): SidebarGroup {
    const icon = createIconElement(iconChevronRight, {
      size: 14,
      strokeWidth: 1.75,
      mirrorRtl: false,
      className: 'sidebar__chevron',
    })
    const summary = el(
      'summary',
      { className: 'sidebar__category' },
      icon,
      el('span', { className: 'sidebar__category-label' }, label),
      el('span', { className: 'sidebar__count' }, String(count)),
    )
    const itemsContainer = el('div', { className: 'sidebar__items' })
    const links: SidebarLinkEntry[] = []

    for (const item of entries) {
      const statusNode = item.status && item.status !== 'stable'
        ? el('span', { className: `sidebar__status sidebar__status--${item.status}` }, t(`status.${item.status}`))
        : null
      const link = el(
        'a',
        { className: 'sidebar__item', href: item.href },
        el('span', { className: 'sidebar__item-label' }, item.label),
        statusNode,
      ) as HTMLAnchorElement
      links.push({ key: item.key, link })
      itemsContainer.append(link)
    }

    const detailsClass = extraClass ? `sidebar__group ${extraClass}` : 'sidebar__group'
    const details = el('details', { className: detailsClass }, summary, itemsContainer) as HTMLDetailsElement
    details.open = !state.isCollapsed(key, '')

    details.addEventListener('toggle', () => {
      if (syncing) return
      if (details.open) {
        state.collapsedCategories.delete(key)
      } else {
        state.collapsedCategories.add(key)
      }
    })

    listContainer.append(details)
    const group: SidebarGroup = { key, details, links }
    groups.push(group)
    return group
  }

  // Docs section sits cleanly at the top as a native <details> disclosure.
  createGroup(
    DOCS_GROUP_KEY,
    t('nav.docs'),
    BUILTIN_DOCS_PAGES.length,
    BUILTIN_DOCS_PAGES.map((page) => ({
      key: page.route,
      href: `#${page.route}`,
      label: docsPageTitle(page.route),
    })),
    'sidebar__group--docs',
  )

  for (const category of categories) {
    const components = registry.filter((entry) => entry.category === category)
    if (components.length === 0) continue
    createGroup(
      category,
      categoryLabel(category),
      components.length,
      components.map((entry) => ({
        key: entry.slug,
        href: `#${entry.slug}`,
        label: entry.name,
        status: entry.status,
      })),
    )
  }

  function onScroll() {
    state.scrollTop = container.scrollTop
  }

  container.addEventListener('scroll', onScroll, { passive: true })
  container.scrollTop = state.scrollTop

  return {
    dispose() {
      state.scrollTop = container.scrollTop
      container.removeEventListener('scroll', onScroll)
    },
    focusFirst() {
      const firstFocusable = container.querySelector<HTMLElement>('a.sidebar__item.active, summary.sidebar__category, a.sidebar__item')
      if (firstFocusable) firstFocusable.focus()
    },
    setActive(activeKey: string | null, options?: { scroll?: boolean }) {
      let activeLink: HTMLAnchorElement | null = null
      let activeGroupOpen = false

      for (const group of groups) {
        let groupHasActive = false
        for (const { key, link } of group.links) {
          const isActive = activeKey !== null && key === activeKey
          link.classList.toggle('active', isActive)
          if (isActive) {
            link.setAttribute('aria-current', 'page')
            activeLink = link
            groupHasActive = true
          } else {
            link.removeAttribute('aria-current')
          }
        }
        group.details.toggleAttribute('data-has-active', groupHasActive)
        if (groupHasActive) {
          if (group.key === DOCS_GROUP_KEY && !group.details.open) {
            syncing = true
            group.details.open = true
            syncing = false
          }
          activeGroupOpen = group.details.open
        }
      }

      const shouldScroll = options !== undefined && options.scroll === true
      if (
        shouldScroll &&
        activeLink &&
        activeGroupOpen &&
        !container.inert &&
        typeof activeLink.scrollIntoView === 'function'
      ) {
        activeLink.scrollIntoView({ block: 'nearest' })
        state.scrollTop = container.scrollTop
      }
    },
  }
}
