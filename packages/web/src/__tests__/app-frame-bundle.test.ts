import '../register.js'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../../core/test-support/app-frame-contracts.js'
import { describe, expect, it } from 'vitest'
import type { BottomNavItem, PageHeaderTab } from '@umstack/core'
import type { UmAppFrame } from '../elements/um-app-frame.js'
import type { UmBottomNav } from '../elements/um-bottom-nav.js'
import type { UmPageHeader } from '../elements/um-page-header.js'

const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

appFrameContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-app-frame') as UmAppFrame
  let state = { ...initial }
  el.addEventListener('um-sidebar-collapsed-change', e => state.onSidebarCollapsedChange?.((e as CustomEvent<{ collapsed: boolean }>).detail.collapsed))
  el.addEventListener('um-mobile-menu-open-change', e => state.onMobileMenuOpenChange?.((e as CustomEvent<{ open: boolean }>).detail.open))
  el.innerHTML = `
    <span slot="header">Portal</span>
    <nav slot="sidebar"><a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a></nav>
    <p>Main content</p>
  `
  const apply = (props: AppFrameContractProps) => {
    if (props.label) el.setAttribute('label', props.label)
    if (props.mainId) el.setAttribute('main-id', props.mainId)
    if (props.collapsible) el.setAttribute('collapsible', '')
    else el.removeAttribute('collapsible')
    if (props.sidebarCollapsed !== undefined) el.setAttribute('sidebar-collapsed', String(props.sidebarCollapsed))
    else el.removeAttribute('sidebar-collapsed')
    if (props.mobileMenuOpen !== undefined) el.setAttribute('mobile-menu-open', String(props.mobileMenuOpen))
    else el.removeAttribute('mobile-menu-open')
    if (props.defaultMobileMenuOpen) el.setAttribute('default-mobile-menu-open', '')
    if (props.labels) el.labels = props.labels
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})

bottomNavContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-bottom-nav') as UmBottomNav
  let state = { ...initial }
  el.addEventListener('um-select', e => {
    const detail = (e as CustomEvent<{ value: string; item: BottomNavItem; originalEvent: Event }>).detail
    state.onSelect?.(detail.value, detail.item, detail.originalEvent)
  })
  const apply = (props: BottomNavContractProps) => {
    el.items = props.items
    if (props.label) el.setAttribute('label', props.label)
    if (props.value !== undefined) el.setAttribute('value', props.value)
    else el.removeAttribute('value')
    if (props.defaultValue !== undefined) el.setAttribute('default-value', props.defaultValue)
    if (props.position) el.setAttribute('position', props.position)
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})

pageHeaderContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-page-header') as UmPageHeader
  let state = { ...initial }
  el.addEventListener('um-tab-select', e => {
    const detail = (e as CustomEvent<{ value: string; tab: PageHeaderTab; originalEvent: Event }>).detail
    state.onTabSelect?.(detail.value, detail.tab, detail.originalEvent)
  })
  const apply = (props: PageHeaderContractProps) => {
    el.setAttribute('title', props.title)
    if (props.subtitle) el.setAttribute('subtitle', props.subtitle)
    if (props.headingLevel) el.setAttribute('heading-level', String(props.headingLevel))
    if (props.backHref) el.setAttribute('back-href', props.backHref)
    if (props.backLabel) el.setAttribute('back-label', props.backLabel)
    if (props.breadcrumbs) el.breadcrumbs = props.breadcrumbs
    if (props.tabs) el.tabs = props.tabs
    if (props.activeTab !== undefined) el.setAttribute('active-tab', props.activeTab)
    else el.removeAttribute('active-tab')
    if (props.defaultActiveTab !== undefined) el.setAttribute('default-active-tab', props.defaultActiveTab)
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})

describe('UmPageHeader', () => {
  it('shows a badge added later and keeps focus on the back link when only the title changes', async () => {
    const el = document.createElement('um-page-header') as UmPageHeader
    el.setAttribute('title', 'Algorithms')
    el.setAttribute('back-href', '#courses')
    document.body.append(el)
    const back = el.querySelector<HTMLAnchorElement>('.page-header-back')!
    back.focus()

    const badge = document.createElement('span')
    badge.slot = 'badge'
    badge.textContent = 'Draft'
    el.append(badge)
    await flush()
    expect(el.querySelector('.page-header-title-row')?.contains(badge)).toBe(true)
    expect(badge.closest('[hidden]')).toBeNull()

    el.setAttribute('title', 'Data structures')
    expect(el.querySelector('.page-header-title')?.textContent).toBe('Data structures')
    expect(document.activeElement).toBe(back)
    el.remove()
  })
})
