import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppFrameLabels, BottomNavItem, PageHeaderBreadcrumb, PageHeaderTab } from '../src/index.js'

export interface ContractView<P> {
  container: HTMLElement
  update: (props: Partial<P>) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface AppFrameContractProps {
  label?: string
  mainId?: string
  collapsible?: boolean
  sidebarCollapsed?: boolean
  defaultSidebarCollapsed?: boolean
  mobileMenuOpen?: boolean
  defaultMobileMenuOpen?: boolean
  labels?: Partial<AppFrameLabels>
  onSidebarCollapsedChange?: (collapsed: boolean) => void
  onMobileMenuOpenChange?: (open: boolean) => void
}

export function appFrameContract(
  adapter: string,
  mount: (props: AppFrameContractProps) => ContractView<AppFrameContractProps> | Promise<ContractView<AppFrameContractProps>>,
) {
  let view: ContractView<AppFrameContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  /** jsdom has a wide window, where the menu is an ordinary column. */
  const usePhone = () => vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))

  describe(`AppFrame (${adapter})`, () => {
    it('renders landmarks, skip link, desktop sidebar folding, and mobile drawer open/Escape close', async () => {
      usePhone()
      const onSidebarCollapsedChange = vi.fn()
      const onMobileMenuOpenChange = vi.fn()
      view = await mount({
        label: 'University portal',
        mainId: 'portal-main',
        collapsible: true,
        onSidebarCollapsedChange,
        onMobileMenuOpenChange,
      })
      await view.flush()

      const root = view.container.querySelector<HTMLElement>('.app-frame')!
      const skip = root.querySelector<HTMLAnchorElement>('a.app-frame-skip')!
      const main = root.querySelector<HTMLElement>('main.app-frame-main')!
      const header = root.querySelector<HTMLElement>('header.app-frame-header')!
      const sidebar = root.querySelector<HTMLElement>('aside.app-frame-sidebar')!
      expect(skip.getAttribute('href')).toBe('#portal-main')
      expect(main.id).toBe('portal-main')
      expect(header).toBeTruthy()
      expect(sidebar.querySelector('a[href="/courses"]')).toBeTruthy()

      const collapseBtn = root.querySelector<HTMLButtonElement>('button.app-frame-sidebar-toggle')!
      expect(collapseBtn.getAttribute('aria-expanded')).toBe('true')
      collapseBtn.click()
      await view.flush()
      expect(onSidebarCollapsedChange).toHaveBeenCalledWith(true)
      expect(root.dataset.sidebarCollapsed).toBe('true')
      expect(collapseBtn.getAttribute('aria-expanded')).toBe('false')

      const menuBtn = root.querySelector<HTMLButtonElement>('button.app-frame-menu-toggle')!
      expect(menuBtn.getAttribute('aria-expanded')).toBe('false')
      menuBtn.click()
      await view.flush()
      expect(onMobileMenuOpenChange).toHaveBeenCalledWith(true)
      expect(root.dataset.mobileOpen).toBe('true')
      expect(menuBtn.getAttribute('aria-expanded')).toBe('true')

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(onMobileMenuOpenChange).toHaveBeenLastCalledWith(false)
      expect(root.dataset.mobileOpen).toBeUndefined()
      expect(document.activeElement).toBe(menuBtn)
    })

    it('names the frame, keeps the page behind the phone menu unreachable, and closes it once', async () => {
      usePhone()
      const onMobileMenuOpenChange = vi.fn()
      view = await mount({ label: 'University portal', defaultMobileMenuOpen: true, onMobileMenuOpenChange })
      await view.flush()
      const root = view.container.querySelector<HTMLElement>('.app-frame')!
      const main = root.querySelector<HTMLElement>('main')!
      // A name needs a role to be announced.
      expect(root.getAttribute('role')).toBe('group')
      expect(main.hasAttribute('inert')).toBe(true)
      expect(document.activeElement).toBe(root.querySelector('.app-frame-drawer-close'))

      root.querySelector<HTMLButtonElement>('.app-frame-backdrop')!.click()
      await view.flush()
      expect(onMobileMenuOpenChange.mock.calls).toEqual([[false]])
      expect(main.hasAttribute('inert')).toBe(false)
      expect(document.activeElement).toBe(root.querySelector('.app-frame-menu-toggle'))
    })

    it('respects controlled sidebarCollapsed and mobileMenuOpen when owner rejects changes', async () => {
      const onSidebarCollapsedChange = vi.fn()
      const onMobileMenuOpenChange = vi.fn()
      view = await mount({
        collapsible: true,
        sidebarCollapsed: false,
        mobileMenuOpen: false,
        onSidebarCollapsedChange,
        onMobileMenuOpenChange,
      })
      await view.flush()

      const root = view.container.querySelector<HTMLElement>('.app-frame')!
      root.querySelector<HTMLButtonElement>('button.app-frame-sidebar-toggle')!.click()
      root.querySelector<HTMLButtonElement>('button.app-frame-menu-toggle')!.click()
      await view.flush()

      expect(onSidebarCollapsedChange).toHaveBeenCalledWith(true)
      expect(onMobileMenuOpenChange).toHaveBeenCalledWith(true)
      expect(root.dataset.sidebarCollapsed).toBeUndefined()
      expect(root.dataset.mobileOpen).toBeUndefined()

      await view.update({ sidebarCollapsed: true, mobileMenuOpen: true })
      await view.flush()
      expect(root.dataset.sidebarCollapsed).toBe('true')
      expect(root.dataset.mobileOpen).toBe('true')
    })
  })
}

export interface BottomNavContractProps {
  items: readonly BottomNavItem[]
  label?: string
  value?: string
  defaultValue?: string
  position?: 'sticky' | 'fixed' | 'static'
  onSelect?: (value: string, item: BottomNavItem, event: Event) => void
}

export const sampleBottomNavItems: BottomNavItem[] = [
  { value: 'home', label: 'Home', href: '#home', icon: 'M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3Z' },
  { value: 'courses', label: 'Courses', href: '#courses', badge: 3, badgeLabel: '3 unread' },
  { value: 'locked', label: 'Admin', href: '#admin', disabled: true },
  { value: 'more', label: 'More' },
]

export function bottomNavContract(
  adapter: string,
  mount: (props: BottomNavContractProps) => ContractView<BottomNavContractProps> | Promise<ContractView<BottomNavContractProps>>,
) {
  let view: ContractView<BottomNavContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`BottomNav (${adapter})`, () => {
    it('renders real links and buttons, badges, aria-current, disabled semantics, and arrow navigation', async () => {
      const onSelect = vi.fn((_v: string, _item: BottomNavItem, event: Event) => event.preventDefault())
      view = await mount({
        items: sampleBottomNavItems,
        label: 'Phone navigation',
        defaultValue: 'home',
        onSelect,
      })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.bottom-nav')!
      expect(nav.getAttribute('aria-label')).toBe('Phone navigation')

      const homeLink = nav.querySelector<HTMLAnchorElement>('a.bottom-nav-item[href="#home"]')!
      expect(homeLink.getAttribute('aria-current')).toBe('page')
      expect(homeLink.dataset.active).toBe('true')

      const coursesLink = nav.querySelector<HTMLAnchorElement>('a.bottom-nav-item[href="#courses"]')!
      expect(coursesLink.querySelector('.bottom-nav-badge')?.textContent).toBe('3')
      expect(coursesLink.querySelector('.bottom-nav-sr')?.textContent).toContain('3 unread')

      const disabledItem = nav.querySelector<HTMLElement>('[data-value="locked"]')!
      expect(disabledItem.getAttribute('aria-disabled')).toBe('true')
      expect(disabledItem.getAttribute('href')).toBeNull()

      const moreBtn = nav.querySelector<HTMLButtonElement>('button.bottom-nav-item[data-value="more"]')!
      expect(moreBtn.type).toBe('button')

      coursesLink.click()
      await view.flush()
      expect(onSelect).toHaveBeenCalledWith('courses', sampleBottomNavItems[1], expect.any(Event))
      expect(coursesLink.getAttribute('aria-current')).toBe('page')
      expect(homeLink.getAttribute('aria-current')).toBeNull()

      disabledItem.click()
      await view.flush()
      expect(onSelect).toHaveBeenCalledTimes(1)

      coursesLink.focus()
      coursesLink.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      expect(document.activeElement).toBe(moreBtn)
    })

    it('stays on the current item when a link opens in a new tab', async () => {
      const onSelect = vi.fn()
      view = await mount({ items: sampleBottomNavItems, defaultValue: 'home', onSelect })
      await view.flush()

      const courses = view.container.querySelector<HTMLElement>('a[href="#courses"]')!
      const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
      courses.dispatchEvent(click)
      await view.flush()
      expect(click.defaultPrevented).toBe(false)
      expect(onSelect).not.toHaveBeenCalled()
      expect(courses.getAttribute('aria-current')).toBeNull()
    })

    it('honors controlled value', async () => {
      const onSelect = vi.fn((_v: string, _item: BottomNavItem, event: Event) => event.preventDefault())
      view = await mount({ items: sampleBottomNavItems, value: 'home', onSelect })
      await view.flush()

      const coursesLink = view.container.querySelector<HTMLAnchorElement>('a.bottom-nav-item[href="#courses"]')!
      coursesLink.click()
      await view.flush()
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(coursesLink.getAttribute('aria-current')).toBeNull()

      await view.update({ value: 'courses' })
      await view.flush()
      expect(coursesLink.getAttribute('aria-current')).toBe('page')
    })
  })
}

export interface PageHeaderContractProps {
  title: string
  subtitle?: string
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  backHref?: string
  backLabel?: string
  breadcrumbs?: readonly PageHeaderBreadcrumb[]
  tabs?: readonly PageHeaderTab[]
  activeTab?: string
  defaultActiveTab?: string
  onTabSelect?: (value: string, tab: PageHeaderTab, event: Event) => void
}

export const sampleHeaderBreadcrumbs: PageHeaderBreadcrumb[] = [
  { label: 'Courses', href: '#courses' },
  { label: 'Algorithms' },
]

export const sampleHeaderTabs: PageHeaderTab[] = [
  { value: 'overview', label: 'Overview', href: '#overview' },
  { value: 'students', label: 'Students', href: '#students', badge: 24 },
  { value: 'grades', label: 'Grades', disabled: true },
]

export function pageHeaderContract(
  adapter: string,
  mount: (props: PageHeaderContractProps) => ContractView<PageHeaderContractProps> | Promise<ContractView<PageHeaderContractProps>>,
) {
  let view: ContractView<PageHeaderContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`PageHeader (${adapter})`, () => {
    it('renders heading level, breadcrumbs with real links, back link, actions, and interactive tabs', async () => {
      const onTabSelect = vi.fn((_v: string, _tab: PageHeaderTab, event: Event) => event.preventDefault())
      view = await mount({
        title: 'Algorithms 101',
        subtitle: 'Fall semester syllabus and enrollment',
        headingLevel: 2,
        backHref: '#courses',
        backLabel: 'All courses',
        breadcrumbs: sampleHeaderBreadcrumbs,
        tabs: sampleHeaderTabs,
        defaultActiveTab: 'overview',
        onTabSelect,
      })
      await view.flush()

      const header = view.container.querySelector<HTMLElement>('header.page-header')!
      const heading = header.querySelector('h2.page-header-title')!
      expect(heading.textContent).toBe('Algorithms 101')
      expect(header.querySelector('.page-header-subtitle')?.textContent).toBe('Fall semester syllabus and enrollment')

      const back = header.querySelector<HTMLAnchorElement>('a.page-header-back')!
      expect(back.getAttribute('href')).toBe('#courses')
      expect(back.textContent).toContain('All courses')

      const crumbLink = header.querySelector<HTMLAnchorElement>('a.page-header-crumb-link')!
      expect(crumbLink.getAttribute('href')).toBe('#courses')
      expect(header.querySelector('[aria-current="page"]')?.textContent).toBe('Algorithms')

      const overviewTab = header.querySelector<HTMLAnchorElement>('a.page-header-tab[href="#overview"]')!
      const studentsTab = header.querySelector<HTMLAnchorElement>('a.page-header-tab[href="#students"]')!
      expect(overviewTab.getAttribute('aria-current')).toBe('page')
      expect(studentsTab.querySelector('.page-header-tab-badge')?.textContent).toBe('24')

      studentsTab.click()
      await view.flush()
      expect(onTabSelect).toHaveBeenCalledWith('students', sampleHeaderTabs[1], expect.any(Event))
      expect(studentsTab.getAttribute('aria-current')).toBe('page')
      expect(overviewTab.getAttribute('aria-current')).toBeNull()

      const click = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true })
      overviewTab.dispatchEvent(click)
      await view.flush()
      expect(click.defaultPrevented).toBe(false)
      expect(onTabSelect).toHaveBeenCalledTimes(1)
      expect(studentsTab.getAttribute('aria-current')).toBe('page')
    })
  })
}
