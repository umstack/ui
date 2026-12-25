import { getAllGuides, getGuideById, getGuideSearchIndex, getKnownGuideIds } from '../guide-loader'
import { renderMarkdownToDom } from '../guide-markdown'
import {
  BUILTIN_DOCS_PAGES,
  searchGuides,
  type GuideDocument,
} from '../guide-search'
import { getLocale } from '../i18n'
import { clear, el } from '../ui'
import './guide-page.css'

const en = {
  guidesTitle: 'Guides & documentation',
  guidesIntro: 'Search across every repository guide, accessibility contract, native HTML audit, and interactive docs tool.',
  searchLabel: 'Search inside guides',
  searchPlaceholder: 'Search topics, e.g. popover, FormData, reduced motion, RTL, HeroUI…',
  resultsCount: '{count} matching sections',
  noResults: 'No guide sections match “{query}”.',
  interactivePages: 'Interactive guides & tools',
  coreGuides: 'Architecture & workflow guides',
  componentGuides: 'Component contracts',
  backToGuides: 'All guides',
  backHome: 'Back to catalog',
  notFoundTitle: 'Guide not found',
  notFoundBody: 'No documentation guide matches this address. Pick one of the guides below.',
  tocTitle: 'On this page',
  copy: 'Copy',
  copied: 'Copied',
  guideLanguageNote: 'Repository guides are written in English; search works in English and Ukrainian for playground pages.',
  openSection: 'Open section',
} as const

const uk: Record<keyof typeof en, string> = {
  guidesTitle: 'Посібники та документація',
  guidesIntro: 'Шукайте в усіх посібниках репозиторію, контрактах доступності, аудиті нативного HTML та інтерактивних сторінках.',
  searchLabel: 'Пошук усередині посібників',
  searchPlaceholder: 'Шукайте теми: popover, FormData, reduced motion, RTL, HeroUI…',
  resultsCount: 'Знайдено розділів: {count}',
  noResults: 'За запитом «{query}» розділів не знайдено.',
  interactivePages: 'Інтерактивні посібники та інструменти',
  coreGuides: 'Посібники з архітектури та процесів',
  componentGuides: 'Контракти компонентів',
  backToGuides: 'Усі посібники',
  backHome: 'До каталогу',
  notFoundTitle: 'Посібник не знайдено',
  notFoundBody: 'За цією адресою немає посібника. Оберіть один із наведених нижче.',
  tocTitle: 'На цій сторінці',
  copy: 'Копіювати',
  copied: 'Скопійовано',
  guideLanguageNote: 'Посібники репозиторію написані англійською; пошук працює англійською та українською для сторінок майданчика.',
  openSection: 'Відкрити розділ',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function guidesLabel(): string {
  return msg('guidesTitle')
}

export function getGuideTitle(id: string): string | undefined {
  return getGuideById(id)?.title
}

export function renderGuidesIndex(container: HTMLElement): void {
  clear(container)
  const locale = getLocale()
  const guides = getAllGuides()
  const index = getGuideSearchIndex()

  const resultsBox = el('div', { className: 'guides__results' })
  const statusEl = el('p', { className: 'guides__status', role: 'status', 'aria-live': 'polite' })
  const catalogBox = el('div', { className: 'guides__catalog' })

  const searchInput = el('input', {
    id: 'guides-search-input',
    type: 'search',
    className: 'guides__search-input',
    placeholder: msg('searchPlaceholder'),
    autocomplete: 'off',
    spellcheck: 'false',
    onInput() {
      renderFilter()
    },
    onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && searchInput.value) {
        event.preventDefault()
        searchInput.value = ''
        renderFilter()
      }
    },
  }) as HTMLInputElement

  function renderFilter() {
    const query = searchInput.value.trim()
    clear(resultsBox)
    if (!query) {
      statusEl.textContent = ''
      catalogBox.hidden = false
      return
    }
    catalogBox.hidden = true
    const hits = searchGuides(index, query, 24)
    if (hits.length === 0) {
      statusEl.textContent = msg('noResults', { query })
      return
    }
    statusEl.textContent = msg('resultsCount', { count: hits.length })
    const list = el('div', { className: 'guides__hit-list' })
    for (const hit of hits) {
      const title = locale === 'uk' && hit.item.titleUk ? hit.item.titleUk : hit.item.titleEn
      list.append(
        el(
          'a',
          { className: 'guides__hit', href: `#${hit.item.route}` },
          el(
            'div',
            { className: 'guides__hit-head' },
            el('span', { className: 'guides__hit-title' }, title),
            hit.item.sectionHeading
              ? el('span', { className: 'guides__hit-section' }, hit.item.sectionHeading)
              : null,
          ),
          hit.excerpt ? el('p', { className: 'guides__hit-excerpt' }, hit.excerpt) : null,
        ),
      )
    }
    resultsBox.append(list)
  }

  const interactiveGrid = el(
    'div',
    { className: 'guides__grid' },
    ...BUILTIN_DOCS_PAGES.filter(p => p.route !== 'guides').map(page =>
      el(
        'a',
        { className: 'guides__card', href: `#${page.route}` },
        el('span', { className: 'guides__card-title' }, locale === 'uk' ? page.titleUk : page.titleEn),
        el('p', { className: 'guides__card-desc' }, locale === 'uk' ? page.summaryUk : page.summaryEn),
      ),
    ),
  )

  const renderGroup = (title: string, items: readonly GuideDocument[]) =>
    el(
      'section',
      { className: 'guides__section' },
      el('h2', { className: 'guides__section-title' }, title),
      el(
        'div',
        { className: 'guides__grid' },
        ...items.map(doc =>
          el(
            'a',
            { className: 'guides__card', href: `#guide/${doc.id}` },
            el('span', { className: 'guides__card-title' }, doc.title),
            doc.summary ? el('p', { className: 'guides__card-desc' }, doc.summary) : null,
          ),
        ),
      ),
    )

  const coreDocs = guides.filter(doc => doc.group === 'core')
  const compDocs = guides.filter(doc => doc.group === 'component')

  catalogBox.append(
    el(
      'section',
      { className: 'guides__section' },
      el('h2', { className: 'guides__section-title' }, msg('interactivePages')),
      interactiveGrid,
    ),
    renderGroup(msg('coreGuides'), coreDocs),
    renderGroup(msg('componentGuides'), compDocs),
  )

  container.append(
    el(
      'article',
      { className: 'guides-page' },
      el(
        'header',
        { className: 'guides__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'guides__title' }, msg('guidesTitle')),
        el('p', { className: 'guides__intro' }, msg('guidesIntro')),
        el('p', { className: 'guides__note' }, msg('guideLanguageNote')),
      ),
      el(
        'div',
        { className: 'guides__search-box' },
        el('label', { className: 'guides__search-label', for: searchInput.id }, msg('searchLabel')),
        searchInput,
        statusEl,
      ),
      resultsBox,
      catalogBox,
    ),
  )
}

export function renderGuidePage(container: HTMLElement, id: string, section?: string): void {
  clear(container)
  const doc = getGuideById(id)
  if (!doc) {
    container.append(
      el(
        'article',
        { className: 'guides-page' },
        el('a', { className: 'getting-started-link', href: '#guides' }, `← ${msg('backToGuides')}`),
        el('h1', { className: 'guides__title' }, msg('notFoundTitle')),
        el('p', { className: 'guides__intro' }, msg('notFoundBody')),
      ),
    )
    return
  }

  const { content, toc } = renderMarkdownToDom(doc.markdown, doc.path, getKnownGuideIds(), {
    copy: msg('copy'),
    copied: msg('copied'),
  })

  const tocNav =
    toc.length > 1
      ? el(
          'aside',
          { className: 'guide__aside' },
          el(
            'nav',
            { className: 'guide__toc', 'aria-label': msg('tocTitle') },
            el('p', { className: 'guide__toc-title' }, msg('tocTitle')),
            el(
              'ul',
              { className: 'guide__toc-list' },
              ...toc.map(item =>
                el(
                  'li',
                  { className: item.level === 3 ? 'guide__toc-item guide__toc-item--sub' : 'guide__toc-item' },
                  el(
                    'a',
                    {
                      className: 'guide__toc-link',
                      href: `#guide/${doc.id}/${item.id}`,
                      onClick(event: MouseEvent) {
                        event.preventDefault()
                        const target = document.getElementById(item.id)
                        if (target) {
                          target.scrollIntoView({ behavior: 'auto', block: 'start' })
                          target.setAttribute('tabindex', '-1')
                          target.focus({ preventScroll: true })
                        }
                      },
                    },
                    item.label,
                  ),
                ),
              ),
            ),
          ),
        )
      : null

  container.append(
    el(
      'article',
      { className: 'guides-page guide-reader' },
      el(
        'header',
        { className: 'guides__header' },
        el('a', { className: 'getting-started-link', href: '#guides' }, `← ${msg('backToGuides')}`),
        el('h1', { className: 'guides__title' }, doc.title),
      ),
      el('div', { className: 'guide__layout' }, content, tocNav),
    ),
  )

  if (section) {
    queueMicrotask(() => {
      const target = document.getElementById(section)
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' })
        target.setAttribute('tabindex', '-1')
        target.focus({ preventScroll: true })
      }
    })
  }
}
