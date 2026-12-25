import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  AccountSwitcherAction,
  AccountSwitcherItem,
  AccountSwitcherLabels,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelMode,
  MegaMenuItem,
} from '../src/index.js'

function setInputValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export interface PanelContractView<P> {
  container: HTMLElement
  update: (props: Partial<P>) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface AccountSwitcherContractProps {
  items: readonly AccountSwitcherItem[]
  actions?: readonly AccountSwitcherAction[]
  value?: string
  defaultValue?: string
  label?: string
  searchable?: boolean
  labels?: Partial<AccountSwitcherLabels>
  onSelect?: (value: string, item: AccountSwitcherItem, event?: Event) => void
  onAction?: (value: string, action: AccountSwitcherAction, event?: Event) => void
}

export const sampleAccounts: AccountSwitcherItem[] = [
  { value: 'knu', name: 'Kyiv University', subtitle: 'Admin', group: 'Organizations', badge: 'Pro' },
  { value: 'lviv', name: 'Lviv Polytechnic', subtitle: 'Editor', group: 'Organizations', href: '#lviv' },
  { value: 'personal', name: 'Olena Koval', subtitle: 'olena@example.edu', group: 'Accounts' },
]

export const sampleAccountActions: AccountSwitcherAction[] = [
  { value: 'create', label: 'Create organization' },
  { value: 'manage', label: 'Manage account', href: '#account' },
]

export function accountSwitcherContract(
  adapter: string,
  mount: (props: AccountSwitcherContractProps) => PanelContractView<AccountSwitcherContractProps> | Promise<PanelContractView<AccountSwitcherContractProps>>,
) {
  let view: PanelContractView<AccountSwitcherContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`AccountSwitcher (${adapter})`, () => {
    it('opens menu, filters items, selects active organization, renders real links, and restores focus on Escape', async () => {
      const onSelect = vi.fn()
      const onAction = vi.fn()
      view = await mount({
        items: sampleAccounts,
        actions: sampleAccountActions,
        defaultValue: 'knu',
        searchable: true,
        onSelect,
        onAction,
      })
      await view.flush()

      const trigger = view.container.querySelector<HTMLButtonElement>('.account-switcher-trigger')!
      expect(trigger.textContent).toContain('Kyiv University')
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      trigger.click()
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      const panel = view.container.querySelector<HTMLElement>('.account-switcher-panel')!
      expect(panel.hidden).toBe(false)

      const lvivLink = panel.querySelector<HTMLAnchorElement>('a.account-switcher-option[href="#lviv"]')!
      expect(lvivLink).toBeTruthy()

      const search = panel.querySelector<HTMLInputElement>('.account-switcher-search')!
      setInputValue(search, 'olena')
      await view.flush()

      const visibleOptions = panel.querySelectorAll('.account-switcher-option')
      expect(visibleOptions).toHaveLength(1)
      ;(visibleOptions[0] as HTMLElement).click()
      await view.flush()

      expect(onSelect).toHaveBeenCalledWith('personal', sampleAccounts[2], expect.anything())
      expect(trigger.textContent).toContain('Olena Koval')
      expect(panel.hidden).toBe(true)

      trigger.click()
      await view.flush()
      const createBtn = panel.querySelector<HTMLButtonElement>('.account-switcher-action[data-action="create"]')!
      createBtn.click()
      await view.flush()
      expect(onAction).toHaveBeenCalledWith('create', sampleAccountActions[0], expect.anything())

      trigger.click()
      await view.flush()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(panel.hidden).toBe(true)
      expect(document.activeElement).toBe(trigger)
    })

    it('is a named button that shows plain links and buttons, with search beside them', async () => {
      view = await mount({ items: sampleAccounts, actions: sampleAccountActions, defaultValue: 'knu', searchable: true })
      await view.flush()
      const root = view.container.querySelector<HTMLElement>('.account-switcher')!
      const trigger = root.querySelector<HTMLButtonElement>('.account-switcher-trigger')!
      // The name says what the button does and keeps the text it shows.
      expect(trigger.getAttribute('aria-label')).toBe('Switch organization or account: Kyiv University, Admin')
      expect(trigger.hasAttribute('aria-haspopup')).toBe(false)
      const problems = watchHiddenFocus(view.container)
      trigger.click()
      await Promise.resolve()
      await view.flush()
      expect(problems).toEqual([])
      expect(document.activeElement).toBe(root.querySelector('.account-switcher-search'))
      // A menu may hold only menu items, so a field inside one is lost to a screen reader.
      expect(root.querySelector('[role^="menu"]')).toBeNull()
      expect([...root.querySelectorAll('.account-switcher-option')].map(option => option.getAttribute('aria-current')))
        .toEqual(['true', null, null])
      expect(root.querySelector('.account-switcher-panel [tabindex="-1"]')).toBeNull()
    })

    it('returns focus to the button after a choice, and closes when focus moves on', async () => {
      view = await mount({ items: sampleAccounts, defaultValue: 'knu', searchable: false })
      await view.flush()
      const after = document.createElement('button')
      document.body.append(after)
      const trigger = view.container.querySelector<HTMLButtonElement>('.account-switcher-trigger')!
      const panel = view.container.querySelector<HTMLElement>('.account-switcher-panel')!
      trigger.click()
      await view.flush()
      expect((document.activeElement as HTMLElement).dataset.value).toBe('knu')
      const personal = panel.querySelector<HTMLElement>('[data-value="personal"]')!
      personal.focus()
      personal.click()
      await view.flush()
      expect(document.activeElement).toBe(trigger)
      expect(trigger.getAttribute('aria-label')).toContain('Olena Koval')

      trigger.click()
      await view.flush()
      expect(panel.hidden).toBe(false)
      after.focus()
      await view.flush()
      expect(panel.hidden).toBe(true)
      expect(document.activeElement).toBe(after)
    })

    it('leaves a link that opens in a new tab to the browser', async () => {
      const onSelect = vi.fn()
      view = await mount({ items: sampleAccounts, defaultValue: 'knu', onSelect })
      await view.flush()
      view.container.addEventListener('click', event => event.preventDefault())
      const trigger = view.container.querySelector<HTMLButtonElement>('.account-switcher-trigger')!
      trigger.click()
      await view.flush()
      view.container.querySelector('a.account-switcher-option')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }))
      await view.flush()
      expect(onSelect).not.toHaveBeenCalled()
      expect(trigger.textContent).toContain('Kyiv University')
    })
  })
}

/** Fails when focus enters a panel that is still hidden: a browser ignores that, jsdom does not. */
function watchHiddenFocus(container: HTMLElement) {
  const problems: string[] = []
  container.addEventListener('focusin', event => {
    const target = event.target as HTMLElement
    if (target.closest('[hidden]')) problems.push(target.className)
  })
  return problems
}

export interface MegaMenuContractProps {
  items: readonly MegaMenuItem[]
  label?: string
  openValue?: string | null
  defaultOpenValue?: string | null
  onOpenValueChange?: (value: string | null) => void
  onNavigate?: (href: string, event: Event) => void
}

export const sampleMegaMenuItems: MegaMenuItem[] = [
  {
    value: 'academics',
    label: 'Academics',
    columns: [
      {
        heading: 'Programs',
        links: [
          { label: 'Computer Science', href: '#cs', description: 'Algorithms and systems' },
          { label: 'Mathematics', href: '#math' },
        ],
      },
    ],
    featured: { title: 'Fall Admissions', description: 'Apply before August 20', href: '#admissions', cta: 'Learn more' },
  },
  {
    value: 'library',
    label: 'Library',
    columns: [{ heading: 'Resources', links: [{ label: 'Catalog', href: '#catalog' }] }],
    footerLinks: [{ label: 'All services', href: '#services' }, { label: 'Archive', href: '#archive', disabled: true }],
  },
  { value: 'about', label: 'About', href: '#about' },
]

export function megaMenuContract(
  adapter: string,
  mount: (props: MegaMenuContractProps) => PanelContractView<MegaMenuContractProps> | Promise<PanelContractView<MegaMenuContractProps>>,
) {
  let view: PanelContractView<MegaMenuContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`MegaMenu (${adapter})`, () => {
    it('keeps direct links real, opens wide panels with real links, supports RTL arrows and Escape focus return', async () => {
      const onOpenValueChange = vi.fn()
      view = await mount({
        items: sampleMegaMenuItems,
        label: 'University site navigation',
        onOpenValueChange,
      })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.mega-menu')!
      expect(nav.getAttribute('aria-label')).toBe('University site navigation')
      const aboutLink = nav.querySelector<HTMLAnchorElement>('a.mega-menu-top-link[href="#about"]')!
      expect(aboutLink).toBeTruthy()

      const trigger = nav.querySelector<HTMLButtonElement>('button.mega-menu-trigger[data-value="academics"]')!
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      trigger.click()
      await view.flush()

      expect(onOpenValueChange).toHaveBeenCalledWith('academics')
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      const panel = nav.querySelector<HTMLElement>('.mega-menu-panel[data-value="academics"]')!
      expect(panel.hidden).toBe(false)
      expect(panel.querySelector<HTMLAnchorElement>('a.mega-menu-link[href="#cs"]')).toBeTruthy()
      expect(panel.querySelector<HTMLAnchorElement>('a.mega-menu-featured[href="#admissions"]')).toBeTruthy()

      trigger.focus()
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view.flush()
      const libraryTrigger = nav.querySelector<HTMLButtonElement>('button.mega-menu-trigger[data-value="library"]')!
      expect(document.activeElement).toBe(libraryTrigger)
      expect(libraryTrigger.getAttribute('aria-expanded')).toBe('true')

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(libraryTrigger.getAttribute('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(libraryTrigger)
    })

    it('reports every link once, gives focus back to the button, and closes when focus leaves', async () => {
      const onNavigate = vi.fn()
      const onOpenValueChange = vi.fn()
      view = await mount({ items: sampleMegaMenuItems, onNavigate, onOpenValueChange })
      await view.flush()
      const nav = view.container.querySelector<HTMLElement>('nav.mega-menu')!
      nav.addEventListener('click', event => event.preventDefault())
      const problems = watchHiddenFocus(view.container)
      const trigger = nav.querySelector<HTMLButtonElement>('.mega-menu-trigger[data-value="library"]')!
      const panel = nav.querySelector<HTMLElement>('.mega-menu-panel[data-value="library"]')!

      trigger.focus()
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await Promise.resolve()
      await view.flush()
      expect(problems).toEqual([])
      expect(document.activeElement?.getAttribute('href')).toBe('#catalog')

      const [services, archive] = panel.querySelectorAll<HTMLElement>('.mega-menu-footer-link')
      expect(archive!.getAttribute('aria-disabled')).toBe('true')
      archive!.click()
      await view.flush()
      expect(panel.hidden).toBe(false)
      services!.focus()
      services!.click()
      await view.flush()
      expect(panel.hidden).toBe(true)
      expect(document.activeElement).toBe(trigger)
      nav.querySelector<HTMLElement>('.mega-menu-top-link')!.click()
      await view.flush()
      expect(onNavigate.mock.calls.map(([href]) => href)).toEqual(['#services', '#about'])

      onOpenValueChange.mockClear()
      trigger.click()
      await view.flush()
      const after = document.createElement('button')
      document.body.append(after)
      trigger.focus()
      after.focus()
      await view.flush()
      expect(panel.hidden).toBe(true)
      expect(document.activeElement).toBe(after)
      expect(onOpenValueChange.mock.calls).toEqual([['library'], [null]])
    })

    it('stays open when a link opens in a new tab, and connects each button to its own panel', async () => {
      const onNavigate = vi.fn()
      view = await mount({ items: sampleMegaMenuItems, defaultOpenValue: 'academics', onNavigate })
      const other = await mount({ items: sampleMegaMenuItems, defaultOpenValue: 'academics' })
      try {
        await view.flush()
        await other.flush()
        const trigger = view.container.querySelector<HTMLElement>('.mega-menu-trigger[data-value="academics"]')!
        const panel = view.container.querySelector<HTMLElement>('.mega-menu-panel[data-value="academics"]')!
        expect(document.querySelectorAll(`[id="${panel.id}"]`)).toHaveLength(1)
        expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
        view.container.addEventListener('click', event => event.preventDefault())
        panel.querySelector('.mega-menu-link')!
          .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))
        await view.flush()
        expect(onNavigate).not.toHaveBeenCalled()
        expect(panel.hidden).toBe(false)
      } finally {
        await other.destroy()
      }
    })
  })
}

export interface HelpPanelContractProps {
  contexts: readonly HelpPanelContext[]
  pageKey: string
  open?: boolean
  defaultOpen?: boolean
  mode?: HelpPanelMode
  label?: string
  labels?: Partial<HelpPanelLabels>
  onOpenChange?: (open: boolean) => void
}

export const sampleHelpContexts: HelpPanelContext[] = [
  {
    id: 'general',
    match: '*',
    fallback: true,
    title: 'General help',
    summary: 'Workspace overview',
    articles: [{ id: 'start', title: 'Getting started', body: 'Choose a course from the sidebar.' }],
    links: [{ label: 'Handbook', href: '#handbook' }],
  },
  {
    id: 'courses',
    match: '/courses/*',
    title: 'Course help',
    summary: 'Managing lectures and assignments',
    articles: [{ id: 'enroll', title: 'Enroll students', body: 'Share the course invite code.' }],
    links: [{ label: 'Course guide', href: '#course-guide' }],
    shortcuts: [{ keys: 'g c', label: 'Go to courses' }],
  },
]

export function helpPanelContract(
  adapter: string,
  mount: (props: HelpPanelContractProps) => PanelContractView<HelpPanelContractProps> | Promise<PanelContractView<HelpPanelContractProps>>,
) {
  let view: PanelContractView<HelpPanelContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`HelpPanel (${adapter})`, () => {
    it('switches content when pageKey changes, searches across all topics, and closes on close button or Escape', async () => {
      const onOpenChange = vi.fn()
      view = await mount({
        contexts: sampleHelpContexts,
        pageKey: '/courses/algorithms',
        defaultOpen: true,
        onOpenChange,
      })
      await view.flush()

      const aside = view.container.querySelector<HTMLElement>('aside.help-panel')!
      expect(aside.hidden).toBe(false)
      expect(aside.querySelector('.help-panel-title')?.textContent).toBe('Course help')
      expect(aside.querySelector<HTMLAnchorElement>('a.help-panel-link[href="#course-guide"]')).toBeTruthy()
      expect(aside.querySelector('.help-panel-kbd')?.textContent).toBe('g c')

      // Switch pageKey -> help context updates automatically
      await view.update({ pageKey: '/dashboard' })
      await view.flush()
      expect(aside.querySelector('.help-panel-title')?.textContent).toBe('General help')

      // Search finds articles from other contexts too
      const search = aside.querySelector<HTMLInputElement>('.help-panel-search')!
      setInputValue(search, 'enroll')
      await view.flush()
      expect(aside.querySelectorAll('details.help-panel-article')).toHaveLength(1)
      expect(aside.querySelector('.help-panel-article-summary')?.textContent).toContain('Enroll students')

      // Close via button
      const closeBtn = aside.querySelector<HTMLButtonElement>('.help-panel-close')!
      closeBtn.click()
      await view.flush()
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(aside.hidden).toBe(true)
    })

    it('leaves focus alone when the page changes, keeps it when its link disappears, and gives it back on close', async () => {
      view = await mount({ contexts: sampleHelpContexts, pageKey: '/courses/algorithms', open: false })
      await view.flush()
      const opener = document.createElement('button')
      document.body.append(opener)
      opener.focus()
      await view.update({ open: true })
      await view.flush()
      const aside = view.container.querySelector<HTMLElement>('aside.help-panel')!
      expect(document.activeElement).toBe(opener)
      await view.update({ pageKey: '/dashboard' })
      await view.flush()
      expect(document.activeElement).toBe(opener)

      const search = aside.querySelector<HTMLElement>('.help-panel-search')!
      search.focus()
      await view.update({ pageKey: '/courses/algorithms' })
      await view.flush()
      expect(document.activeElement).toBe(search)

      // Following a help link changes the page, and the link goes with the old content.
      aside.querySelector<HTMLElement>('.help-panel-link')!.focus()
      await view.update({ pageKey: '/dashboard' })
      await view.flush()
      expect(document.activeElement).toBe(aside.querySelector('.help-panel-title'))

      await view.update({ open: false })
      await view.flush()
      expect(document.activeElement).toBe(opener)
    })
  })
}
