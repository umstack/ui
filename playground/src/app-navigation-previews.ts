import {
  reorderTabBarItems,
  type TabBarReorderEvent,
  type UmAccountSwitcher,
  type UmAppFrame,
  type UmBottomNav,
  type UmHelpPanel,
  type UmMegaMenu,
  type UmNavigationProgress,
  type UmPageHeader,
  type UmTabBar,
  type UmTableOfContents,
} from '@umstack/web'
import { getLocale } from './i18n'
import { section, showcase } from './showcase'
import {
  sampleAccountActions,
  sampleAccounts,
  sampleBottomNavItems,
  sampleBreadcrumbTrail,
  sampleHelpContexts,
  sampleMegaMenuItems,
  samplePageHeaderTabs,
  sampleTabBarItems,
  sampleTocItems,
} from './app-navigation-example-data'
import type { RemixAppNavKind } from './remix-app-navigation'

const text = (en: string, uk: string) => getLocale() === 'uk' ? uk : en

function mountRemixAsync(host: HTMLElement, kind: RemixAppNavKind): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-app-navigation').then(({ mountRemixAppNavigation }) => {
    if (!disposed) dispose = mountRemixAppNavigation(host, kind)
  })
  return () => { disposed = true; dispose?.() }
}

/* ── AppFrame (582) ───────────────────────────────────── */

export function appFramePreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Contained desktop & phone frame', 'Вбудований каркас для десктопу й телефону'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" id="af-fold-btn">${text('Toggle sidebar fold', 'Згорнути / розгорнути бічне меню')}</button>
          <button type="button" id="af-mobile-btn">${text('Toggle phone drawer', 'Відкрити / закрити меню телефону')}</button>
        </div>
        <um-app-frame id="demo-app-frame" collapsible style="block-size:20rem">
          <div slot="header" style="display:flex;align-items:center;justify-content:space-between;inline-size:100%;gap:0.75rem">
            <strong>UMSystem Portal</strong>
            <span style="font-size:0.875rem;opacity:0.75">${text('Fall 2026', 'Осінь 2026')}</span>
          </div>
          <div slot="sidebar">
            <um-sidebar-nav label="App frame sections">
              <um-sidebar-nav-group title="Workspace" default-open>
                <um-nav-link href="#af-courses" active>Courses</um-nav-link>
                <um-nav-link href="#af-schedule">Schedule</um-nav-link>
                <um-nav-link href="#af-grades">Grades</um-nav-link>
              </um-sidebar-nav-group>
            </um-sidebar-nav>
          </div>
          <div style="display:grid;gap:0.5rem">
            <h3 style="margin:0">${text('Main content region', 'Основна область вмісту')}</h3>
            <p style="margin:0;opacity:0.8">${text('Links remain real anchors, sidebar folds to icons, and mobile menu restores focus on Escape.', 'Посилання лишаються звичайними посиланнями, бічне меню згортається до піктограм, а Escape закриває меню телефону й повертає фокус на кнопку.')}</p>
          </div>
          <div slot="bottom">
            <um-bottom-nav id="af-phone-nav" position="static" label="Phone tabs"></um-bottom-nav>
          </div>
        </um-app-frame>
        <output id="af-status" aria-live="polite">${text('Collapsed: false; Mobile menu: false', 'Згорнуто: false; Мобільне меню: false')}</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:100%">
        <um-app-frame collapsible style="block-size:14rem">
          <div slot="header"><strong>Портал курсів</strong></div>
          <div slot="sidebar">
            <um-sidebar-nav label="Розділи">
              <um-nav-link href="#rtl-1" active>Курси</um-nav-link>
              <um-nav-link href="#rtl-2">Розклад</um-nav-link>
            </um-sidebar-nav>
          </div>
          <p style="margin:0">Основний вміст сторінки у режимі RTL.</p>
        </um-app-frame>
      </div>
    `),
    section('Remix', '<div id="remix-app-frame-demo" style="inline-size:100%"></div>'),
  )

  const frame = c.querySelector<UmAppFrame>('#demo-app-frame')!
  const phoneNav = c.querySelector<UmBottomNav>('#af-phone-nav')!
  const status = c.querySelector<HTMLOutputElement>('#af-status')!
  phoneNav.items = sampleBottomNavItems
  phoneNav.setAttribute('default-value', 'courses')

  const updateStatus = () => {
    status.textContent = `Collapsed: ${frame.sidebarCollapsed}; Mobile menu: ${frame.mobileMenuOpen}`
  }

  const ac = new AbortController()
  c.querySelector('#af-fold-btn')!.addEventListener('click', () => {
    frame.sidebarCollapsed = !frame.sidebarCollapsed
    updateStatus()
  }, { signal: ac.signal })
  c.querySelector('#af-mobile-btn')!.addEventListener('click', () => {
    frame.mobileMenuOpen = !frame.mobileMenuOpen
    updateStatus()
  }, { signal: ac.signal })
  frame.addEventListener('um-sidebar-collapsed-change', () => updateStatus(), { signal: ac.signal })
  frame.addEventListener('um-mobile-menu-open-change', e => {
    frame.mobileMenuOpen = (e as CustomEvent<{ open: boolean }>).detail.open
    updateStatus()
  }, { signal: ac.signal })
  frame.addEventListener('click', e => {
    const link = (e.target as Element | null)?.closest('a')
    if (link) e.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-app-frame-demo')!, 'app-frame')
  return () => { ac.abort(); disposeRemix() }
}

/* ── BottomNav (583) ──────────────────────────────────── */

export function bottomNavPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Phone bottom bar with real links & badges', 'Нижня панель вкладок для телефону зі справжніми посиланнями'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:26rem">
        <um-bottom-nav id="demo-bottom-nav" position="static" label="Primary phone navigation" default-value="courses"></um-bottom-nav>
        <output id="bn-status" aria-live="polite">Active: courses</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:100%;max-inline-size:26rem">
        <um-bottom-nav id="demo-bottom-nav-rtl" position="static" label="Навігація телефону" default-value="courses"></um-bottom-nav>
      </div>
    `),
    section('Remix', '<div id="remix-bottom-nav-demo" style="inline-size:100%;max-inline-size:26rem"></div>'),
  )

  const nav = c.querySelector<UmBottomNav>('#demo-bottom-nav')!
  const rtl = c.querySelector<UmBottomNav>('#demo-bottom-nav-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#bn-status')!
  nav.items = sampleBottomNavItems
  rtl.items = sampleBottomNavItems

  const ac = new AbortController()
  nav.addEventListener('um-select', e => {
    const detail = (e as CustomEvent<{ value: string; originalEvent?: Event }>).detail
    detail.originalEvent?.preventDefault()
    status.textContent = `Active: ${detail.value}`
  }, { signal: ac.signal })
  rtl.addEventListener('um-select', e => {
    ;(e as CustomEvent<{ originalEvent?: Event }>).detail.originalEvent?.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-bottom-nav-demo')!, 'bottom-nav')
  return () => { ac.abort(); disposeRemix() }
}

/* ── TabBar (584 & 585) ───────────────────────────────── */

export function tabBarPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Overflow More menu + closable, addable & movable tabs', 'Вкладки з меню «Ще», закриттям, додаванням і переміщенням'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <div style="inline-size:28rem;max-inline-size:100%;border:1px dashed var(--um-divider);padding:0.5rem;border-radius:var(--um-radius-md)">
          <um-tab-bar id="demo-tab-bar" label="Course workspace tabs" addable reorderable max-visible="4" default-value="overview"></um-tab-bar>
        </div>
        <output id="tb-status" aria-live="polite">Active: overview (7 tabs)</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:24rem;max-inline-size:100%">
        <um-tab-bar id="demo-tab-bar-rtl" label="Вкладки курсу" addable reorderable max-visible="4" default-value="overview"></um-tab-bar>
      </div>
    `),
    section('Remix', '<div id="remix-tab-bar-demo" style="inline-size:100%"></div>'),
  )

  const bar = c.querySelector<UmTabBar>('#demo-tab-bar')!
  const rtl = c.querySelector<UmTabBar>('#demo-tab-bar-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#tb-status')!
  let items = [...sampleTabBarItems]
  let counter = items.length
  bar.items = items
  rtl.items = [...sampleTabBarItems]

  const ac = new AbortController()
  bar.addEventListener('um-select', e => {
    const val = (e as CustomEvent<{ value: string }>).detail.value
    status.textContent = `Active: ${val} (${items.length} tabs)`
  }, { signal: ac.signal })
  bar.addEventListener('um-close', e => {
    const closed = (e as CustomEvent<{ value: string }>).detail.value
    items = items.filter(t => t.value !== closed)
    bar.items = items
    status.textContent = `Closed ${closed} (${items.length} tabs left)`
  }, { signal: ac.signal })
  bar.addEventListener('um-add', () => {
    counter += 1
    const next = { value: `module-${counter}`, label: `Module ${counter}`, closable: true }
    items = [...items, next]
    bar.items = items
    bar.setAttribute('value', next.value)
    bar.removeAttribute('value')
    status.textContent = `Added ${next.label} (${items.length} tabs)`
  }, { signal: ac.signal })
  bar.addEventListener('um-reorder', e => {
    const detail = (e as CustomEvent<TabBarReorderEvent>).detail
    items = reorderTabBarItems(items, detail.fromIndex, detail.toIndex)
    bar.items = items
    status.textContent = `Reordered (${items.map(t => t.label).slice(0, 3).join(', ')}…)`
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-tab-bar-demo')!, 'tab-bar')
  return () => { ac.abort(); disposeRemix() }
}

/* ── TableOfContents (586) ────────────────────────────── */

export function tableOfContentsPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Interactive page contents with current section marker', 'Зміст сторінки з позначенням поточного розділу'), `
      <div style="display:flex;flex-wrap:wrap;gap:1.25rem;inline-size:100%;align-items:start">
        <div style="display:grid;gap:0.75rem;flex:999 1 15rem;min-inline-size:0">
          ${sampleTocItems.map(item => `
            <section id="${item.id}" style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-md)">
              <h${item.level} style="margin:0 0 0.25rem">${item.label}</h${item.level}>
              <p style="margin:0;opacity:0.8;font-size:0.875rem">${text('Select any link in the table of contents to mark that section active.', 'Виберіть будь-яке посилання у змісті, щоб позначити розділ активним.')}</p>
            </section>
          `).join('')}
        </div>
        <div style="position:sticky;top:1rem;flex:1 1 15rem;min-inline-size:0">
          <um-table-of-contents id="demo-toc" title="On this page" default-active-id="toc-overview"></um-table-of-contents>
          <output id="toc-status" aria-live="polite" style="display:block;margin-top:0.5rem;font-size:0.875rem">Active: toc-overview</output>
        </div>
      </div>
    `),
    section('Remix', '<div id="remix-toc-demo" style="inline-size:100%"></div>'),
  )

  const toc = c.querySelector<UmTableOfContents>('#demo-toc')!
  const status = c.querySelector<HTMLOutputElement>('#toc-status')!
  toc.items = sampleTocItems

  const ac = new AbortController()
  toc.addEventListener('um-active-change', e => {
    status.textContent = `Active: ${(e as CustomEvent<{ id: string }>).detail.id}`
  }, { signal: ac.signal })
  toc.addEventListener('click', e => {
    if ((e.target as Element | null)?.closest('a')) e.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-toc-demo')!, 'table-of-contents')
  return () => { ac.abort(); disposeRemix() }
}

/* ── PageHeader (587) ─────────────────────────────────── */

export function pageHeaderPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Title, breadcrumbs, actions & real-link tabs', 'Заголовок сторінки, шлях, дії та вкладки-посилання'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <um-page-header
          id="demo-page-header"
          title="Algorithms & Data Structures"
          subtitle="Fall 2026 syllabus, modules, and student progress."
          default-active-tab="overview"
        >
          <div slot="actions" style="display:flex;gap:0.5rem">
            <um-button size="sm" variant="bordered">Export</um-button>
            <um-button size="sm" color="primary">Publish</um-button>
          </div>
        </um-page-header>
        <output id="ph-status" aria-live="polite">Active tab: overview</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:100%">
        <um-page-header id="demo-page-header-rtl" title="Алгоритми та структури даних" subtitle="Навчальний план та розклад" default-active-tab="overview"></um-page-header>
      </div>
    `),
    section('Remix', '<div id="remix-page-header-demo" style="inline-size:100%"></div>'),
  )

  const header = c.querySelector<UmPageHeader>('#demo-page-header')!
  const rtl = c.querySelector<UmPageHeader>('#demo-page-header-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#ph-status')!
  header.breadcrumbs = sampleBreadcrumbTrail
  header.tabs = samplePageHeaderTabs
  rtl.tabs = samplePageHeaderTabs

  const ac = new AbortController()
  header.addEventListener('um-tab-select', e => {
    const detail = (e as CustomEvent<{ value: string; originalEvent?: Event }>).detail
    detail.originalEvent?.preventDefault()
    status.textContent = `Active tab: ${detail.value}`
  }, { signal: ac.signal })
  header.addEventListener('click', e => {
    if ((e.target as Element | null)?.closest('a')) e.preventDefault()
  }, { signal: ac.signal })
  rtl.addEventListener('um-tab-select', e => {
    ;(e as CustomEvent<{ originalEvent?: Event }>).detail.originalEvent?.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-page-header-demo')!, 'page-header')
  return () => { ac.abort(); disposeRemix() }
}

/* ── AccountSwitcher (589) ────────────────────────────── */

export function accountSwitcherPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Organization & account switcher with search', 'Перемикач організацій і облікових записів із пошуком'), `
      <div style="display:grid;gap:0.75rem;max-inline-size:20rem">
        <um-account-switcher id="demo-account-switcher" default-value="knu" searchable></um-account-switcher>
        <output id="as-status" aria-live="polite">Selected: knu</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="max-inline-size:20rem">
        <um-account-switcher id="demo-account-switcher-rtl" default-value="knu" searchable></um-account-switcher>
      </div>
    `),
    section('Remix', '<div id="remix-account-switcher-demo" style="inline-size:100%"></div>'),
  )

  const sw = c.querySelector<UmAccountSwitcher>('#demo-account-switcher')!
  const rtl = c.querySelector<UmAccountSwitcher>('#demo-account-switcher-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#as-status')!
  sw.items = sampleAccounts
  sw.actions = sampleAccountActions
  rtl.items = sampleAccounts
  rtl.actions = sampleAccountActions

  const ac = new AbortController()
  sw.addEventListener('um-select', e => {
    const detail = (e as CustomEvent<{ value: string; originalEvent?: Event }>).detail
    detail.originalEvent?.preventDefault()
    status.textContent = `Selected: ${detail.value}`
  }, { signal: ac.signal })
  sw.addEventListener('um-action', e => {
    const detail = (e as CustomEvent<{ value: string; originalEvent?: Event }>).detail
    detail.originalEvent?.preventDefault()
    status.textContent = `Action: ${detail.value}`
  }, { signal: ac.signal })
  rtl.addEventListener('um-select', e => {
    ;(e as CustomEvent<{ originalEvent?: Event }>).detail.originalEvent?.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-account-switcher-demo')!, 'account-switcher')
  return () => { ac.abort(); disposeRemix() }
}

/* ── NavigationProgress (593) ─────────────────────────── */

export function navigationProgressPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Top loading bar with trickle & Navigation API support', 'Лінія завантаження вгорі з підтримкою Navigation API'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <um-navigation-progress id="demo-nav-progress" position="static" use-navigation-api="false" delay="0" value="65"></um-navigation-progress>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" id="np-start">${text('Simulate navigation', 'Імітувати перехід')}</button>
          <button type="button" id="np-done">${text('Complete', 'Завершити')}</button>
          <button type="button" id="np-half">50%</button>
        </div>
        <output id="np-status" aria-live="polite">Value: 65%</output>
      </div>
    `),
    section('Remix', '<div id="remix-nav-progress-demo" style="inline-size:100%"></div>'),
  )

  const bar = c.querySelector<UmNavigationProgress>('#demo-nav-progress')!
  const status = c.querySelector<HTMLOutputElement>('#np-status')!
  const ac = new AbortController()

  c.querySelector('#np-start')!.addEventListener('click', () => {
    bar.removeAttribute('value')
    bar.setAttribute('active', 'true')
    status.textContent = 'Navigating (trickling)…'
  }, { signal: ac.signal })
  c.querySelector('#np-done')!.addEventListener('click', () => {
    bar.setAttribute('active', 'false')
    bar.setAttribute('value', '100')
    status.textContent = 'Navigation complete (100%)'
  }, { signal: ac.signal })
  c.querySelector('#np-half')!.addEventListener('click', () => {
    bar.setAttribute('active', 'false')
    bar.setAttribute('value', '50')
    status.textContent = 'Value: 50%'
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-nav-progress-demo')!, 'navigation-progress')
  return () => { ac.abort(); disposeRemix() }
}

/* ── MegaMenu (595) ───────────────────────────────────── */

export function megaMenuPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Wide multi-column site navigation with featured panel', 'Широке меню з колонками та виділеною карткою'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%;min-block-size:16rem;align-content:start">
        <um-mega-menu id="demo-mega-menu" label="University navigation"></um-mega-menu>
        <output id="mm-status" aria-live="polite">Open panel: none</output>
      </div>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:100%;min-block-size:12rem;align-content:start">
        <um-mega-menu id="demo-mega-menu-rtl" label="Навігація сайту"></um-mega-menu>
      </div>
    `),
    section('Remix', '<div id="remix-mega-menu-demo" style="inline-size:100%"></div>'),
  )

  const menu = c.querySelector<UmMegaMenu>('#demo-mega-menu')!
  const rtl = c.querySelector<UmMegaMenu>('#demo-mega-menu-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#mm-status')!
  menu.items = sampleMegaMenuItems
  rtl.items = sampleMegaMenuItems

  const ac = new AbortController()
  menu.addEventListener('um-open-value-change', e => {
    const val = (e as CustomEvent<{ value: string | null }>).detail.value
    status.textContent = `Open panel: ${val ?? 'none'}`
  }, { signal: ac.signal })
  menu.addEventListener('click', e => {
    const link = (e.target as Element | null)?.closest('a')
    if (link) {
      e.preventDefault()
      status.textContent = `Navigated to: ${link.getAttribute('href')}`
    }
  }, { signal: ac.signal })
  rtl.addEventListener('click', e => {
    if ((e.target as Element | null)?.closest('a')) e.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-mega-menu-demo')!, 'mega-menu')
  return () => { ac.abort(); disposeRemix() }
}

/* ── HelpPanel (608) ──────────────────────────────────── */

export function helpPanelPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section(text('Context-aware help panel with cross-topic search', 'Контекстна панель довідки з пошуком по всіх темах'), `
      <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" data-page="/courses/algorithms">${text('Course page', 'Сторінка курсу')}</button>
          <button type="button" data-page="/billing/invoices">${text('Billing page', 'Сторінка оплати')}</button>
          <button type="button" data-page="/dashboard">${text('Dashboard', 'Головна')}</button>
          <button type="button" id="hp-reopen">${text('Reopen panel', 'Відкрити панель')}</button>
        </div>
        <um-help-panel id="demo-help-panel" page-key="/courses/algorithms" default-open="true"></um-help-panel>
        <output id="hp-status" aria-live="polite">Page: /courses/algorithms; Open: true</output>
      </div>
    `),
    section('Remix', '<div id="remix-help-panel-demo" style="inline-size:100%"></div>'),
  )

  const panel = c.querySelector<UmHelpPanel>('#demo-help-panel')!
  const status = c.querySelector<HTMLOutputElement>('#hp-status')!
  panel.contexts = sampleHelpContexts

  const ac = new AbortController()
  for (const btn of c.querySelectorAll<HTMLButtonElement>('button[data-page]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.page!
      panel.setAttribute('page-key', key)
      panel.setAttribute('open', 'true')
      status.textContent = `Page: ${key}; Open: true`
    }, { signal: ac.signal })
  }
  c.querySelector('#hp-reopen')!.addEventListener('click', () => {
    panel.setAttribute('open', 'true')
    status.textContent = `Page: ${panel.getAttribute('page-key')}; Open: true`
  }, { signal: ac.signal })
  panel.addEventListener('um-open-change', e => {
    const open = (e as CustomEvent<{ open: boolean }>).detail.open
    panel.setAttribute('open', String(open))
    status.textContent = `Page: ${panel.getAttribute('page-key')}; Open: ${open}`
  }, { signal: ac.signal })
  panel.addEventListener('click', e => {
    if ((e.target as Element | null)?.closest('a')) e.preventDefault()
  }, { signal: ac.signal })

  const disposeRemix = mountRemixAsync(c.querySelector('#remix-help-panel-demo')!, 'help-panel')
  return () => { ac.abort(); disposeRemix() }
}
