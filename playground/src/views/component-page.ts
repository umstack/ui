import {
  createIconElement,
  iconCheck,
  iconChevronDown,
  iconChevronLeft,
  iconChevronRight,
  iconCopy,
  iconExternalLink,
  iconInfo,
  iconRotateCw,
  type IconDefinition,
} from '@umstack/icons'
import type { UmLocale } from '@umstack/web'
import { categories, registry, type ComponentEntry, type PropEntry } from '../registry'
import { el, clear, statusBadge, categoryTag } from '../ui'
import { renderPreview, hasPreview, disposePreview } from '../previews'
import {
  categoryLabel,
  getActiveDemoI18n,
  getLocale,
  getPreviewDirection,
  hasTranslatedDescriptions,
  setPreviewDirection,
  t,
  translateDescription,
} from '../i18n'
import { getComponentKeyboardSpec } from '../accessibility-keyboard'
import { getComponentAccessibilityStatus, type AccessibilityCheckState } from '../accessibility-status'
import { copyTextToClipboard } from '../clipboard'
import { getAppPictures, renderAppPictures } from '../app-pictures'
import type { LiveSandboxHandle } from './live-sandbox'
import {
  buildImportSnippet,
  getVerifiedSubpath,
  resolveDocSlug,
  type ParsedFrameworkGuide,
} from '../component-docs'
import { getCachedComponentGuide, hasComponentGuide, loadComponentGuide } from '../component-guide-loader'
import { getAdjacentComponents } from '../component-navigation'
import {
  FRAMEWORK_IDS,
  FRAMEWORK_LABELS,
  getPreferredFramework,
  setPreferredFramework,
  type FrameworkId,
} from '../framework-preference'
import { frameworkPackages } from '../framework-support'
import {
  filterProps,
  isPropRequired,
  shouldShowPropsFilter,
  splitWrappableType,
} from '../props-model'
import { screenFromSlug } from '../ready-screens-names'
import {
  buildSectionHref,
  createSectionSlugger,
} from '../section-anchors'
import {
  applyPreviewTheme,
  createPreviewThemeSwitch,
  previewThemeAnnouncement,
  type PreviewTheme,
} from '../theme-switch'
import './component-page.css'

const GITHUB_REPO_URL = 'https://github.com/umstack/ui'
const ICON_STROKE = 1.75

interface TocItem {
  readonly id: string
  readonly label: string
  readonly children?: TocItem[]
}

const COPY_FEEDBACK_MS = 2200
let activePageCleanup: (() => void) | undefined
/** Kept while browsing, so every component can be checked in a fixed light/dark canvas. */
let previewTheme: PreviewTheme = 'inherit'

function uiIcon(icon: IconDefinition, size = 15, className = 'page__icon'): SVGSVGElement {
  return createIconElement(icon, { size, strokeWidth: ICON_STROKE, className })
}

export function componentGithubUrl(slug: string): { readonly url: string; readonly repoPath: string | null } {
  const screenName = screenFromSlug(slug)
  if (screenName !== undefined) {
    const repoPath = `playground/src/screens/${screenName}`
    return { url: `${GITHUB_REPO_URL}/tree/main/${repoPath}`, repoPath }
  }
  if (slug === 'icons') {
    const repoPath = 'packages/icons'
    return { url: `${GITHUB_REPO_URL}/tree/main/${repoPath}`, repoPath }
  }
  const docSlug = resolveDocSlug(slug)
  if (docSlug !== null) {
    const repoPath = `docs/components/${docSlug}`
    return { url: `${GITHUB_REPO_URL}/tree/main/${repoPath}`, repoPath }
  }
  return { url: GITHUB_REPO_URL, repoPath: null }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function isPhoneViewport(): boolean {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 767px)').matches
}

function isNarrowTocViewport(): boolean {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 1119px)').matches
}

function createCopyButton(options: {
  ariaLabel: string
  announcementLabel: string
  getText: () => string
  liveRegion: HTMLElement
  registerTimer: (id: ReturnType<typeof setTimeout>) => void
  unregisterTimer: (id: ReturnType<typeof setTimeout>) => void
  className?: string
  idleText?: string
}): HTMLButtonElement {
  const idleText = options.idleText ?? t('page.copy')
  let resetTimer: ReturnType<typeof setTimeout> | undefined
  const iconSlot = el('span', { className: 'copy-btn__icon', 'aria-hidden': 'true' }, uiIcon(iconCopy))
  const textSlot = el('span', { className: 'copy-btn__label' }, idleText)

  const button = el(
    'button',
    {
      type: 'button',
      className: options.className ? `copy-btn ${options.className}` : 'copy-btn',
      'aria-label': options.ariaLabel,
      async onClick() {
        const ok = await copyTextToClipboard(options.getText())
        if (!button.isConnected) return
        if (resetTimer !== undefined) {
          clearTimeout(resetTimer)
          options.unregisterTimer(resetTimer)
        }
        button.dataset.state = ok ? 'copied' : 'error'
        iconSlot.replaceChildren(uiIcon(ok ? iconCheck : iconCopy))
        textSlot.textContent = ok ? t('page.copied') : t('page.copyFailed')
        options.liveRegion.textContent = ok
          ? t('page.copiedAnnouncement', { label: options.announcementLabel })
          : t('page.copyFailedAnnouncement', { label: options.announcementLabel })
        const timerId = setTimeout(() => {
          resetTimer = undefined
          options.unregisterTimer(timerId)
          if (!button.isConnected) return
          delete button.dataset.state
          iconSlot.replaceChildren(uiIcon(iconCopy))
          textSlot.textContent = idleText
        }, COPY_FEEDBACK_MS)
        resetTimer = timerId
        options.registerTimer(timerId)
      },
    },
    iconSlot,
    textSlot,
  ) as HTMLButtonElement

  return button
}

function createSectionAnchorLink(options: {
  componentSlug: string
  sectionId: string
  sectionLabel: string
  liveRegion: HTMLElement
  registerTimer: (id: ReturnType<typeof setTimeout>) => void
  unregisterTimer: (id: ReturnType<typeof setTimeout>) => void
  onActivate?: () => void
  className?: string
}): HTMLAnchorElement {
  let resetTimer: ReturnType<typeof setTimeout> | undefined
  const href = buildSectionHref(options.componentSlug, options.sectionId)
  const glyphSlot = el('span', { className: 'section-anchor__icon', 'aria-hidden': 'true' }, '#')
  const link = el(
    'a',
    {
      href,
      className: options.className ? `section-anchor ${options.className}` : 'section-anchor',
      'aria-label': t('page.copyLink', { section: options.sectionLabel }),
      async onClick(event: MouseEvent) {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
          return
        }
        event.preventDefault()
        try {
          history.replaceState(history.state, '', href)
        } catch {
          // Ignore history errors in restricted contexts.
        }
        if (options.onActivate) options.onActivate()
        const absoluteUrl = new URL(href, location.href).href
        const ok = await copyTextToClipboard(absoluteUrl)
        if (!link.isConnected) return
        if (resetTimer !== undefined) {
          clearTimeout(resetTimer)
          options.unregisterTimer(resetTimer)
        }
        link.dataset.state = ok ? 'copied' : 'error'
        if (ok) glyphSlot.replaceChildren(uiIcon(iconCheck, 14))
        else glyphSlot.textContent = '#'
        options.liveRegion.textContent = ok ? t('page.linkCopied') : t('page.linkCopyFailed')
        const timerId = setTimeout(() => {
          resetTimer = undefined
          options.unregisterTimer(timerId)
          if (!link.isConnected) return
          delete link.dataset.state
          glyphSlot.textContent = '#'
        }, COPY_FEEDBACK_MS)
        resetTimer = timerId
        options.registerTimer(timerId)
      },
    },
    glyphSlot,
  ) as HTMLAnchorElement

  return link
}

function renderWrappableType(type: string): HTMLElement {
  const code = el('code', { className: 'prop__type' })
  const parts = splitWrappableType(type)
  parts.forEach((part, index) => {
    code.append(document.createTextNode(part))
    if (index < parts.length - 1) code.append(document.createElement('wbr'))
  })
  return code
}

function renderPropRow(prop: PropEntry, translatedDescriptions: boolean): HTMLElement {
  const required = isPropRequired(prop)
  const nameCell = el(
    'td',
    { 'data-label': t('page.prop') },
    el(
      'div',
      { className: 'prop__name-wrap' },
      el('code', { className: 'prop__name', dir: 'ltr' }, prop.name),
      required ? el('span', { className: 'prop__badge prop__badge--required' }, t('page.required')) : null,
    ),
  )
  const typeCell = el('td', { 'data-label': t('page.type') }, renderWrappableType(prop.type))
  const defaultCell = el(
    'td',
    { className: 'prop__default', 'data-label': t('page.default') },
    prop.default
      ? el('code', { className: 'prop__default-code', dir: 'ltr' }, prop.default)
      : el('span', { className: 'prop__default-empty', 'aria-label': t('page.noDefault') }, '\u2014'),
  )
  const descCell = el(
    'td',
    {
      'data-label': t('page.description'),
      ...(translatedDescriptions ? {} : { lang: 'en', dir: 'ltr' }),
    },
    translateDescription(prop.description),
  )
  return el('tr', null, nameCell, typeCell, defaultCell, descCell)
}

function openContainingDetails(node: HTMLElement): void {
  let cursor: HTMLElement | null = node
  while (cursor) {
    if (cursor instanceof HTMLDetailsElement) cursor.open = true
    cursor = cursor.parentElement
  }
  const innerDetails = node.querySelector(':scope > details.page__section-details')
  if (innerDetails instanceof HTMLDetailsElement) innerDetails.open = true
}

export function renderComponentPage(container: HTMLElement, entry: ComponentEntry, section?: string) {
  if (activePageCleanup) {
    activePageCleanup()
    activePageCleanup = undefined
  }
  clear(container)

  const pageAbort = new AbortController()
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let tocObserver: IntersectionObserver | undefined
  let liveSandbox: LiveSandboxHandle | undefined
  let disposed = false

  const registerTimer = (id: ReturnType<typeof setTimeout>) => {
    timers.add(id)
  }
  const unregisterTimer = (id: ReturnType<typeof setTimeout>) => {
    timers.delete(id)
  }

  const disposePage = () => {
    if (disposed) return
    disposed = true
    pageAbort.abort()
    if (tocObserver) {
      tocObserver.disconnect()
      tocObserver = undefined
    }
    if (liveSandbox) {
      liveSandbox.dispose()
      liveSandbox = undefined
    }
    for (const id of timers) clearTimeout(id)
    timers.clear()
  }

  window.addEventListener('hashchange', disposePage, { once: true, signal: pageAbort.signal })
  activePageCleanup = disposePage

  const pageLiveRegion = el('p', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite',
  })

  const pageContent = el('div', { className: 'page__content' })
  const tocDetails = el(
    'details',
    { className: 'page__toc-details', open: isNarrowTocViewport() ? null : '' },
    el(
      'summary',
      { className: 'page__toc-summary' },
      el('span', { className: 'page__toc-summary-label' }, t('page.onThisPage')),
      uiIcon(iconChevronDown, 15, 'page__toc-chevron'),
    ),
  ) as HTMLDetailsElement
  const tocNav = el('nav', {
    className: 'page__toc',
    'aria-label': t('page.onThisPage'),
  })
  tocDetails.append(tocNav)
  const pageAside = el('aside', { className: 'page__aside' }, tocDetails)

  const translatedDescriptions = hasTranslatedDescriptions()
  const githubLink = componentGithubUrl(entry.slug)
  const sourceLink = el(
    'a',
    {
      className: 'page__source-link',
      href: githubLink.url,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    uiIcon(iconExternalLink, 14),
    el('span', null, t('page.viewSource')),
  )

  // Header
  const headerTop = el('div', { className: 'page__header-top' }, categoryTag(entry.category), statusBadge(entry.status), sourceLink)
  const header = el(
    'header',
    { className: 'page__header' },
    headerTop,
    el('h1', { className: 'page__title' }, entry.name),
    el(
      'p',
      {
        className: 'page__description',
        ...(translatedDescriptions ? {} : { lang: 'en', dir: 'ltr' }),
      },
      translateDescription(entry.description),
    ),
    translatedDescriptions
      ? null
      : el('p', { className: 'catalog__english-note', role: 'note' }, t('catalog.englishDescriptionsNote')),
  )

  const pageLayout = el('div', { className: 'page__layout' }, header, pageAside, pageContent)
  const article = el('article', { className: 'component-page' }, pageLayout, pageLiveRegion)

  // The release notes load after the page; without them the page only misses this link.
  void import('../changelog-loader').then(({ countChangesForComponent }) => {
    const count = countChangesForComponent(entry.slug)
    if (disposed || count === 0) return
    headerTop.insertBefore(
      el('a', { className: 'page__changelog-pill', href: `#changelog/${entry.slug}` },
        `${t('page.changelogLink', { name: entry.name })} (${count})`),
      sourceLink,
    )
  }, (error: unknown) => console.error(error))

  let previewMount: HTMLElement | null = null
  let previewSubsections: TocItem[] = []
  const hasPreviewSection = hasPreview(entry.slug)
  const hasExampleSection = Boolean(entry.example)
  let hasGoodBadSection = true
  const appPictures = getAppPictures(entry.slug)
  const hasPropsSection = Boolean(entry.props && entry.props.length > 0)
  const collapseSecondary = isPhoneViewport()

  const focusSection = (sectionId: string, instant = false) => {
    const target = document.getElementById(sectionId)
    if (!target) return
    openContainingDetails(target)
    const behavior: ScrollBehavior = instant || prefersReducedMotion() ? 'auto' : 'smooth'
    target.scrollIntoView({ behavior, block: 'start' })
    const heading = target.matches('h2, h3') ? target : target.querySelector<HTMLElement>('h2, h3')
    if (heading) {
      heading.setAttribute('tabindex', '-1')
      heading.focus({ preventScroll: true })
    }
  }

  const createCollapsibleSection = (options: {
    id: string
    className: string
    title: string
    openByDefault: boolean
    bodyChildren: (Node | string | null | undefined)[]
  }): HTMLElement => {
    const detailsEl = el(
      'details',
      { className: 'page__section-details', open: options.openByDefault ? '' : null },
      el(
        'summary',
        { className: 'page__section-summary' },
        el('h2', { className: 'section__title' }, options.title),
        uiIcon(iconChevronDown, 16, 'page__section-chevron'),
      ),
      el('div', { className: 'page__section-body' }, ...options.bodyChildren),
    ) as HTMLDetailsElement

    const anchor = createSectionAnchorLink({
      componentSlug: entry.slug,
      sectionId: options.id,
      sectionLabel: options.title,
      liveRegion: pageLiveRegion,
      registerTimer,
      unregisterTimer,
      onActivate() {
        detailsEl.open = true
      },
      className: 'section-anchor--collapsible',
    })

    return el('section', { className: `page__section page__section--collapsible ${options.className}`, id: options.id }, detailsEl, anchor)
  }

  const updateToc = () => {
    const items: TocItem[] = []
    if (hasPreviewSection) {
      items.push({
        id: 'section-preview',
        label: t('preview.title'),
        children: previewSubsections.length >= 2 ? previewSubsections : undefined,
      })
    }
    if (hasExampleSection) {
      items.push({ id: 'section-example', label: t('page.example') })
    }
    if (hasGoodBadSection) {
      items.push({ id: 'section-good-bad', label: t('page.goodBad') })
    }
    if (appPictures.length > 0) items.push({ id: 'section-in-apps', label: t('page.inRealApps') })
    if (hasPropsSection) {
      items.push({ id: 'section-props', label: t('page.props') })
    }
    items.push({ id: 'section-keyboard', label: t('page.keyboard') })
    items.push({ id: 'section-accessibility', label: t('page.accessibility') })

    const linkMap = new Map<string, HTMLAnchorElement>()
    const setActiveLink = (activeId: string | null) => {
      for (const [id, link] of linkMap) {
        if (id === activeId) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
    }

    const createTocLink = (item: TocItem, nested: boolean) => {
      const href = buildSectionHref(entry.slug, item.id)
      const link = el(
        'a',
        {
          className: nested ? 'page__toc-link page__toc-link--nested' : 'page__toc-link',
          href,
          onClick(event: MouseEvent) {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
              return
            }
            event.preventDefault()
            try {
              history.replaceState(history.state, '', href)
            } catch {
              // Ignore history errors in restricted contexts.
            }
            if (isNarrowTocViewport()) tocDetails.open = false
            setActiveLink(item.id)
            focusSection(item.id)
          },
        },
        item.label,
      ) as HTMLAnchorElement
      linkMap.set(item.id, link)
      return link
    }

    const list = el('ul', { className: 'page__toc-list' })
    for (const item of items) {
      const li = el('li', { className: 'page__toc-item' }, createTocLink(item, false))
      if (item.children && item.children.length > 0) {
        const subList = el('ul', { className: 'page__toc-sublist' })
        for (const child of item.children) {
          subList.appendChild(el('li', { className: 'page__toc-item' }, createTocLink(child, true)))
        }
        li.appendChild(subList)
      }
      list.appendChild(li)
    }

    clear(tocNav)
    if (items.length === 0) {
      pageAside.hidden = true
      return
    }
    pageAside.hidden = false
    tocNav.append(list)

    if (tocObserver) {
      tocObserver.disconnect()
      tocObserver = undefined
    }
    if (typeof IntersectionObserver !== 'undefined') {
      const observedIds = [...linkMap.keys()]
      const visible = new Set<string>()
      tocObserver = new IntersectionObserver(
        entries => {
          if (disposed) return
          for (const item of entries) {
            if (item.isIntersecting) visible.add(item.target.id)
            else visible.delete(item.target.id)
          }
          const firstVisible = observedIds.find(id => visible.has(id))
          if (firstVisible) setActiveLink(firstVisible)
        },
        {
          root: container,
          rootMargin: '-8% 0px -70% 0px',
          threshold: 0,
        },
      )
      for (const id of observedIds) {
        const node = document.getElementById(id)
        if (node) tocObserver.observe(node)
      }
    }
  }

  const enhancePreviewSections = () => {
    previewSubsections = []
    if (!previewMount) return
    const slugger = createSectionSlugger()
    const sections = previewMount.querySelectorAll<HTMLElement>('.showcase__section')
    for (const sectionNode of sections) {
      const heading = sectionNode.querySelector<HTMLElement>(':scope > h3.showcase__label, :scope > .showcase__head > h3.showcase__label')
      if (!heading) continue
      const label = heading.textContent ? heading.textContent.trim() : ''
      if (!label) continue

      // A demo that names its own section also looks it up by that id.
      const sectionId = sectionNode.id || slugger(label, 'demo')
      sectionNode.id = sectionId
      previewSubsections.push({ id: sectionId, label })

      const parent = heading.parentElement
      if (!parent || !parent.classList.contains('showcase__head')) {
        const head = el('div', { className: 'showcase__head' })
        sectionNode.insertBefore(head, heading)
        head.append(
          heading,
          createSectionAnchorLink({
            componentSlug: entry.slug,
            sectionId,
            sectionLabel: label,
            liveRegion: pageLiveRegion,
            registerTimer,
            unregisterTimer,
            className: 'section-anchor--compact',
          }),
        )
      }
    }
    updateToc()
  }

  // Preview section
  if (hasPreviewSection) {
    const demoI18n = getActiveDemoI18n()
    const localeScope = document.createElement('um-locale') as UmLocale
    localeScope.style.display = 'contents'
    localeScope.locales = demoI18n.locales
    localeScope.setAttribute('lang', demoI18n.locale)
    localeScope.setAttribute('dir', getPreviewDirection())

    previewMount = el('div', { className: 'preview__mount' })
    localeScope.append(previewMount)
    const viewport = el('div', { className: 'preview__viewport', dir: getPreviewDirection() }, localeScope)
    const feedback = el('p', { className: 'preview__feedback', role: 'status' })

    const remountPreview = () => {
      if (!previewMount) return
      // Release framework roots and global listeners before removing their DOM.
      disposePreview()
      clear(previewMount)
      renderPreview(entry.slug, previewMount, () => {
        if (!disposed) enhancePreviewSections()
      })
    }

    const widthSelect = el(
      'select',
      {
        className: 'preview__select',
        id: 'preview-width',
        'aria-describedby': 'preview-width-hint',
        onChange(event: Event) {
          const value = (event.currentTarget as HTMLSelectElement).value
          viewport.style.maxWidth = value === 'full' ? '100%' : `${value}px`
          viewport.dataset.constrained = value === 'full' ? 'false' : 'true'
        },
      },
      el('option', { value: 'full' }, t('preview.full')),
      el('option', { value: '768' }, t('preview.tablet')),
      el('option', { value: '375' }, t('preview.mobile')),
      el('option', { value: '320' }, t('preview.narrow')),
    )

    const rtlButton = el(
      'button',
      {
        className: 'preview__toggle',
        id: 'preview-rtl',
        type: 'button',
        'aria-pressed': String(getPreviewDirection() === 'rtl'),
        'aria-label': t('preview.rtlLabel'),
        onClick() {
          const nextDir: 'ltr' | 'rtl' = getPreviewDirection() === 'rtl' ? 'ltr' : 'rtl'
          setPreviewDirection(nextDir)
          rtlButton.setAttribute('aria-pressed', String(nextDir === 'rtl'))
          viewport.dir = nextDir
          localeScope.setAttribute('dir', nextDir)
          remountPreview()
          if (liveSandbox) liveSandbox.syncEnvironment()
          feedback.textContent = nextDir === 'rtl' ? t('preview.dirRtlDone') : t('preview.dirLtrDone')
        },
      },
      t('preview.rtl'),
    )

    const previewContainer = el('div', { className: 'preview__container' }, viewport)
    applyPreviewTheme(previewContainer, previewTheme)

    const previewThemeSwitch = createPreviewThemeSwitch({
      value: previewTheme,
      onChange(next) {
        previewTheme = next
        applyPreviewTheme(previewContainer, previewTheme)
        feedback.textContent = previewThemeAnnouncement(previewTheme)
      },
    })

    const toolbar = el(
      'div',
      { className: 'preview__toolbar' },
      el('label', { className: 'preview__control', for: 'preview-width' }, t('preview.width'), widthSelect),
      el(
        'div',
        { className: 'preview__control preview__control--compact' },
        el('span', { className: 'preview__control-label', 'aria-hidden': 'true' }, t('preview.direction')),
        rtlButton,
      ),
      el(
        'div',
        { className: 'preview__control preview__control--compact' },
        el('span', { className: 'preview__control-label', 'aria-hidden': 'true' }, t('preview.theme')),
        previewThemeSwitch.element,
      ),
      el(
        'button',
        {
          className: 'preview__reset',
          type: 'button',
          onClick() {
            remountPreview()
            feedback.textContent = t('preview.resetDone')
          },
        },
        uiIcon(iconRotateCw, 15),
        el('span', null, t('preview.reset')),
      ),
    )

    const previewSection = el(
      'section',
      { className: 'page__section page__preview', id: 'section-preview' },
      el('h2', { className: 'section__title' }, t('preview.title')),
      toolbar,
      el('p', { className: 'preview__hint', id: 'preview-width-hint' }, t('preview.widthHint')),
      previewContainer,
      feedback,
    )
    pageContent.appendChild(previewSection)
  } else if (entry.status === 'planned') {
    const planned = el(
      'section',
      { className: 'page__section' },
      el(
        'div',
        { className: 'planned__card' },
        el('div', { className: 'planned__icon', 'aria-hidden': 'true' }, uiIcon(iconInfo, 22)),
        el('p', { className: 'planned__text' }, t('page.planned')),
      ),
    )
    pageContent.appendChild(planned)
  } else {
    pageContent.appendChild(el('p', { className: 'planned__text' }, t('page.previewUnavailable')))
  }

  // Code example section with native radio group in fieldset, install/import lines, and copy controls
  if (entry.example) {
    let activeFramework: FrameworkId = getPreferredFramework()
    let parsedGuides: Partial<Record<FrameworkId, ParsedFrameworkGuide>> | null = getCachedComponentGuide(entry.slug)
    const hasRemoteGuide = hasComponentGuide(entry.slug) && parsedGuides === null
    let guideState: 'idle' | 'loading' | 'loaded' | 'error' = hasRemoteGuide ? 'loading' : 'loaded'
    let guideLoadGeneration = 0

    const codeLiveRegion = el('p', {
      className: 'sr-only',
      role: 'status',
      'aria-live': 'polite',
    })

    const panelId = `code-panel-${entry.slug}`
    const radioName = `code-framework-${entry.slug}`
    const radioInputs = new Map<FrameworkId, HTMLInputElement>()
    const frameworkFieldset = el(
      'fieldset',
      { className: 'code-tabs' },
      el('legend', { className: 'sr-only' }, t('page.frameworks')),
    )

    const panel = el('div', {
      className: 'code-panel',
      id: panelId,
    })

    const renderCodePanel = () => {
      const fw = activeFramework
      const pkg = frameworkPackages[fw]
      const parsed = parsedGuides ? parsedGuides[fw] : undefined
      const importSnippet = buildImportSnippet(entry.slug, fw, pkg.name, pkg.exports, parsed)
      const subpath = getVerifiedSubpath(entry.slug, pkg.name, pkg.exports)

      // Install & import strip
      const installCode = el('code', { className: 'install-strip__code', dir: 'ltr' }, pkg.installCommand)
      const installRow = el(
        'div',
        { className: 'install-strip__row' },
        el('span', { className: 'install-strip__label' }, t('page.install')),
        el(
          'div',
          { className: 'install-strip__value' },
          installCode,
          pkg.peerRanges ? el('span', { className: 'install-strip__meta' }, pkg.peerRanges) : null,
        ),
        createCopyButton({
          ariaLabel: t('page.copyInstall'),
          announcementLabel: t('page.install'),
          getText: () => pkg.installCommand,
          liveRegion: codeLiveRegion,
          registerTimer,
          unregisterTimer,
          className: 'copy-btn--quiet',
        }),
      )

      const showSubpathHint = Boolean(subpath && !importSnippet.includes(subpath))
      const importRow = el(
        'div',
        { className: 'install-strip__row' },
        el('span', { className: 'install-strip__label' }, t('page.import')),
        el(
          'div',
          { className: 'install-strip__value' },
          el('code', { className: 'install-strip__code install-strip__code--multiline', dir: 'ltr' }, importSnippet),
          showSubpathHint && subpath
            ? el('span', { className: 'install-strip__meta' }, t('page.subpathHint', { specifier: subpath }))
            : null,
        ),
        createCopyButton({
          ariaLabel: t('page.copyImport'),
          announcementLabel: t('page.import'),
          getText: () => importSnippet,
          liveRegion: codeLiveRegion,
          registerTimer,
          unregisterTimer,
          className: 'copy-btn--quiet',
        }),
      )

      const setupStrip = el('div', { className: 'install-strip' }, installRow, importRow)

      // Example snippet body
      const notes: string[] = []
      if (parsed && parsed.fallback) {
        notes.push(t('page.exampleWebFallbackNote', { framework: FRAMEWORK_LABELS[fw] }))
      } else if (parsed && parsed.registerWeb) {
        notes.push(t('page.exampleRegisterWebNote'))
      }
      if (parsed && parsed.vueCustomElement) {
        notes.push(t('page.exampleVueCustomElementNote'))
      }
      if (parsed && parsed.files) {
        notes.push(t('page.exampleFilesNote', { count: String(parsed.files.length) }))
      }
      if (entry.slug === 'umsystem-workflow' && fw !== 'web') {
        notes.push(t('page.exampleWorkflowNote', { pkg: pkg.name }))
      }

      let codeBody: HTMLElement
      let copyableCode: string | null = null
      const language = parsed ? parsed.language : 'ts'

      // The registry holds the Web example of a component, but not of a ready screen.
      const isShown = fw === 'web' && resolveDocSlug(entry.slug) !== null

      if (guideState === 'loading' && !isShown) {
        codeBody = el(
          'div',
          { className: 'code-card__status', role: 'status', 'aria-busy': 'true' },
          t('page.loadingExample', { framework: FRAMEWORK_LABELS[fw] }),
        )
      } else if (guideState === 'error' && !isShown) {
        codeBody = el(
          'div',
          { className: 'preview__error', role: 'alert' },
          el('p', { className: 'preview__error-title' }, t('page.exampleLoadError', { framework: FRAMEWORK_LABELS[fw] })),
          el(
            'button',
            {
              type: 'button',
              className: 'preview__retry',
              onClick() {
                void fetchGuide()
              },
            },
            t('preview.retry'),
          ),
        )
      } else {
        copyableCode = parsed ? parsed.code : (entry.example ?? '')
        const codeEl = el('code', null, copyableCode)
        codeBody = el(
          'pre',
          {
            className: 'code__block',
            dir: 'ltr',
            tabindex: '0',
            'aria-label': t('page.codeExample', { name: `${entry.name} (${FRAMEWORK_LABELS[fw]})` }),
          },
          codeEl,
        )
      }

      const codeHeader = el(
        'div',
        { className: 'code-card__header' },
        el('span', { className: 'code-card__lang' }, `${FRAMEWORK_LABELS[fw]} · ${language}`),
        copyableCode !== null
          ? createCopyButton({
              ariaLabel: t('page.copyCode', { framework: FRAMEWORK_LABELS[fw] }),
              announcementLabel: `${entry.name} ${FRAMEWORK_LABELS[fw]}`,
              getText: () => copyableCode ?? '',
              liveRegion: codeLiveRegion,
              registerTimer,
              unregisterTimer,
            })
          : null,
      )

      const noteNodes = notes.map(note => el('p', { className: 'code-card__note' }, note))
      const codeCard = el('div', { className: 'code-card' }, codeHeader, ...noteNodes, codeBody)
      const files = parsed && parsed.files ? parsed.files : []
      const fileCards = files.map((file, index) => el(
        'details',
        { className: 'code-card code-file', open: index === 0 ? '' : null },
        el(
          'summary',
          { className: 'code-file__summary' },
          el('span', { className: 'code-file__path' }, file.path),
        ),
        el(
          'div',
          { className: 'code-file__body' },
          createCopyButton({
            ariaLabel: t('page.copyFile', { file: file.path }),
            announcementLabel: file.path,
            getText: () => file.code + '\n',
            liveRegion: codeLiveRegion,
            registerTimer,
            unregisterTimer,
            className: 'code-file__copy',
          }),
          el(
            'pre',
            { className: 'code__block', tabindex: '0', 'aria-label': t('page.codeExample', { name: file.path }) },
            el('code', null, file.code),
          ),
        ),
      ))
      panel.replaceChildren(setupStrip, codeCard, ...fileCards)
    }

    const selectFramework = (next: FrameworkId) => {
      activeFramework = next
      setPreferredFramework(next)
      for (const [fw, input] of radioInputs) {
        input.checked = fw === next
      }
      renderCodePanel()
    }

    for (const fw of FRAMEWORK_IDS) {
      const selected = fw === activeFramework
      const input = el('input', {
        type: 'radio',
        id: `code-tab-${fw}`,
        name: radioName,
        value: fw,
        className: 'code-tabs__input',
        checked: selected ? '' : null,
        onChange() {
          if (input.checked) selectFramework(fw)
        },
      }) as HTMLInputElement
      const label = el(
        'label',
        { className: 'code-tabs__tab', for: input.id },
        input,
        el('span', { className: 'code-tabs__label' }, FRAMEWORK_LABELS[fw]),
      )
      radioInputs.set(fw, input)
      frameworkFieldset.appendChild(label)
    }

    const fetchGuide = async () => {
      const current = ++guideLoadGeneration
      guideState = 'loading'
      renderCodePanel()
      try {
        const loaded = await loadComponentGuide(entry.slug)
        if (disposed || current !== guideLoadGeneration) return
        parsedGuides = loaded
        guideState = 'loaded'
        renderCodePanel()
        if (loaded && loaded.web && loaded.web.code && liveSandbox) {
          liveSandbox.setSourceFromGuide(loaded.web.code)
        }
      } catch {
        if (disposed || current !== guideLoadGeneration) return
        guideState = 'error'
        renderCodePanel()
      }
    }

    const exampleHeading = el(
      'div',
      { className: 'section__head' },
      el('h2', { className: 'section__title' }, t('page.example')),
      createSectionAnchorLink({
        componentSlug: entry.slug,
        sectionId: 'section-example',
        sectionLabel: t('page.example'),
        liveRegion: pageLiveRegion,
        registerTimer,
        unregisterTimer,
      }),
    )

    // The editor loads every component, so it waits for a visitor who wants it.
    const editorStatus = el('p', { className: 'live-editor__status', role: 'status' })
    const editor = el('details', { className: 'live-editor' },
      el('summary', { className: 'live-editor__summary' },
        el('span', null, t('page.liveEditor')),
        uiIcon(iconChevronDown, 15, 'page__section-chevron'),
      ),
      editorStatus) as HTMLDetailsElement
    let editorLoading = false
    editor.addEventListener('toggle', async () => {
      if (!editor.open || liveSandbox || editorLoading || disposed) return
      editorLoading = true
      editorStatus.textContent = t('view.loading')
      try {
        const { createLiveSandbox } = await import('./live-sandbox')
        if (disposed) return
        const webCode = parsedGuides && parsedGuides.web ? parsedGuides.web.code : entry.example
        liveSandbox = createLiveSandbox({
          componentName: entry.name,
          initialWebCode: webCode,
          getDir: () => getPreviewDirection(),
        })
        editorStatus.replaceWith(liveSandbox.element)
      } catch (error) {
        console.error(error)
        // Closing and opening the editor tries again.
        editorStatus.textContent = t('page.liveEditorError')
      } finally {
        editorLoading = false
      }
    })

    const codeSection = el(
      'section',
      { className: 'page__section page__example', id: 'section-example' },
      exampleHeading,
      frameworkFieldset,
      panel,
      // Pages without a guide show code that has no markup to change.
      resolveDocSlug(entry.slug) === null ? null : editor,
      codeLiveRegion,
    )
    pageContent.appendChild(codeSection)
    renderCodePanel()
    if (hasRemoteGuide) void fetchGuide()
  }

  // The section keeps its place while the examples load, so a link to it works at once.
  const goodBadBody = el('div', { className: 'good-bad__grid' })
  const goodBadSection = createCollapsibleSection({
    id: 'section-good-bad',
    className: 'page__good-bad',
    title: t('page.goodBad'),
    openByDefault: !collapseSecondary,
    bodyChildren: [goodBadBody],
  })
  pageContent.appendChild(goodBadSection)
  void import('./good-bad').then(({ renderGoodBadCards }) => {
    if (disposed) return
    const cards = renderGoodBadCards(entry)
    if (cards.length > 0) {
      goodBadBody.append(...cards)
      return
    }
    goodBadSection.remove()
    hasGoodBadSection = false
    updateToc()
  }, (error: unknown) => {
    console.error(error)
    if (!disposed) goodBadBody.append(el('p', { className: 'good-bad__reason' }, t('page.goodBadError')))
  })

  if (appPictures.length > 0) {
    pageContent.appendChild(
      createCollapsibleSection({
        id: 'section-in-apps',
        className: 'page__in-apps',
        title: t('page.inRealApps'),
        openByDefault: !collapseSecondary,
        bodyChildren: [renderAppPictures(appPictures)],
      }),
    )
  }

  // Props table
  if (entry.props && entry.props.length > 0) {
    const allProps = entry.props
    const thead = el(
      'thead',
      null,
      el(
        'tr',
        null,
        el('th', { scope: 'col' }, t('page.prop')),
        el('th', { scope: 'col' }, t('page.type')),
        el('th', { scope: 'col' }, t('page.default')),
        el('th', { scope: 'col' }, t('page.description')),
      ),
    )

    const tbody = el('tbody')
    const renderRows = (rows: PropEntry[], query: string) => {
      tbody.replaceChildren()
      if (rows.length === 0) {
        tbody.appendChild(
          el(
            'tr',
            { className: 'props__empty-row' },
            el('td', { colspan: '4', className: 'props__empty-cell' }, t('page.propsEmpty', { query })),
          ),
        )
        return
      }
      for (const prop of rows) tbody.appendChild(renderPropRow(prop, translatedDescriptions))
    }
    renderRows(allProps, '')

    let filterBar: HTMLElement | null = null
    if (shouldShowPropsFilter(allProps)) {
      const countStatus = el('p', { className: 'props-filter__count', role: 'status', 'aria-live': 'polite' })
      const filterInput = el('input', {
        id: 'props-filter-input',
        type: 'search',
        className: 'props-filter__input',
        placeholder: t('page.filterPropsPlaceholder'),
        autocomplete: 'off',
        spellcheck: 'false',
        onInput() {
          const query = filterInput.value
          const matched = filterProps(allProps, query, translateDescription)
          renderRows(matched, query.trim())
          countStatus.textContent = query.trim()
            ? t('page.propsFilterCount', { shown: matched.length, total: allProps.length })
            : ''
        },
        onKeyDown(event: KeyboardEvent) {
          if (event.key === 'Escape' && filterInput.value) {
            event.preventDefault()
            filterInput.value = ''
            renderRows(allProps, '')
            countStatus.textContent = ''
          }
        },
      }) as HTMLInputElement

      filterBar = el(
        'div',
        { className: 'props-filter' },
        el('label', { className: 'props-filter__label', for: filterInput.id }, t('page.filterProps')),
        filterInput,
        countStatus,
      )
    }

    const table = el('table', { className: 'props__table' }, thead, tbody)
    const propsSection = createCollapsibleSection({
      id: 'section-props',
      className: 'page__props',
      title: t('page.props'),
      openByDefault: !collapseSecondary,
      bodyChildren: [
        filterBar,
        el(
          'div',
          {
            className: 'props__wrapper',
            tabindex: '0',
            role: 'region',
            'aria-label': t('page.properties', { name: entry.name }),
          },
          table,
        ),
      ],
    })
    pageContent.appendChild(propsSection)
  }

  const locale = getLocale()
  const keyboardSpec = getComponentKeyboardSpec(entry.slug)
  const keyboardSummaryText = locale === 'uk'
    ? (keyboardSpec.summaryUk ?? keyboardSpec.summary)
    : keyboardSpec.summary
  const keyboardSummary = keyboardSummaryText
    ? el('p', { className: 'a11y-section__note' }, keyboardSummaryText)
    : null
  const keyboardRtlNote = keyboardSpec.rtlArrows
    ? el('p', { className: 'a11y-section__note' }, t('page.keyboardRtlNote'))
    : null

  const keyboardNativeNote = keyboardSpec.bindings.some(binding => binding.native)
    ? el('p', { className: 'a11y-section__note' }, t('page.keyboardNativeNote'))
    : null

  let keyboardBody: HTMLElement | null = null
  if (keyboardSpec.bindings.length > 0) {
    const kbThead = el(
      'thead',
      null,
      el(
        'tr',
        null,
        el('th', { scope: 'col' }, t('page.keyboardKeys')),
        el('th', { scope: 'col' }, t('page.keyboardAction')),
      ),
    )
    const kbTbody = el('tbody')
    for (const binding of keyboardSpec.bindings) {
      const keysWrap = el('div', { className: 'a11y-keys' })
      binding.keys.forEach((keyLabel, index) => {
        if (index > 0) keysWrap.append(el('span', { className: 'a11y-keys__sep', 'aria-hidden': 'true' }, '/'))
        keysWrap.append(el('kbd', { className: 'a11y-kbd' }, keyLabel))
      })
      kbTbody.appendChild(
        el(
          'tr',
          null,
          el('td', { 'data-label': t('page.keyboardKeys') }, keysWrap),
          el(
            'td',
            { 'data-label': t('page.keyboardAction') },
            locale === 'uk' ? binding.actionUk : binding.action,
            binding.native ? el('span', { className: 'a11y-keys__native' }, ` ${t('page.keyboardNative')}`) : null,
          ),
        ),
      )
    }
    keyboardBody = el(
      'div',
      {
        className: 'props__wrapper',
        tabindex: '0',
        role: 'region',
        'aria-label': t('page.keyboardRegion', { name: entry.name }),
      },
      el('table', { className: 'props__table a11y-table' }, kbThead, kbTbody),
    )
  }

  const keyboardSection = createCollapsibleSection({
    id: 'section-keyboard',
    className: 'page__keyboard',
    title: t('page.keyboard'),
    openByDefault: !collapseSecondary,
    bodyChildren: [keyboardSummary, keyboardRtlNote, keyboardNativeNote, keyboardBody],
  })
  pageContent.appendChild(keyboardSection)

  const statusItems = getComponentAccessibilityStatus(entry.slug)
  const stateLabel = (state: AccessibilityCheckState) => t(`a11y.state.${state}`)
  const a11yThead = el(
    'thead',
    null,
    el(
      'tr',
      null,
      el('th', { scope: 'col' }, t('page.accessibilityCheck')),
      el('th', { scope: 'col' }, t('page.accessibilityState')),
      el('th', { scope: 'col' }, t('page.accessibilityEvidence')),
    ),
  )
  const a11yTbody = el('tbody')
  for (const item of statusItems) {
    a11yTbody.appendChild(
      el(
        'tr',
        null,
        el('td', { 'data-label': t('page.accessibilityCheck') }, locale === 'uk' ? item.labelUk : item.label),
        el(
          'td',
          { 'data-label': t('page.accessibilityState') },
          el('span', { className: `a11y-status__badge a11y-status__badge--${item.state}`, 'data-a11y-state': item.state }, stateLabel(item.state)),
        ),
        el('td', { 'data-label': t('page.accessibilityEvidence') }, locale === 'uk' ? item.detailUk : item.detail),
      ),
    )
  }
  const a11ySection = createCollapsibleSection({
    id: 'section-accessibility',
    className: 'page__accessibility',
    title: t('page.accessibility'),
    openByDefault: !collapseSecondary,
    bodyChildren: [
      el('p', { className: 'a11y-section__note' }, t('page.accessibilityIntro')),
      el(
        'div',
        {
          className: 'props__wrapper',
          tabindex: '0',
          role: 'region',
          'aria-label': t('page.accessibilityRegion', { name: entry.name }),
        },
        el('table', { className: 'props__table a11y-table a11y-status__table' }, a11yThead, a11yTbody),
      ),
    ],
  })
  pageContent.appendChild(a11ySection)

  // Previous / Next component links
  const { previous, next } = getAdjacentComponents(registry, categories, entry.slug)
  if (previous || next) {
    const pager = el(
      'nav',
      { className: 'page__pager', 'aria-label': t('page.pagination') },
      previous
        ? el(
            'a',
            { className: 'page__pager-link page__pager-link--prev', href: `#${previous.slug}` },
            el('span', { className: 'page__pager-dir' }, uiIcon(iconChevronLeft, 14), el('span', null, t('page.previous'))),
            el('span', { className: 'page__pager-name' }, previous.name),
            el('span', { className: 'page__pager-category' }, categoryLabel(previous.category)),
          )
        : el('span', { className: 'page__pager-spacer', 'aria-hidden': 'true' }),
      next
        ? el(
            'a',
            { className: 'page__pager-link page__pager-link--next', href: `#${next.slug}` },
            el('span', { className: 'page__pager-dir' }, el('span', null, t('page.next')), uiIcon(iconChevronRight, 14)),
            el('span', { className: 'page__pager-name' }, next.name),
            el('span', { className: 'page__pager-category' }, categoryLabel(next.category)),
          )
        : el('span', { className: 'page__pager-spacer', 'aria-hidden': 'true' }),
    )
    pageContent.appendChild(pager)
  }

  container.appendChild(article)

  // The preview loads later and then adds its own sections.
  updateToc()
  if (previewMount) {
    renderPreview(entry.slug, previewMount, () => {
      if (!disposed) enhancePreviewSections()
    })
  }

  if (section) {
    // The shell focuses the page after rendering; move to the section once it has.
    queueMicrotask(() => {
      if (!disposed) focusSection(section, true)
    })
  }
}
