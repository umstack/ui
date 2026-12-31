// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AppFrameController,
  handleBottomNavKeyDown,
  normalizePageHeaderLevel,
  resolveAppFrameLabels,
  resolveBottomNavValue,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  resolvePageHeaderTabs,
  safeNavigationHref,
} from '../index.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('safeNavigationHref', () => {
  it('allows relative, root, hash, query, and http(s) URLs while rejecting script schemes', () => {
    expect(safeNavigationHref('/courses')).toBe('/courses')
    expect(safeNavigationHref('https://example.edu/courses')).toBe('https://example.edu/courses')
    expect(safeNavigationHref('#section-1')).toBe('#section-1')
    expect(safeNavigationHref('?tab=grades')).toBe('?tab=grades')
    expect(safeNavigationHref('courses/101')).toBe('courses/101')
    expect(safeNavigationHref('javascript:alert(1)')).toBeUndefined()
    expect(safeNavigationHref('  JAVASCRIPT:void(0) ')).toBeUndefined()
    expect(safeNavigationHref('data:text/html,<h1>x</h1>')).toBeUndefined()
    expect(safeNavigationHref('//evil.example/path')).toBeUndefined()
    expect(safeNavigationHref('')).toBeUndefined()
  })
})

describe('AppFrameController', () => {
  it('moves focus into mobile menu, closes on Escape or link click, and restores focus to toggle', () => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
    const root = document.createElement('div')
    root.className = 'app-frame'
    root.innerHTML = `
      <header class="app-frame-header"><button type="button" class="app-frame-menu-toggle">Menu</button></header>
      <button type="button" class="app-frame-backdrop"></button>
      <aside class="app-frame-sidebar">
        <button type="button" class="app-frame-drawer-close">Close</button>
        <a class="nav-link" href="/courses"><span class="nav-link-label">Курси</span></a>
      </aside>
    `
    document.body.append(root)

    let open = false
    const onClose = vi.fn(() => { open = false })
    const controller = new AppFrameController(root, () => open, onClose)
    controller.connect()

    const toggle = root.querySelector<HTMLButtonElement>('.app-frame-menu-toggle')!
    const closeBtn = root.querySelector<HTMLButtonElement>('.app-frame-drawer-close')!
    const link = root.querySelector<HTMLAnchorElement>('a.nav-link')!

    open = true
    controller.sync()
    expect(document.activeElement).toBe(closeBtn)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
    controller.sync()
    expect(document.activeElement).toBe(toggle)

    open = true
    controller.sync()
    link.addEventListener('click', e => e.preventDefault())
    link.click()
    expect(onClose).toHaveBeenCalledTimes(2)

    controller.disconnect()
  })

  it('resolves custom Ukrainian labels with English defaults', () => {
    const labels = resolveAppFrameLabels({ skipToContent: 'Перейти до вмісту' })
    expect(labels.skipToContent).toBe('Перейти до вмісту')
    expect(labels.openMenu).toBe('Open navigation menu')
  })
})

describe('BottomNav helpers', () => {
  it('keeps every ordinary address and stops the ones that run code', () => {
    for (const href of [
      '/courses', 'courses/12', './a', '../a', '#top', '?tab=1', 'https://example.com/a:b',
      'courses/12:30', '/search?at=10:30', 'page#note:1', 'mailto:help@example.com', 'tel:+380441234567',
    ]) expect(safeNavigationHref(href)).toBe(href)
    for (const href of [
      'javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', '\u0001javascript:alert(1)',
      'data:text/html,x', 'vbscript:x', 'blob:https://example.com/x', '//example.com', '', undefined,
    ]) expect(safeNavigationHref(href)).toBeUndefined()
  })

  it('resolves controlled, uncontrolled, and first-enabled fallback values', () => {
    const items = [
      { value: 'disabled', label: 'Off', disabled: true },
      { value: 'home', label: 'Home', href: '/' },
      { value: 'courses', label: 'Courses', href: '/courses' },
    ]
    expect(resolveBottomNavValue(items, 'courses', 'home')).toBe('courses')
    expect(resolveBottomNavValue(items, undefined, 'courses')).toBe('courses')
    expect(resolveBottomNavValue(items, undefined, 'disabled')).toBe('home')
    expect(resolveBottomNavValue(items, undefined, 'missing')).toBe('home')
    expect(resolveBottomNavValue([], undefined, undefined)).toBeUndefined()
  })

  it('moves focus across enabled items with RTL-aware arrow keys and Home/End', () => {
    const nav = document.createElement('nav')
    nav.dir = 'rtl'
    nav.innerHTML = `
      <a class="bottom-nav-item" href="/a">A</a>
      <a class="bottom-nav-item" data-disabled="true">B</a>
      <a class="bottom-nav-item" href="/c">C</a>
    `
    document.body.append(nav)
    nav.addEventListener('keydown', e => handleBottomNavKeyDown(e, nav))
    const links = nav.querySelectorAll<HTMLAnchorElement>('.bottom-nav-item')
    links[0]!.focus()
    links[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(links[2])
    links[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(links[0])
    links[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(links[2])
  })
})

describe('PageHeader helpers', () => {
  it('normalizes heading levels, breadcrumb links, and tabs safely', () => {
    expect(normalizePageHeaderLevel(undefined)).toBe(1)
    expect(normalizePageHeaderLevel(3)).toBe(3)
    expect(normalizePageHeaderLevel(9)).toBe(1)

    const crumbs = resolvePageHeaderBreadcrumbs([
      { label: 'Головна', href: '/' },
      { label: 'Bad', href: 'javascript:alert(1)' },
      { label: 'Курс', href: '/ignored-because-last' },
    ])
    expect(crumbs).toEqual([
      { label: 'Головна', href: '/', current: false },
      { label: 'Bad', href: undefined, current: false },
      { label: 'Курс', href: undefined, current: true },
    ])

    const tabs = [
      { value: 'overview', label: 'Огляд', href: '#overview' },
      { value: 'locked', label: 'Закрито', href: '#locked', disabled: true },
      { value: 'grades', label: 'Оцінки', href: '#grades' },
    ]
    const active = resolvePageHeaderActiveTab(tabs, undefined, 'grades')
    expect(active).toBe('grades')
    const views = resolvePageHeaderTabs(tabs, active)
    expect(views[1]!.href).toBeUndefined()
    expect(views[2]!.active).toBe(true)
  })
})
