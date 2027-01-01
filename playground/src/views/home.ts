import {
  createIconElement,
  iconArrowDown,
  iconCheckCircle,
  iconChevronDown,
  iconChevronRight,
  iconFile,
  iconGlobe,
  iconSun,
  type IconDefinition,
} from '@umstack/icons'
import { docsPageSummary, docsPageTitle } from '../docs-pages'
import {
  FRAMEWORK_IDS,
  FRAMEWORK_LABELS,
  getPreferredFramework,
  setPreferredFramework,
  subscribeFramework,
  type FrameworkId,
} from '../framework-preference'
import { categoryLabel, hasTranslatedDescriptions, t, translateDescription, type MessageKey } from '../i18n'
import { hasPreview } from '../previews'
import { categories, registry, type ComponentEntry } from '../registry'
import { clear, el, statusBadge } from '../ui'
import {
  HOME_FRAMEWORK_SNIPPETS,
  HOME_GITHUB_URL,
  HOME_NATIVE_SELECT_KB,
  HOME_PAGE_GROUPS,
  HOME_SIZE_ENTRIES,
  HOME_SIZE_MAX_KB,
} from './home-data'
import { createHomeHeroDemo, renderTokenizedText, withSiteLocale } from './home-demo'
import './home.css'

/** Most visitors look for a button or a field first. */
const OPEN_CATEGORY = 'Actions'

export interface HomeOptions {
  onOpenSearch?: () => void
}

function inlineIcon(icon: IconDefinition, className?: string): SVGSVGElement {
  return createIconElement(icon, { size: 16, strokeWidth: 1.75, className })
}

function featureIcon(icon: IconDefinition): SVGSVGElement {
  return createIconElement(icon, { size: 18, strokeWidth: 1.75, className: 'home__why-icon' })
}

function githubLink(): HTMLElement {
  return el(
    'um-link',
    { className: 'home__github', href: HOME_GITHUB_URL, external: '', 'show-anchor-icon': '', color: 'foreground', underline: 'always', size: 'sm' },
    t('home.viewOnGithub'),
  )
}

export function renderHome(container: HTMLElement, _options: HomeOptions = {}): () => void {
  clear(container)

  let stableCount = 0
  let liveCount = 0
  const byCategory = new Map<string, ComponentEntry[]>()
  for (const entry of registry) {
    if (entry.status === 'stable') stableCount++
    if (hasPreview(entry.slug)) liveCount++
    const items = byCategory.get(entry.category)
    if (items) items.push(entry)
    else byCategory.set(entry.category, [entry])
  }
  const populatedCategories: { category: string; items: ComponentEntry[] }[] = []
  for (const category of categories) {
    const items = byCategory.get(category)
    if (items && items.length > 0) populatedCategories.push({ category, items })
  }

  function scrollToSection(selector: string) {
    const target = container.querySelector(selector)
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ block: 'start' })
      target.focus({ preventScroll: true })
    }
  }

  // 1. Hero + Live @umstack/web composition
  const heroCopy = el(
    'div',
    { className: 'home__hero-copy' },
    el('p', { className: 'home__eyebrow' }, t('home.eyebrow')),
    el('h1', { id: 'home-hero-title', className: 'home__title' }, t('home.title')),
    el('p', { className: 'home__intro' }, t('home.intro', { count: registry.length })),
    el(
      'div',
      { className: 'home__actions' },
      el('um-button', { href: '#getting-started', color: 'primary', size: 'lg' }, t('home.getStarted')),
      el(
        'um-button',
        {
          variant: 'bordered',
          size: 'lg',
          onClick: () => scrollToSection('#component-catalog'),
        },
        t('home.browseComponents'),
      ),
      githubLink(),
    ),
    el(
      'p',
      { className: 'home__proof-row' },
      el(
        'button',
        {
          type: 'button',
          className: 'home__proof-link',
          onClick: () => scrollToSection('#home-size-section'),
        },
        el('span', null, t('home.sizeProof', { size: HOME_NATIVE_SELECT_KB.toFixed(1) })),
        inlineIcon(iconArrowDown, 'home__inline-icon'),
      ),
    ),
  )

  const hero = el(
    'section',
    { className: 'home__hero', 'aria-labelledby': 'home-hero-title' },
    heroCopy,
    createHomeHeroDemo(),
  )

  // 2. Proof: Seven frameworks, native radio group + verified snippet
  let activeFramework: FrameworkId = getPreferredFramework()
  const radioInputs = new Map<FrameworkId, HTMLInputElement>()
  const codeBlock = el('code', null, '')
  const codePre = el('pre', { className: 'code__block home__code-pre', dir: 'ltr', tabindex: '0' }, codeBlock)
  const pkgBadge = el('span', { className: 'home__code-pkg', dir: 'ltr' }, '')
  const langBadge = el('span', { className: 'home__code-lang', dir: 'ltr' }, '')
  const copyButton = el('um-copy-button', { className: 'home__code-copy', label: t('page.copy'), variant: 'bordered', size: 'sm' })

  function renderFrameworkSnippet(fw: FrameworkId) {
    activeFramework = fw
    const snippet = HOME_FRAMEWORK_SNIPPETS[fw]
    const label = FRAMEWORK_LABELS[fw]
    pkgBadge.textContent = snippet.packageName
    langBadge.textContent = snippet.language
    codeBlock.textContent = snippet.code
    codePre.setAttribute('aria-label', t('home.frameworksCodeLabel', { framework: label }))
    copyButton.setAttribute('text', snippet.code)
    const target = radioInputs.get(fw)
    if (target) target.checked = true
  }

  const fwFieldset = el(
    'fieldset',
    { className: 'home__fw-fieldset' },
    el('legend', { className: 'sr-only' }, t('home.frameworksLegend')),
    el(
      'div',
      { className: 'home__fw-group' },
      ...FRAMEWORK_IDS.map((fw) => {
        const input = el('input', {
          type: 'radio',
          name: 'home-framework',
          value: fw,
          className: 'home__fw-input',
          onChange() {
            if (input.checked) {
              setPreferredFramework(fw)
              renderFrameworkSnippet(fw)
            }
          },
        }) as HTMLInputElement
        if (fw === activeFramework) input.checked = true
        radioInputs.set(fw, input)
        return el('label', { className: 'home__fw-option' }, input, el('span', null, FRAMEWORK_LABELS[fw]))
      }),
    ),
  )

  renderFrameworkSnippet(activeFramework)
  const unsubscribeFramework = subscribeFramework((fw) => {
    if (fw !== activeFramework) renderFrameworkSnippet(fw)
  })

  const frameworksSection = el(
    'section',
    { className: 'home__section home__frameworks', 'aria-labelledby': 'home-frameworks-title' },
    el(
      'div',
      { className: 'home__section-head' },
      el('h2', { id: 'home-frameworks-title', className: 'home__section-title' }, t('home.frameworksTitle')),
      el('p', { className: 'home__section-intro' }, t('home.frameworksIntro')),
    ),
    fwFieldset,
    el(
      'div',
      { className: 'home__code-card' },
      el(
        'div',
        { className: 'home__code-bar' },
        el('div', { className: 'home__code-meta' }, pkgBadge, langBadge),
        copyButton,
      ),
      codePre,
    ),
    el(
      'p',
      { className: 'home__section-foot' },
      el(
        'a',
        { className: 'home__text-link', href: '#frameworks-compare' },
        el('span', null, t('home.frameworksCompareLink')),
        inlineIcon(iconChevronRight, 'home__inline-icon'),
      ),
    ),
  )

  // 3. Download size comparison from docs/comparison.md (semantic table + native <meter>)
  const sizeRows = HOME_SIZE_ENTRIES.map((row) => {
    const label = row.labelKey ? t(row.labelKey) : row.docLabel
    const meter = el('meter', {
      className: row.isUmstack ? 'home__size-meter home__size-meter--umstack' : 'home__size-meter',
      min: '0',
      max: String(HOME_SIZE_MAX_KB),
      value: String(row.sizeKb),
      'aria-hidden': 'true',
    })
    return el(
      'tr',
      { className: row.isUmstack ? 'home__size-row home__size-row--umstack' : 'home__size-row' },
      el('th', { scope: 'row', className: 'home__size-name' }, label),
      el('td', { className: 'home__size-bar-cell' }, meter),
      el('td', { className: 'home__size-num' }, el('span', { dir: 'ltr' }, `${row.sizeKb.toFixed(1)} kB`)),
    )
  })

  const sizeSection = el(
    'section',
    { id: 'home-size-section', className: 'home__section home__size', tabindex: '-1', 'aria-labelledby': 'home-size-title' },
    el(
      'div',
      { className: 'home__section-head' },
      el('h2', { id: 'home-size-title', className: 'home__section-title' }, t('home.sizeTitle')),
      el('p', { className: 'home__section-intro' }, t('home.sizeIntro')),
    ),
    el(
      'div',
      { className: 'home__size-wrap' },
      el(
        'table',
        { className: 'home__size-table' },
        el(
          'thead',
          null,
          el(
            'tr',
            null,
            el('th', { scope: 'col' }, t('home.sizeColLibrary')),
            el('th', { scope: 'col', className: 'home__size-bar-head' }, t('home.sizeColScale')),
            el('th', { scope: 'col', className: 'home__size-num-head' }, t('home.sizeColSize')),
          ),
        ),
        el('tbody', null, ...sizeRows),
      ),
    ),
    el('p', { className: 'home__size-caveat' }, t('home.sizeCaveat')),
  )

  // 4. Why umstack: four concrete benefits backed by the repo
  const whyCards: readonly {
    icon: IconDefinition
    titleKey: MessageKey
    descKey: MessageKey
    linkKey: MessageKey
    href: string
  }[] = [
    {
      icon: iconCheckCircle,
      titleKey: 'home.whyNativeTitle',
      descKey: 'home.whyNativeDesc',
      linkKey: 'home.whyNativeLink',
      href: '#guide/components-native-html',
    },
    {
      icon: iconSun,
      titleKey: 'home.whyThemeTitle',
      descKey: 'home.whyThemeDesc',
      linkKey: 'home.whyThemeLink',
      href: '#theme-builder',
    },
    {
      icon: iconGlobe,
      titleKey: 'home.whyI18nTitle',
      descKey: 'home.whyI18nDesc',
      linkKey: 'home.whyI18nLink',
      href: '#localization',
    },
    {
      icon: iconFile,
      titleKey: 'home.whyToolsTitle',
      descKey: 'home.whyToolsDesc',
      linkKey: 'home.whyToolsLink',
      href: '#agent-tools',
    },
  ]

  const whySection = el(
    'section',
    { className: 'home__section home__why', 'aria-labelledby': 'home-why-title' },
    el('h2', { id: 'home-why-title', className: 'home__section-title' }, t('home.whyTitle')),
    el(
      'div',
      { className: 'home__why-grid' },
      ...whyCards.map(card =>
        el(
          'article',
          { className: 'home__why-card' },
          el(
            'div',
            { className: 'home__why-head' },
            featureIcon(card.icon),
            el('h3', { className: 'home__why-card-title' }, t(card.titleKey)),
          ),
          el('p', { className: 'home__why-desc' }, ...renderTokenizedText(t(card.descKey))),
          el(
            'a',
            { className: 'home__text-link home__why-link', href: card.href },
            el('span', null, t(card.linkKey)),
            inlineIcon(iconChevronRight, 'home__inline-icon'),
          ),
        ),
      ),
    ),
  )

  // 5. Compact Component Catalog (native <details> per category + category filter)
  const catalog = el('section', {
    id: 'component-catalog',
    className: 'home__section home__catalog',
    tabindex: '-1',
    'aria-labelledby': 'home-catalog-title',
    'data-total-count': String(registry.length),
    'data-live-count': String(liveCount),
    'data-stable-count': String(stableCount),
  })

  const categoryButtons: { category: string | null; button: HTMLButtonElement }[] = []
  const categoryDetails: { category: string; details: HTMLDetailsElement }[] = []
  let activeCategory: string | null = null

  function selectCategory(next: string | null) {
    activeCategory = next
    for (const item of categoryButtons) {
      const pressed = item.category === activeCategory
      item.button.setAttribute('aria-pressed', String(pressed))
      item.button.classList.toggle('is-active', pressed)
    }
    for (const item of categoryDetails) {
      const visible = activeCategory === null || item.category === activeCategory
      item.details.hidden = !visible
      if (activeCategory !== null && visible) {
        item.details.open = true
      } else if (activeCategory === null) {
        item.details.open = item.category === OPEN_CATEGORY
      }
    }
  }

  const expandLabel = el('span', null, t('home.expandAll'))
  const expandAllButton = el(
    'um-button',
    {
      className: 'home__catalog-toggle',
      variant: 'bordered',
      size: 'sm',
      onClick() {
        const allOpen = categoryDetails.every(item => item.details.hidden || item.details.open)
        for (const item of categoryDetails) {
          if (!item.details.hidden) item.details.open = !allOpen
        }
        expandLabel.textContent = t(allOpen ? 'home.expandAll' : 'home.collapseAll')
      },
    },
    expandLabel,
  )

  const catalogHeader = el(
    'div',
    { className: 'home__catalog-head' },
    el(
      'div',
      null,
      el('h2', { id: 'home-catalog-title', className: 'home__section-title' }, t('home.catalogTitle')),
      el(
        'p',
        { className: 'home__catalog-meta' },
        t('home.catalogSummary', {
          total: registry.length,
          stable: stableCount,
          categories: populatedCategories.length,
        }),
      ),
    ),
    expandAllButton,
  )

  const categoryNav = el('div', {
    className: 'home__category-nav',
    role: 'group',
    'aria-label': t('home.categoryFilter'),
  })

  const allButton = el(
    'button',
    {
      type: 'button',
      className: 'home__category-pill is-active',
      'aria-pressed': 'true',
      onClick() {
        selectCategory(null)
        expandLabel.textContent = t('home.expandAll')
      },
    },
    el('span', null, t('home.allCategories')),
    el('span', { className: 'home__category-pill-count' }, String(registry.length)),
  ) as HTMLButtonElement
  categoryButtons.push({ category: null, button: allButton })
  categoryNav.append(allButton)

  for (const { category, items } of populatedCategories) {
    const pill = el(
      'button',
      {
        type: 'button',
        className: 'home__category-pill',
        'aria-pressed': 'false',
        onClick() {
          selectCategory(category)
          expandLabel.textContent = t('home.collapseAll')
        },
      },
      el('span', null, categoryLabel(category)),
      el('span', { className: 'home__category-pill-count' }, String(items.length)),
    ) as HTMLButtonElement
    categoryButtons.push({ category, button: pill })
    categoryNav.append(pill)
  }

  const translatedDescriptions = hasTranslatedDescriptions()
  catalog.append(catalogHeader, categoryNav)
  if (!translatedDescriptions) {
    catalog.append(el('p', { className: 'catalog__english-note', role: 'note' }, t('catalog.englishDescriptionsNote')))
  }

  const catalogList = el('div', { className: 'home__catalog-list' })
  for (const { category, items } of populatedCategories) {
    const grid = el('div', { className: 'home__grid' })
    for (const item of items) {
      grid.append(
        el(
          'a',
          { className: 'home__card', href: `#${item.slug}` },
          el(
            'div',
            { className: 'home__card-header' },
            el('span', { className: 'home__card-name' }, item.name),
            item.status !== 'stable' ? statusBadge(item.status) : null,
          ),
          el(
            'p',
            {
              className: 'home__card-desc',
              ...(translatedDescriptions ? {} : { lang: 'en', dir: 'ltr' }),
            },
            translateDescription(item.description),
          ),
        ),
      )
    }

    const details = el(
      'details',
      { className: 'home__category', 'data-category': category },
      el(
        'summary',
        { className: 'home__category-summary' },
        inlineIcon(iconChevronDown, 'home__category-chevron'),
        el('span', { className: 'home__category-title' }, categoryLabel(category)),
        el('span', { className: 'home__category-count' }, t('home.categoryCount', { count: items.length })),
      ),
      grid,
    ) as HTMLDetailsElement
    if (category === OPEN_CATEGORY) details.open = true
    categoryDetails.push({ category, details })
    catalogList.append(details)
  }
  catalog.append(catalogList)

  // 6. Grouped remaining pages (Learn / Tools / Move) + Closing CTA
  const exploreSection = el(
    'section',
    { className: 'home__section home__explore', 'aria-labelledby': 'home-explore-title' },
    el('h2', { id: 'home-explore-title', className: 'home__section-title' }, t('home.exploreTitle')),
    el(
      'div',
      { className: 'home__explore-grid' },
      ...HOME_PAGE_GROUPS.map(group =>
        el(
          'div',
          { className: 'home__explore-group' },
          el('h3', { className: 'home__explore-group-title' }, t(group.titleKey)),
          el(
            'ul',
            { className: 'home__explore-list' },
            ...group.routes.map(route =>
              el(
                'li',
                { className: 'home__explore-item' },
                el(
                  'a',
                  { className: 'home__explore-link', href: `#${route}` },
                  el('span', { className: 'home__explore-link-title' }, docsPageTitle(route)),
                  el('span', { className: 'home__explore-link-summary' }, ...renderTokenizedText(docsPageSummary(route))),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  )

  const closingCta = el(
    'section',
    { className: 'home__closing', 'aria-labelledby': 'home-closing-title' },
    el(
      'div',
      { className: 'home__closing-copy' },
      el('h2', { id: 'home-closing-title', className: 'home__closing-title' }, t('home.closingTitle')),
      el('p', { className: 'home__closing-desc' }, t('home.closingDesc')),
    ),
    el(
      'div',
      { className: 'home__closing-actions' },
      el('um-button', { href: '#getting-started', color: 'primary', size: 'lg' }, t('home.getStarted')),
      githubLink(),
    ),
  )

  container.append(
    withSiteLocale(el(
      'div',
      { className: 'home' },
      hero,
      frameworksSection,
      sizeSection,
      whySection,
      catalog,
      exploreSection,
      closingCta,
    )),
  )

  return unsubscribeFramework
}
