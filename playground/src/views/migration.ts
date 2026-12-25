import { copyTextToClipboard } from '../clipboard'
import { nextTabIndex } from '../framework-preference'
import { getLocale } from '../i18n'
import {
  filterMigrationMappings,
  MIGRATION_GUIDES,
  type MigrationSource,
} from '../migration-model'
import { registry } from '../registry'
import { clear, el, statusBadge } from '../ui'
import './migration.css'

const SOURCES: readonly MigrationSource[] = ['heroui', 'react-aria']

const en = {
  title: 'Migration guide',
  intro: 'Move screens from HeroUI (NextUI v2) or React Aria Components to umstack without rewriting everything at once.',
  backHome: 'Back to catalog',
  tabsLabel: 'Source library',
  differences: 'Key architectural differences',
  componentMap: 'Component mapping',
  filterPlaceholder: 'Filter by HeroUI, React Aria, or umstack component…',
  filterLabel: 'Filter component mapping',
  sourceCol: 'Source component',
  umstackCol: 'umstack equivalent',
  notesCol: 'Notes',
  noRows: 'No component mappings match “{query}”.',
  propMap: 'Props & events cheat sheet',
  beforeCol: 'Before',
  afterCol: 'umstack',
  examplesHeading: 'Before & after examples',
  copy: 'Copy',
  copied: 'Copied',
  checklistHeading: 'Incremental migration checklist',
  nextLinks: 'Next steps',
  gettingStarted: 'Getting started',
  themeBuilder: 'Theme builder',
} as const

const uk: Record<keyof typeof en, string> = {
  title: 'Посібник із переходу',
  intro: 'Переносьте екрани з HeroUI (NextUI v2) або React Aria Components на umstack поступово, без повного переписування.',
  backHome: 'До каталогу',
  tabsLabel: 'Вихідна бібліотека',
  differences: 'Ключові архітектурні відмінності',
  componentMap: 'Відповідність компонентів',
  filterPlaceholder: 'Фільтр за назвою HeroUI, React Aria чи umstack…',
  filterLabel: 'Фільтр таблиці відповідності',
  sourceCol: 'Вихідний компонент',
  umstackCol: 'Відповідник в umstack',
  notesCol: 'Примітки',
  noRows: 'За запитом «{query}» відповідностей не знайдено.',
  propMap: 'Шпаргалка властивостей і подій',
  beforeCol: 'Було',
  afterCol: 'В umstack',
  examplesHeading: 'Приклади «До і Після»',
  copy: 'Копіювати',
  copied: 'Скопійовано',
  checklistHeading: 'Покроковий план переходу',
  nextLinks: 'Наступні кроки',
  gettingStarted: 'Початок роботи',
  themeBuilder: 'Конструктор теми',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function migrationLabel(): string {
  return msg('title')
}

export function renderMigrationPage(container: HTMLElement, initialSource: MigrationSource = 'heroui'): void {
  clear(container)
  const locale = getLocale()
  const entryBySlug = new Map(registry.map(entry => [entry.slug, entry]))
  let activeSource: MigrationSource = initialSource

  const tabButtons = new Map<MigrationSource, HTMLButtonElement>()
  const tabList = el('div', { className: 'migration__tabs', role: 'tablist', 'aria-label': msg('tabsLabel') })
  const panel = el('div', { className: 'migration__panel', role: 'tabpanel', id: 'migration-panel' })

  function selectSource(next: MigrationSource, focusTab = false) {
    activeSource = next
    for (const [src, btn] of tabButtons) {
      const selected = src === next
      btn.setAttribute('aria-selected', String(selected))
      btn.setAttribute('tabindex', selected ? '0' : '-1')
    }
    if (focusTab) tabButtons.get(next)?.focus()
    panel.setAttribute('aria-labelledby', `migration-tab-${next}`)
    renderPanel()
  }

  SOURCES.forEach((src, index) => {
    const selected = src === activeSource
    const label = locale === 'uk' ? MIGRATION_GUIDES[src].tabLabel.uk : MIGRATION_GUIDES[src].tabLabel.en
    const btn = el(
      'button',
      {
        type: 'button',
        role: 'tab',
        id: `migration-tab-${src}`,
        className: 'migration__tab',
        'aria-selected': String(selected),
        'aria-controls': 'migration-panel',
        tabindex: selected ? '0' : '-1',
        onClick() {
          selectSource(src)
        },
        onKeyDown(event: KeyboardEvent) {
          const isRtl = typeof getComputedStyle === 'function' && getComputedStyle(tabList).direction === 'rtl'
          const nextIdx = nextTabIndex(index, SOURCES.length, event.key, isRtl)
          if (nextIdx === null) return
          event.preventDefault()
          const target = SOURCES[nextIdx]
          if (target) selectSource(target, true)
        },
      },
      label,
    ) as HTMLButtonElement
    tabButtons.set(src, btn)
    tabList.append(btn)
  })

  function renderPanel() {
    clear(panel)
    const guide = MIGRATION_GUIDES[activeSource]

    const filterInput = el('input', {
      id: `migration-filter-${activeSource}`,
      type: 'search',
      className: 'migration__filter',
      placeholder: msg('filterPlaceholder'),
      autocomplete: 'off',
    }) as HTMLInputElement

    const mapTbody = el('tbody')

    function renderMapRows() {
      clear(mapTbody)
      const rows = filterMigrationMappings(guide.componentMap, filterInput.value, registry)
      if (rows.length === 0) {
        mapTbody.append(
          el('tr', null, el('td', { colspan: '3', className: 'migration__empty' }, msg('noRows', { query: filterInput.value.trim() }))),
        )
        return
      }
      for (const row of rows) {
        const links = el(
          'div',
          { className: 'migration__slug-links' },
          ...row.umstackSlugs.map(slug => {
            const entry = entryBySlug.get(slug)
            return el(
              'a',
              { className: 'migration__comp-link', href: `#${slug}` },
              entry?.name ?? slug,
              entry ? statusBadge(entry.status) : null,
            )
          }),
        )
        mapTbody.append(
          el(
            'tr',
            null,
            el('td', null, el('code', { className: 'migration__code' }, row.source)),
            el('td', null, links),
            el('td', null, locale === 'uk' ? row.notes.uk : row.notes.en),
          ),
        )
      }
    }

    filterInput.addEventListener('input', renderMapRows)
    renderMapRows()

    const mapSection = el(
      'section',
      { className: 'migration__section' },
      el('h2', { className: 'migration__h2' }, msg('componentMap')),
      el('label', { className: 'sr-only', for: filterInput.id }, msg('filterLabel')),
      filterInput,
      el(
        'div',
        { className: 'migration__table-wrap', tabindex: '0' },
        el(
          'table',
          { className: 'migration__table' },
          el(
            'thead',
            null,
            el(
              'tr',
              null,
              el('th', { scope: 'col' }, msg('sourceCol')),
              el('th', { scope: 'col' }, msg('umstackCol')),
              el('th', { scope: 'col' }, msg('notesCol')),
            ),
          ),
          mapTbody,
        ),
      ),
    )

    const propsSection = el(
      'section',
      { className: 'migration__section' },
      el('h2', { className: 'migration__h2' }, msg('propMap')),
      el(
        'div',
        { className: 'migration__table-wrap', tabindex: '0' },
        el(
          'table',
          { className: 'migration__table' },
          el(
            'thead',
            null,
            el(
              'tr',
              null,
              el('th', { scope: 'col' }, msg('beforeCol')),
              el('th', { scope: 'col' }, msg('afterCol')),
              el('th', { scope: 'col' }, msg('notesCol')),
            ),
          ),
          el(
            'tbody',
            null,
            ...guide.propMap.map(item =>
              el(
                'tr',
                null,
                el('td', null, el('code', { className: 'migration__code' }, item.before)),
                el('td', null, el('code', { className: 'migration__code migration__code--accent' }, item.after)),
                el('td', null, locale === 'uk' ? item.notes.uk : item.notes.en),
              ),
            ),
          ),
        ),
      ),
    )

    const examplesSection = el(
      'section',
      { className: 'migration__section' },
      el('h2', { className: 'migration__h2' }, msg('examplesHeading')),
      ...guide.examples.map(ex => {
        const makeCopyBtn = (code: string) => {
          const btn = el(
            'button',
            {
              type: 'button',
              className: 'migration__copy',
              async onClick() {
                const ok = await copyTextToClipboard(code)
                if (ok && btn.isConnected) btn.textContent = msg('copied')
              },
            },
            msg('copy'),
          ) as HTMLButtonElement
          return btn
        }
        return el(
          'div',
          { className: 'migration__example' },
          el('h3', { className: 'migration__h3' }, locale === 'uk' ? ex.title.uk : ex.title.en),
          el(
            'div',
            { className: 'migration__compare' },
            el(
              'div',
              { className: 'migration__code-card' },
              el('div', { className: 'migration__code-head' }, el('span', null, ex.beforeLabel), makeCopyBtn(ex.beforeCode)),
              el('pre', { className: 'migration__pre', tabindex: '0' }, el('code', null, ex.beforeCode)),
            ),
            el(
              'div',
              { className: 'migration__code-card migration__code-card--after' },
              el('div', { className: 'migration__code-head' }, el('span', null, ex.afterLabel), makeCopyBtn(ex.afterCode)),
              el('pre', { className: 'migration__pre', tabindex: '0' }, el('code', null, ex.afterCode)),
            ),
          ),
        )
      }),
    )

    panel.append(
      el('p', { className: 'migration__summary' }, locale === 'uk' ? guide.summary.uk : guide.summary.en),
      el(
        'section',
        { className: 'migration__section' },
        el('h2', { className: 'migration__h2' }, msg('differences')),
        el(
          'ul',
          { className: 'migration__list' },
          ...guide.keyDifferences.map(item => el('li', null, locale === 'uk' ? item.uk : item.en)),
        ),
      ),
      mapSection,
      propsSection,
      examplesSection,
      el(
        'section',
        { className: 'migration__section' },
        el('h2', { className: 'migration__h2' }, msg('checklistHeading')),
        el(
          'ol',
          { className: 'migration__list' },
          ...guide.checklist.map(item => el('li', null, locale === 'uk' ? item.uk : item.en)),
        ),
      ),
      el(
        'footer',
        { className: 'migration__footer' },
        el('strong', null, `${msg('nextLinks')}: `),
        el('a', { className: 'getting-started-link', href: '#getting-started' }, msg('gettingStarted')),
        el('a', { className: 'getting-started-link', href: '#theme-builder' }, msg('themeBuilder')),
      ),
    )
  }

  container.append(
    el(
      'article',
      { className: 'migration-page' },
      el(
        'header',
        { className: 'migration__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'migration__title' }, msg('title')),
        el('p', { className: 'migration__intro' }, msg('intro')),
      ),
      tabList,
      panel,
    ),
  )

  selectSource(activeSource, false)
}
