import { createIconElement, iconChevronDown, iconChevronLeft } from '@umstack/icons'
import { getAllGuides, getGuideById, getGuideSearchIndex, getKnownGuideIds } from '../guide-loader'
import { renderMarkdownToDom } from '../guide-markdown'
import { componentSlugForDoc } from '../component-docs'
import { BUILTIN_DOCS_PAGES, docsPageSummary, docsPageTitle } from '../docs-pages'
import { searchGuides, type GuideDocument } from '../guide-search'
import { getContentLocale } from '../i18n'
import { getBySlug } from '../registry'
import { clear, el } from '../ui'
import './guide-page.css'

const en = {
  guidesIntro: 'Guides about accessibility, native HTML, hooks and single components. The search looks inside the text too.',
  searchLabel: 'Search inside guides',
  searchPlaceholder: 'For example: popover, FormData, reduced motion…',
  resultsCount: 'Sections found: {count}',
  noResults: 'No guide mentions “{query}”.',
  interactivePages: 'Pages and tools',
  coreGuides: 'General guides',
  componentGuides: 'Guides to components',
  backToGuides: 'All guides',
  backHome: 'Back to catalog',
  notFoundTitle: 'Guide not found',
  notFoundBody: 'There is no guide at this address.',
  tocTitle: 'On this page',
  copy: 'Copy',
  copied: 'Copied',
  codeExample: 'Code example',
  table: 'Table',
  guideLanguageNote: '',
} as const

const uk: Record<keyof typeof en, string> = {
  guidesIntro: 'Посібники про доступність, нативний HTML, хуки та окремі компоненти. Пошук охоплює і їхній текст.',
  searchLabel: 'Пошук у посібниках',
  searchPlaceholder: 'Наприклад: popover, FormData, reduced motion…',
  resultsCount: 'Знайдено розділів: {count}',
  noResults: 'У посібниках немає згадок про «{query}».',
  interactivePages: 'Сторінки та інструменти',
  coreGuides: 'Загальні посібники',
  componentGuides: 'Посібники про компоненти',
  backToGuides: 'Усі посібники',
  backHome: 'До каталогу',
  notFoundTitle: 'Посібник не знайдено',
  notFoundBody: 'За цією адресою немає посібника.',
  tocTitle: 'На цій сторінці',
  copy: 'Копіювати',
  copied: 'Скопійовано',
  codeExample: 'Приклад коду',
  table: 'Таблиця',
  guideLanguageNote: 'Самі посібники написані англійською, тому й шукайте в них англійськими словами.',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

const linkTargets = (guidePath: string) => ({
  guidePath,
  knownGuideIds: getKnownGuideIds(),
  componentRoute: (docSlug: string) => componentSlugForDoc(docSlug, slug => getBySlug(slug) !== undefined),
})

function focusHeading(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'auto', block: 'start' })
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

export function renderGuidesIndex(container: HTMLElement): void {
  clear(container)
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
      list.append(
        el(
          'a',
          { className: 'guides__hit', href: `#${hit.item.route}` },
          el(
            'div',
            { className: 'guides__hit-head' },
            el('span', { className: 'guides__hit-title' }, hit.item.title),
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
        el('span', { className: 'guides__card-title' }, docsPageTitle(page.route)),
        el('p', { className: 'guides__card-desc' }, docsPageSummary(page.route)),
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
            { className: 'guides__card', href: `#guide/${doc.id}`, lang: 'en' },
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
        el(
          'a',
          { className: 'getting-started-link', href: '#' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, msg('backHome')),
        ),
        el('h1', { className: 'guides__title' }, docsPageTitle('guides')),
        el('p', { className: 'guides__intro' }, msg('guidesIntro')),
        msg('guideLanguageNote') ? el('p', { className: 'guides__note' }, msg('guideLanguageNote')) : null,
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

/** Draws a guide and returns its title. */
export function renderGuidePage(container: HTMLElement, id: string, section?: string): string {
  clear(container)
  const doc = getGuideById(id)
  if (!doc) {
    container.append(
      el(
        'article',
        { className: 'guides-page' },
        el(
          'a',
          { className: 'getting-started-link', href: '#guides' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, msg('backToGuides')),
        ),
        el('h1', { className: 'guides__title' }, msg('notFoundTitle')),
        el('p', { className: 'guides__intro' }, msg('notFoundBody')),
      ),
    )
    return msg('notFoundTitle')
  }

  const { content, toc } = renderMarkdownToDom(doc.markdown, linkTargets(doc.path), {
    copy: msg('copy'),
    copied: msg('copied'),
    codeExample: msg('codeExample'),
    table: msg('table'),
  })
  content.lang = 'en'

  const isNarrowGuide = typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 1079px)').matches

  let tocDetailsEl: HTMLDetailsElement | null = null
  const tocNav =
    toc.length > 1
      ? (() => {
          tocDetailsEl = el(
            'details',
            { className: 'guide__toc-details', open: isNarrowGuide ? null : '' },
            el(
              'summary',
              { className: 'guide__toc-summary' },
              el('span', { className: 'guide__toc-title' }, msg('tocTitle')),
              createIconElement(iconChevronDown, { size: 15, strokeWidth: 1.75, className: 'guide__toc-chevron' }),
            ),
            el(
              'nav',
              { className: 'guide__toc', 'aria-label': msg('tocTitle') },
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
                          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
                          event.preventDefault()
                          history.replaceState(history.state, '', `#guide/${doc.id}/${item.id}`)
                          if (isNarrowGuide && tocDetailsEl) tocDetailsEl.open = false
                          focusHeading(item.id)
                        },
                      },
                      item.label,
                    ),
                  ),
                ),
              ),
            ),
          ) as HTMLDetailsElement
          return el('aside', { className: 'guide__aside' }, tocDetailsEl)
        })()
      : null

  container.append(
    el(
      'article',
      { className: 'guides-page guide-reader' },
      el(
        'header',
        { className: 'guides__header' },
        el(
          'a',
          { className: 'getting-started-link', href: '#guides' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, msg('backToGuides')),
        ),
        el('h1', { className: 'guides__title', lang: 'en' }, doc.title),
      ),
      el('div', { className: 'guide__layout' }, tocNav, content),
    ),
  )

  // The shell moves focus to the page after a navigation; the section comes after that.
  if (section) queueMicrotask(() => focusHeading(section))
  return doc.title
}
