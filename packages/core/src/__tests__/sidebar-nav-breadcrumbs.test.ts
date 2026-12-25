// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BreadcrumbsCollapseController,
  computeBreadcrumbCollapse,
  sidebarNavToggleLabel,
  syncSidebarNavTitles,
} from '../index.js'

afterEach(() => {
  document.body.replaceChildren()
})

describe('computeBreadcrumbCollapse', () => {
  it('does not collapse when maxItems is omitted, invalid, or >= total', () => {
    expect(computeBreadcrumbCollapse(5)).toEqual({ collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 })
    expect(computeBreadcrumbCollapse(5, { maxItems: 1 })).toEqual({ collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 })
    expect(computeBreadcrumbCollapse(5, { maxItems: Number.NaN })).toEqual({ collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 })
    expect(computeBreadcrumbCollapse(0, { maxItems: 3 })).toEqual({ collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 })
    expect(computeBreadcrumbCollapse(4, { maxItems: 4 })).toEqual({ collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 })
  })

  it('hides middle segments using default before=1 and after=2', () => {
    expect(computeBreadcrumbCollapse(6, { maxItems: 4 })).toEqual({
      collapsed: true,
      hiddenIndices: [1, 2, 3],
      insertBeforeIndex: 1,
    })
  })

  it('respects custom itemsBeforeCollapse and itemsAfterCollapse including zero before', () => {
    expect(computeBreadcrumbCollapse(5, { maxItems: 3, itemsBeforeCollapse: 0, itemsAfterCollapse: 2 })).toEqual({
      collapsed: true,
      hiddenIndices: [0, 1, 2],
      insertBeforeIndex: 0,
    })
    expect(computeBreadcrumbCollapse(20, { maxItems: 5, itemsBeforeCollapse: 2, itemsAfterCollapse: 2 })).toEqual({
      collapsed: true,
      hiddenIndices: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
      insertBeforeIndex: 2,
    })
  })

  it('clamps requested before/after when they exceed total so collapsing still occurs', () => {
    const plan = computeBreadcrumbCollapse(4, { maxItems: 3, itemsBeforeCollapse: 2, itemsAfterCollapse: 3 })
    expect(plan.collapsed).toBe(true)
    expect(plan.hiddenIndices.length).toBeGreaterThan(0)
  })
})

describe('BreadcrumbsCollapseController', () => {
  function buildList(items: Array<{ label: string; href?: string; current?: boolean; disabled?: boolean }>) {
    const nav = document.createElement('nav')
    const ol = document.createElement('ol')
    ol.className = 'breadcrumbs'
    for (const item of items) {
      const li = document.createElement('li')
      li.className = 'breadcrumb-item'
      if (item.current) li.dataset.current = ''
      if (item.disabled) li.dataset.disabled = 'true'
      if (item.href && !item.current) {
        const a = document.createElement('a')
        a.className = 'breadcrumb-link'
        a.href = item.href
        a.textContent = item.label
        li.appendChild(a)
      } else {
        const span = document.createElement('span')
        span.textContent = item.label
        li.appendChild(span)
      }
      ol.appendChild(li)
    }
    nav.appendChild(ol)
    document.body.appendChild(nav)
    return ol
  }

  it('collapses middle items into a keyboard-navigable menu of real links and restores on disconnect', () => {
    const ol = buildList([
      { label: 'Головна', href: '/' },
      { label: 'Факультет', href: '/faculty' },
      { label: 'Кафедра', href: '/faculty/dept' },
      { label: 'Курси', href: '/faculty/dept/courses' },
      { label: 'Алгоритми', current: true },
    ])

    const controller = new BreadcrumbsCollapseController(ol, {
      maxItems: 3,
      itemsBeforeCollapse: 1,
      itemsAfterCollapse: 2,
      expandLabel: 'Показати приховані розділи',
      collapsedMenuLabel: 'Прихований шлях',
    })
    controller.connect()

    const hiddenItems = ol.querySelectorAll<HTMLElement>('[data-breadcrumb-collapsed="true"]')
    expect(hiddenItems.length).toBe(2)
    expect(hiddenItems[0]!.hidden).toBe(true)

    const trigger = ol.querySelector<HTMLButtonElement>('.breadcrumb-ellipsis')!
    expect(trigger.getAttribute('aria-label')).toBe('Показати приховані розділи')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.click()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const menu = ol.querySelector<HTMLElement>('.breadcrumb-overflow-menu')!
    expect(menu.hidden).toBe(false)
    expect(menu.getAttribute('aria-label')).toBe('Прихований шлях')

    const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]'))
    expect(links.map(a => a.textContent)).toEqual(['Факультет', 'Кафедра'])
    expect(links.map(a => a.getAttribute('href'))).toEqual(['/faculty', '/faculty/dept'])
    expect(document.activeElement).toBe(links[0])

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement).toBe(links[1])

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(menu.hidden).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)

    controller.disconnect()
    expect(ol.querySelector('.breadcrumb-ellipsis')).toBeNull()
    expect(ol.querySelectorAll('[data-breadcrumb-collapsed]').length).toBe(0)
    expect(Array.from(ol.children).every(li => !(li as HTMLElement).hidden)).toBe(true)
  })

  const longPath = () => buildList([
    { label: 'Home', href: '#home' },
    { label: 'Faculty', href: '#faculty' },
    { label: 'Department', href: '#department' },
    { label: 'Courses', href: '#courses' },
    { label: 'Algorithms', current: true },
  ])
  const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

  it('sends a choice in the menu through the original link, so its router handler runs', () => {
    const ol = longPath()
    const controller = new BreadcrumbsCollapseController(ol, { maxItems: 3 })
    controller.connect()
    const trigger = ol.querySelector<HTMLButtonElement>('.breadcrumb-ellipsis')!
    const source = ol.querySelector<HTMLAnchorElement>('.breadcrumb-link[href="#faculty"]')!
    const onClick = vi.fn((event: Event) => event.preventDefault())
    source.addEventListener('click', onClick)

    trigger.click()
    const item = ol.querySelector<HTMLAnchorElement>('.breadcrumb-overflow-item')!
    const newTab = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    item.dispatchEvent(newTab)
    expect(newTab.defaultPrevented).toBe(false)
    expect(onClick).not.toHaveBeenCalled()

    trigger.click()
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true })
    item.dispatchEvent(plain)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(plain.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(trigger)
    controller.disconnect()
  })

  it('keeps the focused menu item through an update and follows a changed name or address', async () => {
    const ol = longPath()
    const controller = new BreadcrumbsCollapseController(ol, { maxItems: 3 })
    controller.connect()
    ol.querySelector<HTMLButtonElement>('.breadcrumb-ellipsis')!.click()
    const item = document.activeElement as HTMLAnchorElement
    expect(item.textContent).toBe('Faculty')

    controller.update({ maxItems: 3 })
    await flush()
    expect(document.activeElement).toBe(item)

    const source = ol.querySelector<HTMLAnchorElement>('.breadcrumb-link[href="#faculty"]')!
    source.firstChild!.nodeValue = 'School'
    source.setAttribute('href', '#school')
    await flush()
    expect(item.textContent).toBe('School')
    expect(item.getAttribute('href')).toBe('#school')
    expect(document.activeElement).toBe(item)
    controller.disconnect()
  })

  it('moves focus to the menu button when the focused link folds away, and back when the path unfolds', () => {
    const ol = longPath()
    const controller = new BreadcrumbsCollapseController(ol, { maxItems: 9 })
    controller.connect()
    const faculty = ol.querySelector<HTMLAnchorElement>('.breadcrumb-link[href="#faculty"]')!
    faculty.focus()
    controller.update({ maxItems: 3 })
    expect(document.activeElement).toBe(ol.querySelector('.breadcrumb-ellipsis'))
    controller.update({ maxItems: 9 })
    expect(document.activeElement).toBe(faculty)
    controller.disconnect()
  })

  it('settles after one pass instead of answering its own changes', async () => {
    const ol = longPath()
    const controller = new BreadcrumbsCollapseController(ol, { maxItems: 3 })
    const sync = vi.spyOn(controller, 'sync')
    controller.connect()
    await flush()
    ol.querySelector<HTMLButtonElement>('.breadcrumb-ellipsis')!.click()
    await flush()
    expect(sync).toHaveBeenCalledTimes(1)
    controller.disconnect()
  })
})

describe('sidebarNav helpers', () => {
  it('returns custom or default toggle labels', () => {
    expect(sidebarNavToggleLabel(false)).toBe('Collapse navigation')
    expect(sidebarNavToggleLabel(true)).toBe('Expand navigation')
    expect(sidebarNavToggleLabel(false, { collapseLabel: 'Згорнути меню' })).toBe('Згорнути меню')
    expect(sidebarNavToggleLabel(true, { expandLabel: 'Розгорнути меню' })).toBe('Розгорнути меню')
  })

  it('adds auto titles when folded and preserves author titles', () => {
    const nav = document.createElement('nav')
    nav.innerHTML = `
      <a class="nav-link" href="/courses"><span class="nav-link-label">Курси</span></a>
      <a class="nav-link" href="/settings" title="Author title"><span class="nav-link-label">Налаштування</span></a>
    `
    document.body.appendChild(nav)
    const links = nav.querySelectorAll<HTMLAnchorElement>('.nav-link')

    syncSidebarNavTitles(nav, true)
    expect(links[0]!.getAttribute('title')).toBe('Курси')
    expect(links[1]!.getAttribute('title')).toBe('Author title')

    syncSidebarNavTitles(nav, false)
    expect(links[0]!.hasAttribute('title')).toBe(false)
    expect(links[1]!.getAttribute('title')).toBe('Author title')
  })
})
