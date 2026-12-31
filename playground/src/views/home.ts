import { categories, registry, type ComponentEntry } from '../registry'
import { docsPageTitle, type DocsPageRoute } from '../docs-pages'
import { hasPreview } from '../previews'
import { categoryLabel, componentCount, hasTranslatedDescriptions, t, translateDescription } from '../i18n'
import { el, clear, statusBadge } from '../ui'
import './home.css'

const pageLinks: readonly DocsPageRoute[] = [
  'getting-started', 'which-component', 'frameworks-compare', 'migration', 'changelog', 'real-apps', 'guides', 'developer-tools', 'agent-tools', 'props-manifest', 'theme-builder', 'localization',
]

export interface HomeOptions {
  onOpenSearch?: () => void
}

export function renderHome(container: HTMLElement, options: HomeOptions = {}) {
  clear(container)

  let stableCount = 0
  let plannedCount = 0
  let liveCount = 0
  const byCategory = new Map<string, ComponentEntry[]>()
  const liveSlugs = new Set<string>()
  for (const entry of registry) {
    if (entry.status === 'stable') stableCount++
    else if (entry.status === 'planned') plannedCount++
    if (hasPreview(entry.slug)) {
      liveCount++
      liveSlugs.add(entry.slug)
    }
    const items = byCategory.get(entry.category)
    if (items) items.push(entry)
    else byCategory.set(entry.category, [entry])
  }
  const populatedCategories: { category: string; items: ComponentEntry[] }[] = []
  for (const category of categories) {
    const items = byCategory.get(category)
    if (items && items.length > 0) populatedCategories.push({ category, items })
  }

  const actions = el(
    'div',
    { className: 'home__actions' },
    el('a', { href: '#umsystem-workflow' }, t('home.openWorkflow')),
    el('button', { type: 'button', onClick: () => {
      const catalog = container.querySelector<HTMLElement>('#component-catalog')
      catalog?.scrollIntoView({ block: 'start' })
      catalog?.focus({ preventScroll: true })
    } }, t('home.browseComponents')),
    options.onOpenSearch
      ? el('button', {
          type: 'button',
          className: 'home__action-search',
          onClick: () => options.onOpenSearch?.(),
        }, t('home.searchComponents'))
      : null,
  )

  const hero = el(
    'section',
    { className: 'home__hero' },
    el('p', { className: 'home__eyebrow' }, t('home.eyebrow')),
    el('h1', { className: 'home__title' }, t('home.title')),
    el('p', { className: 'home__intro' }, t('home.intro')),
    actions,
    el('div', { className: 'home__links' },
      ...pageLinks.map(route => el('a', { className: 'getting-started-link', href: `#${route}` }, docsPageTitle(route))),
    ),
  )

  const fourthStat = plannedCount > 0
    ? statCard(String(plannedCount), t('status.planned'), 'planned')
    : statCard(String(populatedCategories.length), t('home.categories'), 'neutral')

  const stats = el(
    'div',
    { className: 'home__stats' },
    statCard(String(registry.length), t('home.catalog'), 'neutral'),
    statCard(String(liveCount), t('home.liveDemos'), 'neutral'),
    statCard(String(stableCount), t('status.stable'), 'stable'),
    fourthStat,
  )

  const quickstart = el('section', { className: 'home__quickstart' },
    el('h2', { className: 'section__title' }, t('home.quickstart')),
    el('div', { className: 'home__quickstart-grid' },
      quickstartItem(t('home.tryTitle'), t('home.tryDescription')),
      quickstartItem(t('home.resizeTitle'), t('home.resizeDescription')),
      quickstartItem(t('home.inspectTitle'), t('home.inspectDescription')),
    ),
  )

  const catalog = el('div', { id: 'component-catalog', className: 'home__catalog', tabindex: '-1' })
  const categoryButtons: { category: string | null; button: HTMLButtonElement }[] = []
  const categorySections: { category: string; section: HTMLElement }[] = []
  let activeCategory: string | null = null

  function selectCategory(next: string | null) {
    activeCategory = next
    for (const item of categoryButtons) {
      const pressed = item.category === activeCategory
      item.button.setAttribute('aria-pressed', String(pressed))
      item.button.classList.toggle('is-active', pressed)
    }
    for (const item of categorySections) {
      item.section.hidden = activeCategory !== null && item.category !== activeCategory
    }
  }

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
      onClick: () => selectCategory(null),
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
        onClick: () => selectCategory(category),
      },
      el('span', null, categoryLabel(category)),
      el('span', { className: 'home__category-pill-count' }, String(items.length)),
    ) as HTMLButtonElement
    categoryButtons.push({ category, button: pill })
    categoryNav.append(pill)
  }

  const translatedDescriptions = hasTranslatedDescriptions()
  catalog.append(categoryNav)
  if (!translatedDescriptions) {
    catalog.append(el('p', { className: 'catalog__english-note', role: 'note' }, t('catalog.englishDescriptionsNote')))
  }

  for (const { category, items } of populatedCategories) {
    const grid = el('div', { className: 'home__grid' })
    for (const item of items) {
      grid.append(el(
        'a',
        { className: 'home__card', href: `#${item.slug}` },
        el('div', { className: 'home__card-header' },
          el('span', { className: 'home__card-name' }, item.name),
          statusBadge(item.status),
        ),
        el(
          'p',
          {
            className: 'home__card-desc',
            ...(translatedDescriptions ? {} : { lang: 'en', dir: 'ltr' }),
          },
          translateDescription(item.description),
        ),
        el('span', { className: 'home__card-availability' }, t(liveSlugs.has(item.slug) ? 'home.liveDemo' : 'home.referenceOnly')),
      ))
    }
    const section = el(
      'section',
      { className: 'home__category' },
      el('div', { className: 'home__category-header' },
        el('h2', { className: 'home__category-title' }, categoryLabel(category)),
        el('span', { className: 'home__category-count' }, componentCount(items.length)),
      ),
      grid,
    )
    categorySections.push({ category, section })
    catalog.append(section)
  }

  container.append(el('div', { className: 'home' }, hero, stats, quickstart, catalog))
}

function statCard(value: string, label: string, variant: string): HTMLElement {
  return el('div', { className: `home__stat home__stat--${variant}` },
    el('span', { className: 'home__stat-value' }, value),
    el('span', { className: 'home__stat-label' }, label),
  )
}

function quickstartItem(title: string, description: string): HTMLElement {
  return el('div', { className: 'home__quickstart-item' }, el('h3', null, title), el('p', null, description))
}
