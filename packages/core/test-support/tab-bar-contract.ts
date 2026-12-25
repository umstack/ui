import { afterEach, describe, expect, it, vi } from 'vitest'
import { installFakeResizeObserver } from '../src/__tests__/fake-layout.js'
import type { TabBarItem, TabBarLabels, TabBarOverflowMode, TabBarReorderEvent } from '../src/index.js'

export interface TabBarContractProps {
  items: readonly TabBarItem[]
  label?: string
  value?: string
  defaultValue?: string
  overflow?: TabBarOverflowMode
  maxVisible?: number
  closable?: boolean
  addable?: boolean
  reorderable?: boolean
  labels?: Partial<TabBarLabels>
  onSelect?: (value: string, item: TabBarItem, event?: Event) => void
  onClose?: (value: string, item: TabBarItem) => void
  onAdd?: () => void
  onReorder?: (event: TabBarReorderEvent) => void
}

export interface TabBarContractView {
  container: HTMLElement
  update: (props: Partial<TabBarContractProps>) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export const sampleTabBarItems: TabBarItem[] = [
  { value: 'overview', label: 'Overview', pinned: true },
  { value: 'syllabus', label: 'Syllabus' },
  { value: 'schedule', label: 'Schedule' },
  { value: 'grades', label: 'Grades' },
  { value: 'archive', label: 'Archive', disabled: true },
]

export function tabBarContract(
  adapter: string,
  mount: (props: TabBarContractProps) => TabBarContractView | Promise<TabBarContractView>,
) {
  let view: TabBarContractView | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const bar = () => view!.container.querySelector<HTMLElement>('.tab-bar')!
  const row = () => [...bar().querySelectorAll<HTMLElement>('.tab-bar-entry')].filter(entry => !entry.hidden)
  const rowValues = () => row().map(entry => entry.dataset.value)
  const tab = (value: string) => row().find(entry => entry.dataset.value === value)?.querySelector<HTMLElement>('.tab-bar-tab')
  const press = async (target: Element, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    await view!.flush()
    return event
  }

  describe(`TabBar (${adapter})`, () => {
    it('moves overflowing tabs into a keyboard-accessible More menu and activates from it', async () => {
      const onSelect = vi.fn()
      view = await mount({
        items: sampleTabBarItems,
        label: 'Course workspace',
        defaultValue: 'overview',
        overflow: 'more',
        maxVisible: 2,
        onSelect,
      })
      await view.flush()

      const root = view.container.querySelector<HTMLElement>('.tab-bar')!
      expect(rowValues()).toEqual(['overview', 'syllabus'])

      const moreTrigger = root.querySelector<HTMLButtonElement>('.tab-bar-more-trigger')!
      expect(moreTrigger.getAttribute('aria-expanded')).toBe('false')
      moreTrigger.click()
      await view.flush()

      expect(moreTrigger.getAttribute('aria-expanded')).toBe('true')
      const menu = root.querySelector<HTMLElement>('.tab-bar-more-menu[role="menu"]')!
      expect(menu.hidden).toBe(false)
      const menuItems = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      expect(menuItems.map(el => el.dataset.value)).toEqual(['schedule', 'grades', 'archive'])

      menuItems[1]!.click()
      await view.flush()
      expect(onSelect).toHaveBeenCalledWith('grades', sampleTabBarItems[3], expect.anything())
      expect(menu.hidden).toBe(true)
      // The chosen tab moves into the row and takes focus, so the current tab is never only in the menu.
      expect(rowValues()).toEqual(['overview', 'grades'])
      expect(document.activeElement).toBe(tab('grades'))

      moreTrigger.click()
      await view.flush()
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(menu.hidden).toBe(true)
      expect(document.activeElement).toBe(moreTrigger)
    })

    it('supports closing, adding, and keyboard reordering with Alt+Arrow', async () => {
      const onClose = vi.fn()
      const onAdd = vi.fn()
      const onReorder = vi.fn()
      view = await mount({
        items: sampleTabBarItems.slice(0, 4),
        label: 'Editable tabs',
        defaultValue: 'syllabus',
        closable: true,
        addable: true,
        reorderable: true,
        onClose,
        onAdd,
        onReorder,
      })
      await view.flush()

      const root = view.container.querySelector<HTMLElement>('.tab-bar')!
      // Pinned first tab has no close button
      expect(root.querySelector('.tab-bar-entry[data-value="overview"] .tab-bar-close')).toBeNull()
      const closeSyllabus = root.querySelector<HTMLButtonElement>('.tab-bar-entry[data-value="syllabus"] .tab-bar-close')!
      closeSyllabus.click()
      await view.flush()
      expect(onClose).toHaveBeenCalledWith('syllabus', sampleTabBarItems[1])

      const addBtn = root.querySelector<HTMLButtonElement>('.tab-bar-add')!
      addBtn.click()
      await view.flush()
      expect(onAdd).toHaveBeenCalledTimes(1)

      const syllabusTab = root.querySelector<HTMLElement>('.tab-bar-tab[data-value="syllabus"]')!
      syllabusTab.focus()
      syllabusTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }))
      await view.flush()
      expect(onReorder).toHaveBeenCalledWith({ value: 'syllabus', fromIndex: 1, toIndex: 2 })
    })

    it('folds tabs by their width, keeps them folded, and never loses focus on the way', async () => {
      let width = 1000
      const sizes = installFakeResizeObserver()
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const more = this.parentElement?.querySelector<HTMLElement>('.tab-bar-more')
        const size = this.closest('[hidden]') ? 0
          : this.matches('.tab-bar-entry') ? 100
            : this.matches('.tab-bar-more') ? 80
              : this.matches('.tab-bar-list') ? width - (more && !more.hidden ? 84 : 0) : 0
        return new DOMRect(0, 0, size, 0)
      })
      vi.stubGlobal('DOMRect', class { constructor(readonly x: number, readonly y: number, readonly width: number, readonly height: number) {} })
      const items = ['a', 'b', 'c', 'd'].map(value => ({ value, label: value.toUpperCase(), href: `#${value}` }))
      view = await mount({ items, defaultValue: 'd' })
      await view.flush()
      const list = bar().querySelector('.tab-bar-list')!
      const resize = async (next: number) => {
        width = next
        sizes.resize(list)
        await view!.flush()
      }
      expect(rowValues()).toEqual(['a', 'b', 'c', 'd'])
      expect(bar().querySelector<HTMLElement>('.tab-bar-more')?.hidden ?? true).toBe(true)

      tab('b')!.focus()
      await resize(300)
      expect(rowValues()).toEqual(['a', 'd'])
      const trigger = bar().querySelector('.tab-bar-more-trigger')!
      expect(document.activeElement).toBe(trigger)
      await resize(300)
      await resize(299)
      expect(rowValues()).toEqual(['a', 'd'])

      await resize(1000)
      expect(rowValues()).toEqual(['a', 'b', 'c', 'd'])
      expect(document.activeElement).toBe(tab('d'))
    })

    it('moves focus to the neighbour once the owner really removes the tab', async () => {
      let items = sampleTabBarItems.slice(0, 4)
      const onClose = vi.fn()
      view = await mount({ items, defaultValue: 'syllabus', closable: true, onClose })
      await view.flush()
      tab('syllabus')!.focus()
      await press(tab('syllabus')!, 'Delete')
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(tab('syllabus')?.getAttribute('aria-selected')).toBe('true')

      items = items.filter(item => item.value !== 'syllabus')
      await view.update({ items })
      await view.flush()
      expect(tab('schedule')?.getAttribute('aria-selected')).toBe('true')
      expect(document.activeElement).toBe(tab('schedule'))
    })

    it('keeps other controls out of the tab list and the menu, and closes the current tab with its own button', async () => {
      const onClose = vi.fn()
      view = await mount({ items: sampleTabBarItems.slice(0, 4), defaultValue: 'syllabus', maxVisible: 3, closable: true, onClose })
      await view.flush()
      const exposed = [...bar().querySelectorAll('[role="tablist"] button, [role="menu"] button')]
        .filter(button => !button.closest('[aria-hidden="true"]') && !button.matches('[role="tab"], [role="menuitem"]'))
      expect(exposed).toEqual([])

      const close = [...bar().querySelectorAll<HTMLButtonElement>('button')]
        .find(button => button.getAttribute('aria-label') === 'Close Syllabus' && !button.closest('[aria-hidden="true"]'))!
      close.click()
      await view.flush()
      expect(onClose).toHaveBeenCalledWith('syllabus', sampleTabBarItems[1])
    })

    it('moves the current tab with two buttons, and not past the pinned tabs or the end', async () => {
      const onReorder = vi.fn()
      view = await mount({ items: sampleTabBarItems.slice(0, 4), defaultValue: 'syllabus', reorderable: true, onReorder })
      await view.flush()
      const button = (label: string) => bar().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
      expect(button('Move Syllabus earlier').getAttribute('aria-disabled')).toBe('true')
      button('Move Syllabus earlier').click()
      expect(onReorder).not.toHaveBeenCalled()
      button('Move Syllabus later').click()
      expect(onReorder).toHaveBeenCalledWith({ value: 'syllabus', fromIndex: 1, toIndex: 2 })
    })

    it('leaves a link that the browser opens in a new tab alone and points a tab at its panel', async () => {
      const onSelect = vi.fn()
      view = await mount({ items: [{ value: 'a', label: 'A', href: '#a' }, { value: 'b', label: 'B', href: '#b' }], defaultValue: 'a', onSelect })
      await view.flush()
      const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
      tab('b')!.dispatchEvent(click)
      await view.flush()
      expect(click.defaultPrevented).toBe(false)
      expect(onSelect).not.toHaveBeenCalled()
      expect(tab('a')!.getAttribute('aria-current')).toBe('page')

      await view.update({ items: [{ value: 'a', label: 'A', panelId: 'panel-a' }, { value: 'b', label: 'B' }] })
      await view.flush()
      expect(tab('a')!.getAttribute('aria-controls')).toBe('panel-a')
      expect(tab('b')!.hasAttribute('aria-controls')).toBe(false)
    })

    it('renders real links when all items supply href', async () => {
      const linkItems: TabBarItem[] = [
        { value: 'a', label: 'Alpha', href: '#alpha' },
        { value: 'b', label: 'Beta', href: '#beta' },
        { value: 'c', label: 'Gamma', href: '#gamma' },
      ]
      view = await mount({ items: linkItems, defaultValue: 'a', maxVisible: 2 })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.tab-bar')!
      const alpha = nav.querySelector<HTMLAnchorElement>('a.tab-bar-tab[href="#alpha"]')!
      expect(alpha.getAttribute('aria-current')).toBe('page')
      const moreTrigger = nav.querySelector<HTMLButtonElement>('.tab-bar-more-trigger')!
      moreTrigger.click()
      await view.flush()
      const gamma = nav.querySelector<HTMLAnchorElement>('.tab-bar-more-menu a[href="#gamma"]')!
      expect(gamma.textContent).toContain('Gamma')
    })
  })
}
