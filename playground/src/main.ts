import {
  createIconElement,
  iconChevronDown,
  iconGlobe,
  iconMenu,
  iconMoon,
  iconSearch,
  iconSun,
  iconX,
} from '@umstack/icons'
import { describeHotkey } from '@umstack/core'
import { getBySlug } from './registry'
import { DOCS_GROUP_KEY, renderSidebar, type SidebarHandle } from './views/sidebar'
import { renderComponentPage } from './views/component-page'
import { renderHome } from './views/home'
import { renderGettingStarted } from './views/getting-started'
import { renderThemeBuilder } from './views/theme-builder'
import { mountLazyView, type RenderView } from './views/lazy-view'
import { renderPageText } from './views/page-text'
import { renderNotFound } from './views/not-found'
import { createSearchPalette, type SearchPaletteHandle } from './views/search-palette'
import { disposePreview } from './previews'
import {
  SUPPORTED_LOCALES,
  getLocale,
  getLocaleLoadError,
  initLocale,
  isLocaleLoading,
  retryLocaleLoad,
  setLocale,
  subscribeLocale,
  t,
  type Locale,
} from './i18n'
import { getResolvedTheme, getTheme, setTheme, subscribeTheme, type ThemePreference } from './theme'
import { docsPageTitle, type DocsPageRoute } from './docs-pages'
import { el } from './ui'
import { formatDocumentTitle, parseRoute, type ShellRoute } from './shell-routing'
import { ScrollMemory } from './shell-scroll'
import { SidebarState } from './shell-sidebar-state'
import './views/shell.css'

const GITHUB_URL = 'https://github.com/umstack/ui'
const PRIMARY_DOCS_ROUTES: readonly DocsPageRoute[] = ['getting-started', 'guides', 'theme-builder']
const SVG_NS = 'http://www.w3.org/2000/svg'

function requireElement<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!(node instanceof HTMLElement)) {
    throw new Error(`Missing required shell element: #${id}`)
  }
  return node as T
}

function createGitHubMark(size = 18): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'currentColor')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.setAttribute('class', 'topbar__icon')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute(
    'd',
    'M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z',
  )
  svg.append(path)
  return svg
}

function createThemeIcon(size = 16): SVGSVGElement {
  const icon = getResolvedTheme() === 'dark' ? iconMoon : iconSun
  return createIconElement(icon, { size, strokeWidth: 1.75, className: 'topbar__icon' })
}

const topbarEl = requireElement<HTMLElement>('topbar')
const topbarNavEl = requireElement<HTMLElement>('topbar-nav')
const topbarGithubEl = requireElement<HTMLAnchorElement>('topbar-github')
const sidebarEl = requireElement<HTMLElement>('sidebar')
const mainEl = requireElement<HTMLElement>('main')
const navigationToggle = requireElement<HTMLButtonElement>('navigation-toggle')
const navDrawer = requireElement<HTMLDialogElement>('nav-drawer')
const navDrawerTitle = requireElement<HTMLElement>('nav-drawer-title')
const navDrawerClose = requireElement<HTMLButtonElement>('nav-drawer-close')
const navDrawerQuick = requireElement<HTMLElement>('nav-drawer-quick')
const navDrawerBody = requireElement<HTMLElement>('nav-drawer-body')
const navDrawerFooter = requireElement<HTMLElement>('nav-drawer-footer')
const searchTrigger = requireElement<HTMLButtonElement>('search-trigger')
const settingsTrigger = requireElement<HTMLButtonElement>('settings-trigger')
const settingsEl = requireElement<HTMLElement>('playground-settings')
const routeAnnouncer = requireElement<HTMLElement>('route-announcer')
const localeErrorBanner = document.getElementById('locale-error-banner')
const mobileLayout = window.matchMedia('(max-width: 768px)')

const searchHotkey = 'mod+k'
const searchHint = describeHotkey(searchHotkey)
const scrollMemory = new ScrollMemory({ storage: safeSessionStorage() })
const sidebarState = new SidebarState({ collapsed: [DOCS_GROUP_KEY] })

let activeScrollKey: string | null = null
let activeRouteKey: string | null = null
let isRouting = false
let disposeView: (() => void) | undefined
let restoreNavToggleOnClose = true
let themeIconHost: HTMLElement | null = null
let settingsThemeIconHost: HTMLElement | null = null

// A responsive display:none rule can blur the sidebar before matchMedia fires.
let lastFocusedElement: EventTarget | null = document.activeElement
document.addEventListener('focusin', (event) => {
  lastFocusedElement = event.target
})

function safeSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function readHistoryScrollKey(): string | null {
  const state = history.state as { scrollKey?: unknown } | null
  if (state !== null && typeof state === 'object' && typeof state.scrollKey === 'string') {
    return state.scrollKey
  }
  return null
}

function writeHistoryScrollKey(scrollKey: string) {
  try {
    const current = history.state && typeof history.state === 'object' ? history.state : {}
    history.replaceState({ ...current, scrollKey }, '')
  } catch {
    // Ignore history API restrictions in opaque origins.
  }
}

function syncTopbarOffset() {
  const bottom = Math.max(0, Math.round(topbarEl.getBoundingClientRect().bottom))
  document.documentElement.style.setProperty('--topbar-h', `${bottom}px`)
}

function mountStaticShellIcons() {
  const searchIconSlot = searchTrigger.querySelector('.topbar__search-icon')
  if (searchIconSlot) {
    searchIconSlot.replaceChildren(
      createIconElement(iconSearch, { size: 16, strokeWidth: 1.75, className: 'topbar__icon' }),
    )
  }
  topbarGithubEl.replaceChildren(createGitHubMark(18))
  navigationToggle.replaceChildren(
    createIconElement(iconMenu, { size: 18, strokeWidth: 1.75, className: 'topbar__icon' }),
  )
  navDrawerClose.replaceChildren(
    createIconElement(iconX, { size: 18, strokeWidth: 1.75, className: 'topbar__icon' }),
  )
  const globeIcon = createIconElement(iconGlobe, { size: 16, strokeWidth: 1.75, className: 'topbar__icon' })
  settingsThemeIconHost = el('span', { className: 'topbar__icon', 'aria-hidden': 'true' }, createThemeIcon(16))
  settingsTrigger.replaceChildren(globeIcon, settingsThemeIconHost)
  navDrawerFooter.replaceChildren(
    el(
      'a',
      {
        className: 'nav-drawer__github',
        href: GITHUB_URL,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      createGitHubMark(18),
      'GitHub',
    ),
  )
}

function syncThemeIcons() {
  if (themeIconHost) {
    themeIconHost.replaceChildren(createThemeIcon(16))
  }
  if (settingsThemeIconHost) {
    settingsThemeIconHost.replaceChildren(createThemeIcon(16))
  }
}

let sidebar: SidebarHandle | null = null
let searchPalette: SearchPaletteHandle | null = null

function syncSettingsPopoverMode() {
  if (mobileLayout.matches) {
    if (!settingsEl.hasAttribute('popover')) {
      settingsEl.setAttribute('popover', 'auto')
    }
    syncTopbarOffset()
    settingsTrigger.setAttribute('aria-expanded', String(settingsEl.matches(':popover-open')))
  } else {
    if (settingsEl.hasAttribute('popover')) {
      if (settingsEl.matches(':popover-open')) {
        settingsEl.hidePopover()
      }
      settingsEl.removeAttribute('popover')
    }
    settingsTrigger.setAttribute('aria-expanded', 'false')
  }
}

function hideSettingsPopover() {
  if (settingsEl.hasAttribute('popover') && settingsEl.matches(':popover-open')) {
    settingsEl.hidePopover()
  }
}

function renderLocaleErrorBanner() {
  if (!localeErrorBanner) return
  const err = getLocaleLoadError()
  if (!err) {
    localeErrorBanner.hidden = true
    localeErrorBanner.replaceChildren()
    return
  }
  syncTopbarOffset()
  localeErrorBanner.hidden = false
  localeErrorBanner.replaceChildren(
    el('span', { className: 'locale-error-banner__text' }, t('locale.loadError', { language: err.label })),
    el(
      'button',
      {
        type: 'button',
        className: 'locale-error-banner__retry',
        onClick() {
          void retryLocaleLoad()
        },
      },
      t('locale.retry'),
    ),
  )
}

function syncPrimaryNavActive(routeKey: string | null) {
  const links = document.querySelectorAll<HTMLAnchorElement>('.topbar__nav-link, .nav-drawer__quick-link')
  for (const link of links) {
    const linkRoute = link.dataset.route
    const isActive = routeKey !== null && linkRoute === routeKey
    if (isActive) {
      link.setAttribute('aria-current', 'page')
    } else {
      link.removeAttribute('aria-current')
    }
  }
}

function renderPrimaryNav() {
  topbarNavEl.setAttribute('aria-label', t('nav.main'))
  topbarNavEl.replaceChildren(
    ...PRIMARY_DOCS_ROUTES.map((docsRoute) =>
      el(
        'a',
        {
          className: 'topbar__nav-link',
          href: `#${docsRoute}`,
          'data-route': docsRoute,
        },
        docsPageTitle(docsRoute),
      ),
    ),
  )
  navDrawerQuick.replaceChildren(
    ...PRIMARY_DOCS_ROUTES.map((docsRoute) =>
      el(
        'a',
        {
          className: 'nav-drawer__quick-link',
          href: `#${docsRoute}`,
          'data-route': docsRoute,
        },
        docsPageTitle(docsRoute),
      ),
    ),
  )
  syncPrimaryNavActive(activeRouteKey)
}

function renderSettings() {
  const activeElement = document.activeElement
  const activeId = activeElement instanceof HTMLElement ? activeElement.id : ''

  const language = el(
    'select',
    {
      id: 'playground-language',
      className: 'playground-setting__select',
      'aria-busy': isLocaleLoading() ? 'true' : undefined,
      onChange(event: Event) {
        void setLocale((event.target as HTMLSelectElement).value as Locale)
      },
    },
    ...SUPPORTED_LOCALES.map((option) =>
      el('option', { value: option.code, lang: option.htmlLang }, option.label),
    ),
  ) as HTMLSelectElement
  language.value = getLocale()

  const theme = el(
    'select',
    {
      id: 'playground-theme',
      className: 'playground-setting__select',
      onChange(event: Event) {
        setTheme((event.target as HTMLSelectElement).value as ThemePreference)
      },
    },
    ...(['system', 'light', 'dark'] as const).map((value) =>
      el('option', { value }, t(`theme.${value}`)),
    ),
  ) as HTMLSelectElement
  theme.value = getTheme()

  themeIconHost = el('span', { className: 'playground-setting__icon', 'aria-hidden': 'true' }, createThemeIcon(16))

  const languageControl = el(
    'div',
    { className: 'playground-setting__control' },
    el(
      'span',
      { className: 'playground-setting__icon', 'aria-hidden': 'true' },
      createIconElement(iconGlobe, { size: 16, strokeWidth: 1.75, className: 'topbar__icon' }),
    ),
    language,
    el(
      'span',
      { className: 'playground-setting__chevron', 'aria-hidden': 'true' },
      createIconElement(iconChevronDown, { size: 14, strokeWidth: 1.75, className: 'topbar__icon' }),
    ),
  )

  const themeControl = el(
    'div',
    { className: 'playground-setting__control' },
    themeIconHost,
    theme,
    el(
      'span',
      { className: 'playground-setting__chevron', 'aria-hidden': 'true' },
      createIconElement(iconChevronDown, { size: 14, strokeWidth: 1.75, className: 'topbar__icon' }),
    ),
  )

  settingsEl.replaceChildren(
    el('p', { className: 'playground-settings__title' }, t('settings.title')),
    el(
      'div',
      { className: 'playground-setting' },
      el('label', { className: 'playground-setting__label', for: language.id }, t('settings.language')),
      languageControl,
    ),
    el(
      'div',
      { className: 'playground-setting' },
      el('label', { className: 'playground-setting__label', for: theme.id }, t('settings.theme')),
      themeControl,
    ),
  )

  settingsTrigger.setAttribute('aria-label', t('settings.title'))
  settingsTrigger.setAttribute('title', t('settings.title'))
  navigationToggle.setAttribute('aria-label', t('nav.components'))
  navigationToggle.setAttribute('title', t('nav.components'))
  navDrawerTitle.textContent = t('nav.components')
  navDrawerClose.setAttribute('aria-label', t('nav.close'))
  sidebarEl.setAttribute('aria-label', t('nav.components'))

  const searchLabel = searchTrigger.querySelector('.topbar__search-label')
  if (searchLabel) searchLabel.textContent = t('search.trigger')
  const searchKbd = searchTrigger.querySelector('.topbar__search-kbd')
  if (searchKbd) searchKbd.textContent = searchHint.keys.join(' ')
  searchTrigger.setAttribute('aria-keyshortcuts', searchHint.ariaKeyShortcuts)

  const skipLink = document.getElementById('skip-link')
  if (skipLink) skipLink.textContent = t('nav.skipToContent')

  renderPrimaryNav()
  renderLocaleErrorBanner()
  syncThemeIcons()

  if (activeId === language.id || activeId === theme.id) {
    const restored = document.getElementById(activeId)
    if (restored) restored.focus()
  }
}

function attachSidebarToDesktop() {
  if (sidebarEl.parentElement !== document.body) {
    const scrollTop = sidebarState.scrollTop
    document.body.insertBefore(sidebarEl, routeAnnouncer)
    sidebarEl.scrollTop = scrollTop
  }
}

function syncSidebarInert() {
  sidebarEl.inert = mobileLayout.matches && !navDrawer.open
}

function setNavigationOpen(open: boolean, restoreFocus = false) {
  if (open && mobileLayout.matches) {
    hideSettingsPopover()
    if (sidebarEl.parentElement !== navDrawerBody) {
      navDrawerBody.append(sidebarEl)
    }
    sidebarEl.inert = false
    sidebarEl.scrollTop = sidebarState.scrollTop
    restoreNavToggleOnClose = true
    if (!navDrawer.open) {
      navDrawer.showModal()
    }
    navigationToggle.setAttribute('aria-expanded', 'true')
    return
  }

  restoreNavToggleOnClose = restoreFocus && mobileLayout.matches
  if (navDrawer.open) {
    navDrawer.close()
  } else {
    attachSidebarToDesktop()
    navigationToggle.setAttribute('aria-expanded', 'false')
    syncSidebarInert()
    if (restoreFocus && mobileLayout.matches) {
      navigationToggle.focus()
    }
  }
}

navDrawer.addEventListener('close', () => {
  sidebarState.scrollTop = sidebarEl.scrollTop
  attachSidebarToDesktop()
  navigationToggle.setAttribute('aria-expanded', 'false')
  syncSidebarInert()
  const shouldRestore = restoreNavToggleOnClose
  restoreNavToggleOnClose = true
  if (shouldRestore && mobileLayout.matches) {
    navigationToggle.focus()
  }
})

navDrawer.addEventListener('click', (event) => {
  if (event.target === navDrawer) {
    setNavigationOpen(false, true)
  }
})

navDrawerClose.addEventListener('click', () => {
  setNavigationOpen(false, true)
})

settingsEl.addEventListener('toggle', (event) => {
  const toggleEvent = event as ToggleEvent
  if (toggleEvent.newState === 'open') {
    syncTopbarOffset()
    if (navDrawer.open) setNavigationOpen(false, false)
  }
  settingsTrigger.setAttribute('aria-expanded', String(toggleEvent.newState === 'open'))
})

searchTrigger.addEventListener('click', () => {
  if (searchPalette) searchPalette.open()
})

navigationToggle.addEventListener('click', () => {
  setNavigationOpen(!navDrawer.open, false)
})

mobileLayout.addEventListener('change', () => {
  const focusWasInSidebar = lastFocusedElement instanceof Node && sidebarEl.contains(lastFocusedElement)
  syncSettingsPopoverMode()
  setNavigationOpen(false, focusWasInSidebar)
})

window.addEventListener('resize', () => {
  syncTopbarOffset()
})

document.addEventListener('keydown', (event) => {
  if (searchPalette && searchPalette.isOpen()) return

  const target = event.target
  if (
    event.key === '/' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !(target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"], dialog[open]'))
  ) {
    event.preventDefault()
    if (searchPalette) searchPalette.open()
  }
})

function focusRoute() {
  hideSettingsPopover()
  setNavigationOpen(false, false)
  mainEl.focus({ preventScroll: true })
}

function followCurrentRoute(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link || link.hash !== location.hash) return

  event.preventDefault()
  focusRoute()
}

mainEl.addEventListener('scroll', () => {
  if (!isRouting && activeScrollKey) {
    scrollMemory.record(activeScrollKey, mainEl.scrollTop)
  }
}, { passive: true })
// Covers reloads and tab closes; route changes persist through enter().
window.addEventListener('pagehide', () => scrollMemory.persist())

function announceRoute(label: string) {
  routeAnnouncer.textContent = ''
  routeAnnouncer.textContent = t('nav.routeChanged', { title: label })
}

function activeKeyForRoute(parsed: ShellRoute): string | null {
  if (parsed.kind === 'component') return parsed.slug
  if (parsed.kind === 'guide') return 'guides'
  if (parsed.kind === 'home' || parsed.kind === 'not-found') return null
  return parsed.kind
}

function route(options: { announce?: boolean; preserveScroll?: boolean; scrollSidebar?: boolean } = {}) {
  const { announce = false, preserveScroll = false, scrollSidebar = true } = options
  const preservedTop = mainEl.scrollTop

  if (!preserveScroll && activeScrollKey) {
    scrollMemory.record(activeScrollKey, mainEl.scrollTop)
  }

  isRouting = true
  try {
    disposePreview()
    if (disposeView) {
      disposeView()
      disposeView = undefined
    }
    const parsed = parseRoute(location.hash, (slug) => getBySlug(slug) !== undefined)
    const entry = parsed.kind === 'component' ? getBySlug(parsed.slug) : undefined

    let targetScrollTop = preservedTop
    // A section link applies to a new visit, not to Back/Forward, reloads or language changes.
    let isNewVisit = false
    if (!preserveScroll) {
      const existingKey = readHistoryScrollKey()
      const scrollEntry = scrollMemory.enter(existingKey)
      activeScrollKey = scrollEntry.key
      if (!scrollEntry.isRestored || existingKey !== scrollEntry.key) {
        writeHistoryScrollKey(scrollEntry.key)
      }
      targetScrollTop = scrollEntry.restoredTop
      isNewVisit = !scrollEntry.isRestored
    }

    const setTitle = (guideTitle?: string) => {
      document.title = formatDocumentTitle(parsed, {
        appTitle: t('app.title'),
        gettingStarted: docsPageTitle('getting-started'),
        themeBuilder: docsPageTitle('theme-builder'),
        agentTools: docsPageTitle('agent-tools'),
        propsManifest: docsPageTitle('props-manifest'),
        localization: docsPageTitle('localization'),
        developerTools: docsPageTitle('developer-tools'),
        whichComponent: docsPageTitle('which-component'),
        realApps: docsPageTitle('real-apps'),
        changelog: docsPageTitle('changelog'),
        migration: docsPageTitle('migration'),
        guides: docsPageTitle('guides'),
        guideTitle: guideTitle ?? docsPageTitle('guides'),
        frameworksCompare: docsPageTitle('frameworks-compare'),
        notFound: t('notFound.title'),
        componentName: entry ? entry.name : undefined,
      })
    }
    setTitle()

    // These pages carry their own code and texts, which only their visitors need.
    const openLazy = (load: () => Promise<RenderView>) => {
      disposeView = mountLazyView(mainEl, async () => {
        const render = await load()
        return (container) => renderPageText(container, render)
      }, () => {
        // The loading message is too short to scroll, so the position returns with the page.
        if (targetScrollTop) mainEl.scrollTo({ top: targetScrollTop, left: 0, behavior: 'instant' })
      })
    }

    let announcedTitle: string | null = t('app.title')
    activeRouteKey = activeKeyForRoute(parsed)
    syncPrimaryNavActive(activeRouteKey)
    if (sidebar) {
      sidebar.setActive(activeRouteKey, { scroll: scrollSidebar })
    }

    if (parsed.kind === 'getting-started') {
      announcedTitle = docsPageTitle('getting-started')
      disposeView = renderPageText(mainEl, renderGettingStarted)
    } else if (parsed.kind === 'theme-builder') {
      announcedTitle = docsPageTitle('theme-builder')
      const { theme } = parsed
      disposeView = renderPageText(mainEl, (page) => renderThemeBuilder(page, theme))
    } else if (parsed.kind === 'agent-tools') {
      announcedTitle = docsPageTitle('agent-tools')
      openLazy(async () => (await import('./views/agent-tools')).renderAgentTools)
    } else if (parsed.kind === 'props-manifest') {
      announcedTitle = docsPageTitle('props-manifest')
      openLazy(async () => (await import('./views/props-manifest')).renderPropsManifest)
    } else if (parsed.kind === 'localization') {
      announcedTitle = docsPageTitle('localization')
      openLazy(async () => (await import('./views/localization')).renderLocalizationPage)
    } else if (parsed.kind === 'developer-tools') {
      announcedTitle = docsPageTitle('developer-tools')
      const toolSection = parsed.section
      openLazy(async () => {
        const { renderDeveloperTools } = await import('./views/developer-tools')
        return (container) => renderDeveloperTools(container, toolSection)
      })
    } else if (parsed.kind === 'which-component') {
      announcedTitle = docsPageTitle('which-component')
      openLazy(async () => (await import('./views/which-component')).renderWhichComponent)
    } else if (parsed.kind === 'real-apps') {
      announcedTitle = docsPageTitle('real-apps')
      openLazy(async () => (await import('./views/app-showcase')).renderRealAppsPage)
    } else if (parsed.kind === 'changelog') {
      announcedTitle = docsPageTitle('changelog')
      openLazy(async () => {
        const { renderChangelog } = await import('./views/changelog')
        return (container) => renderChangelog(container, parsed.slug)
      })
    } else if (parsed.kind === 'migration') {
      announcedTitle = docsPageTitle('migration')
      openLazy(async () => {
        const { renderMigrationPage } = await import('./views/migration')
        return (container) => renderMigrationPage(container, parsed.source)
      })
    } else if (parsed.kind === 'guides') {
      announcedTitle = docsPageTitle('guides')
      openLazy(async () => (await import('./views/guide-page')).renderGuidesIndex)
    } else if (parsed.kind === 'guide') {
      // The title comes with the guide, so the page is announced once it is known.
      announcedTitle = null
      const guideSection = isNewVisit ? parsed.section : undefined
      openLazy(async () => {
        const { renderGuidePage } = await import('./views/guide-page')
        return (container) => {
          const title = renderGuidePage(container, parsed.id, guideSection)
          setTitle(title)
          if (announce) announceRoute(title)
        }
      })
    } else if (parsed.kind === 'frameworks-compare') {
      announcedTitle = docsPageTitle('frameworks-compare')
      openLazy(async () => (await import('./views/frameworks-compare')).renderFrameworksCompare)
    } else if (parsed.kind === 'component' && entry) {
      announcedTitle = entry.name
      renderComponentPage(mainEl, entry, isNewVisit ? parsed.section : undefined)
    } else if (parsed.kind === 'not-found') {
      announcedTitle = `${t('notFound.title')} #${parsed.slug}`
      renderNotFound(mainEl, {
        slug: parsed.slug,
        onOpenSearch: (initialQuery) => {
          if (searchPalette) searchPalette.open(initialQuery)
        },
      })
    } else {
      renderHome(mainEl, {
        onOpenSearch: () => {
          if (searchPalette) searchPalette.open()
        },
      })
    }

    mainEl.scrollTo({ top: targetScrollTop, left: 0, behavior: 'instant' })
    if (announce && announcedTitle !== null) announceRoute(announcedTitle)
  } finally {
    isRouting = false
  }
}

async function bootstrap() {
  // Load only the saved or browser-matched language before first paint (no flash of English).
  await initLocale()
  delete document.documentElement.dataset.i18nLoading

  mountStaticShellIcons()
  syncSettingsPopoverMode()
  syncTopbarOffset()

  searchPalette = createSearchPalette({
    hotkey: searchHotkey,
    // Closing mobile navigation first returns focus to the toggle so closing search restores it there.
    onBeforeOpen() {
      hideSettingsPopover()
      if (navDrawer.open) setNavigationOpen(false, true)
    },
    onSelect(slug) {
      const nextHash = `#${slug}`
      if (location.hash === nextHash) {
        focusRoute()
        return
      }
      location.hash = nextHash
    },
  })

  sidebar = renderSidebar(sidebarEl, sidebarState)
  syncSidebarInert()

  let lastRenderedLocale = getLocale()
  subscribeLocale(() => {
    renderLocaleErrorBanner()
    const currentLocale = getLocale()
    if (isLocaleLoading()) {
      const select = document.getElementById('playground-language')
      if (select) select.setAttribute('aria-busy', 'true')
      return
    }
    if (currentLocale !== lastRenderedLocale) {
      lastRenderedLocale = currentLocale
      if (sidebar) sidebar.dispose()
      sidebar = renderSidebar(sidebarEl, sidebarState)
      if (searchPalette) searchPalette.updateLocale()
      renderSettings()
      route({ announce: false, preserveScroll: true, scrollSidebar: false })
      syncSidebarInert()
    } else {
      renderSettings()
    }
  })

  subscribeTheme(() => {
    const themeSelect = document.getElementById('playground-theme') as HTMLSelectElement | null
    if (themeSelect && themeSelect.value !== getTheme()) {
      themeSelect.value = getTheme()
    }
    syncThemeIcons()
  })

  window.addEventListener('hashchange', () => {
    route({ announce: true, preserveScroll: false, scrollSidebar: true })
    focusRoute()
  })
  sidebarEl.addEventListener('click', followCurrentRoute)
  topbarNavEl.addEventListener('click', followCurrentRoute)
  navDrawerQuick.addEventListener('click', followCurrentRoute)
  const brandLink = document.querySelector<HTMLAnchorElement>('.topbar__brand')
  if (brandLink) brandLink.addEventListener('click', followCurrentRoute)
  const skipLink = document.getElementById('skip-link')
  if (skipLink) {
    skipLink.addEventListener('click', (event) => {
      event.preventDefault()
      setNavigationOpen(false, false)
      mainEl.focus()
    })
  }

  renderSettings()
  route({ announce: false, preserveScroll: false, scrollSidebar: true })
}

void bootstrap()
