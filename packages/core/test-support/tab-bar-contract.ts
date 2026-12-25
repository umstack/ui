import { afterEach, describe, expect, it, vi } from 'vitest'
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
  })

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
      const visibleTabs = root.querySelectorAll<HTMLElement>('.tab-bar-tab')
      expect(visibleTabs).toHaveLength(2)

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
      expect(moreTrigger.dataset.hasActive).toBe('true')
      expect(menu.hidden).toBe(true)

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
