import { afterEach, describe, expect, it, vi } from 'vitest'

export interface SidebarNavCollapseProps {
  label: string
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  collapseLabel?: string
  expandLabel?: string
  onCollapsedChange?: (collapsed: boolean) => void
}

export interface MountedContract<P> {
  container: HTMLElement
  update: (props: P) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export function sidebarNavCollapseContract(
  adapter: string,
  mount: (props: SidebarNavCollapseProps) => MountedContract<SidebarNavCollapseProps> | Promise<MountedContract<SidebarNavCollapseProps>>,
) {
  let view: MountedContract<SidebarNavCollapseProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`SidebarNav icon folding (${adapter})`, () => {
    it('folds and unfolds uncontrollably while keeping real links and auto titles', async () => {
      const onCollapsedChange = vi.fn()
      view = await mount({
        label: 'Primary navigation',
        collapsible: true,
        collapseLabel: 'Fold sidebar',
        expandLabel: 'Unfold sidebar',
        onCollapsedChange,
      })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.sidebar-nav')!
      const toggle = nav.querySelector<HTMLButtonElement>('button.sidebar-nav-toggle')!
      expect(nav.dataset.collapsed).toBeUndefined()
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      expect(toggle.getAttribute('aria-label')).toBe('Fold sidebar')

      toggle.click()
      await view.flush()

      expect(onCollapsedChange).toHaveBeenCalledWith(true)
      expect(nav.dataset.collapsed).toBe('true')
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(toggle.getAttribute('aria-label')).toBe('Unfold sidebar')
      const firstLink = nav.querySelector<HTMLAnchorElement>('a.nav-link')!
      expect(firstLink.getAttribute('href')).toBe('/courses')
      expect(firstLink.getAttribute('title')).toBeTruthy()

      toggle.click()
      await view.flush()

      expect(onCollapsedChange).toHaveBeenLastCalledWith(false)
      expect(nav.dataset.collapsed).toBeUndefined()
      expect(firstLink.hasAttribute('title')).toBe(false)
    })

    it('honors controlled collapsed state when the owner rejects a toggle', async () => {
      const onCollapsedChange = vi.fn()
      view = await mount({
        label: 'Primary navigation',
        collapsible: true,
        collapsed: true,
        onCollapsedChange,
      })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.sidebar-nav')!
      const toggle = nav.querySelector<HTMLButtonElement>('button.sidebar-nav-toggle')!
      expect(nav.dataset.collapsed).toBe('true')
      expect(toggle.getAttribute('aria-expanded')).toBe('false')

      toggle.click()
      await view.flush()

      expect(onCollapsedChange).toHaveBeenCalledWith(false)
      expect(nav.dataset.collapsed).toBe('true')

      await view.update({ label: 'Primary navigation', collapsible: true, collapsed: false, onCollapsedChange })
      await view.flush()
      expect(nav.dataset.collapsed).toBeUndefined()
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
    })
  })
}

export interface BreadcrumbsCollapseContractProps {
  'aria-label'?: string
  maxItems?: number
  itemsBeforeCollapse?: number
  itemsAfterCollapse?: number
  expandLabel?: string
  collapsedMenuLabel?: string
}

export function breadcrumbsCollapseContract(
  adapter: string,
  mount: (props: BreadcrumbsCollapseContractProps) => MountedContract<BreadcrumbsCollapseContractProps> | Promise<MountedContract<BreadcrumbsCollapseContractProps>>,
) {
  let view: MountedContract<BreadcrumbsCollapseContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`Breadcrumbs short path menu (${adapter})`, () => {
    it('names the navigation with aria-label, so that a page can have two paths', async () => {
      view = await mount({ 'aria-label': 'Course path' })
      await view.flush()
      const nav = view.container.querySelector('nav')!
      expect(nav.getAttribute('aria-label')).toBe('Course path')
      expect(nav.querySelector('ol')!.hasAttribute('aria-label')).toBe(false)
    })

    it('collapses middle items into a real-link menu with keyboard navigation and Escape focus return', async () => {
      view = await mount({
        maxItems: 3,
        itemsBeforeCollapse: 1,
        itemsAfterCollapse: 2,
        expandLabel: 'Show hidden path',
        collapsedMenuLabel: 'Hidden path',
      })
      await view.flush()

      const ol = view.container.querySelector<HTMLOListElement>('ol.breadcrumbs')!
      const hidden = ol.querySelectorAll<HTMLElement>('[data-breadcrumb-collapsed="true"]')
      expect(hidden.length).toBe(2)

      const trigger = ol.querySelector<HTMLButtonElement>('button.breadcrumb-ellipsis')!
      expect(trigger.getAttribute('aria-label')).toBe('Show hidden path')
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      trigger.click()
      await view.flush()

      const menu = ol.querySelector<HTMLElement>('.breadcrumb-overflow-menu[role="menu"]')!
      expect(menu.hidden).toBe(false)
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]'))
      expect(links.length).toBe(2)
      expect(links[0]!.getAttribute('href')).toBe('/university/faculty')
      expect(links[1]!.getAttribute('href')).toBe('/university/faculty/dept')
      expect(document.activeElement).toBe(links[0])

      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      expect(document.activeElement).toBe(links[1])

      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      expect(menu.hidden).toBe(true)
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(trigger)

      await view.update({ maxItems: undefined })
      await view.flush()
      expect(ol.querySelector('button.breadcrumb-ellipsis')).toBeNull()
      expect(ol.querySelectorAll('[data-breadcrumb-collapsed="true"]').length).toBe(0)
    })
  })
}
