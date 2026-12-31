// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppFrameController, syncSidebarNavTitles } from '../index.js'

let controller: AppFrameController | undefined

afterEach(() => {
  controller?.disconnect()
  controller = undefined
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

function frame() {
  const root = document.createElement('div')
  root.className = 'app-frame'
  root.innerHTML = `
    <a class="app-frame-skip" href="#main">Skip</a>
    <header class="app-frame-header"><button class="app-frame-menu-toggle">Menu</button></header>
    <button class="app-frame-backdrop" tabindex="-1"></button>
    <aside class="app-frame-sidebar">
      <button class="app-frame-drawer-close">Close</button>
      <a class="nav-link" href="#courses"><span class="nav-link-label">Courses</span></a>
      <a class="nav-link" href="#grades"><span class="nav-link-label">Grades</span></a>
    </aside>
    <main class="app-frame-main" id="main" tabindex="-1"><button id="inside">Save</button></main>
    <div class="app-frame-bottom"></div>
  `
  document.body.append(root)
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const state = { open: false }
  controller = new AppFrameController(root, () => state.open, () => { state.open = false; controller!.sync() })
  controller.connect()
  const open = () => { state.open = true; controller!.sync() }
  return { root, get, state, open }
}

const press = (target: Element, init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

function phone(matches: boolean) {
  const media = Object.assign(new EventTarget(), { matches })
  vi.stubGlobal('matchMedia', () => media)
  return { change(next: boolean) { media.matches = next; media.dispatchEvent(new Event('change')) } }
}

describe('AppFrame phone menu', () => {
  beforeEach(() => { phone(true) })

  it('makes the page behind it unreachable, and gives it back before focus returns', () => {
    const { get, open } = frame()
    get('.app-frame-menu-toggle').focus()
    open()
    expect(get('main').hasAttribute('inert')).toBe(true)
    expect(get('header').hasAttribute('inert')).toBe(true)
    expect(get('.app-frame-sidebar').hasAttribute('inert')).toBe(false)
    expect(get('.app-frame-backdrop').hasAttribute('inert')).toBe(false)

    const toggle = get('.app-frame-menu-toggle')
    const inertAtFocus: boolean[] = []
    toggle.addEventListener('focus', () => inertAtFocus.push(Boolean(toggle.closest('[inert]'))))
    press(document.activeElement!, { key: 'Escape' })
    expect(get('main').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(toggle)
    expect(inertAtFocus).toEqual([false])
  })

  it('keeps Tab inside', () => {
    const { get, open } = frame()
    open()
    const first = get('.app-frame-drawer-close')
    const last = get('.nav-link[href="#grades"]')
    last.focus()
    expect(press(last, { key: 'Tab' }).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    press(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('does not count links in a closed group as the last stop', () => {
    const { get, open } = frame()
    open()
    const group = document.createElement('details')
    const summary = document.createElement('summary')
    const link = document.createElement('a')
    link.href = '#hidden'
    group.append(summary, link)
    get('.nav-link').parentElement!.append(group)
    summary.focus()
    expect(press(summary, { key: 'Tab' }).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(get('.app-frame-drawer-close'))
  })

  it('leaves Escape to a popup inside it that already used the key', () => {
    const { get, open, state } = frame()
    open()
    get('.nav-link').addEventListener('keydown', event => event.preventDefault())
    press(get('.nav-link'), { key: 'Escape' })
    expect(state.open).toBe(true)
  })

  it('closes when the window becomes wide, where the button that closes it does not exist', () => {
    const media = phone(true)
    const { get, open, state } = frame()
    open()
    media.change(false)
    expect(state.open).toBe(false)
    expect(get('main').hasAttribute('inert')).toBe(false)
  })

  it('does not lock the page of a wide window', () => {
    phone(false)
    const { get, open } = frame()
    get('#inside').focus()
    open()
    expect(get('main').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(get('#inside'))
  })

  it('releases the page when the frame is removed while open', () => {
    const { get, open } = frame()
    open()
    controller!.disconnect()
    expect(get('main').hasAttribute('inert')).toBe(false)
  })
})

it('moves to the main content without changing the address, which a hash router reads', () => {
  const { get } = frame()
  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  get('.app-frame-skip').dispatchEvent(click)
  expect(click.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(get('main'))
})

it('names folded groups too, and follows a changed label', () => {
  const nav = document.createElement('nav')
  nav.innerHTML = `
    <summary class="sidebar-nav-title">Studies</summary>
    <a class="nav-link" href="#a"><span class="nav-link-label">Courses</span></a>
  `
  const [title, link] = [nav.querySelector('.sidebar-nav-title')!, nav.querySelector('.nav-link')!]
  syncSidebarNavTitles(nav, true)
  expect(title.getAttribute('title')).toBe('Studies')
  link.querySelector('.nav-link-label')!.textContent = 'Курси'
  syncSidebarNavTitles(nav, true)
  expect(link.getAttribute('title')).toBe('Курси')
  syncSidebarNavTitles(nav, false)
  expect(title.hasAttribute('title')).toBe(false)
})

describe('AppFrame styles', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../css/app-frame.css'), 'utf8')

  it('folds the side menu only where it is not a drawer', () => {
    const wide = css.slice(css.indexOf('@media not all and (max-width: 768px)'))
    expect(css.indexOf('@media not all and (max-width: 768px)')).toBeGreaterThan(0)
    expect(css.split('.app-frame[data-sidebar-collapsed="true"] .app-frame-sidebar')).toHaveLength(2)
    expect(wide).toContain('.app-frame[data-sidebar-collapsed="true"] .app-frame-sidebar')
  })

  it('shows the drawer at once, because a hidden element cannot take focus', () => {
    const open = css.match(/\.app-frame\[data-mobile-open="true"\] \.app-frame-sidebar \{[^}]*\}/)![0]
    expect(open).toMatch(/visibility 0s/)
  })
})
