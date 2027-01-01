import { createIconElement, iconCheck, iconChevronLeft, iconCopy } from '@umstack/icons'
import { copyTextToClipboard } from '../clipboard'
import { docsPageTitle } from '../docs-pages'
import { getContentLocale } from '../i18n'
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
  intro: 'Find what replaces each component and prop. You can move one screen at a time.',
  backHome: 'Back to catalog',
  tabsLabel: 'Library you use now',
  differences: 'What will be different',
  componentMap: 'Components',
  filterPlaceholder: 'For example, Modal',
  filterLabel: 'Find a component',
  found: 'Rows found: {count}',
  sourceCol: 'You have',
  umstackCol: 'In umstack',
  notesCol: 'Good to know',
  noRows: 'Nothing matches “{query}”.',
  propMap: 'Props and events',
  examplesHeading: 'Code before and after',
  before: '{library}, before',
  after: 'umstack, after',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy. Select the text and copy it yourself.',
  copyLabel: 'Copy: {name}',
  checklistHeading: 'Plan of the move',
  nextLinks: 'Next',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Дізнайтеся, чим замінити кожен компонент і властивість. Переходити можна по одному екрану.',
  backHome: 'До каталогу',
  tabsLabel: 'Бібліотека, яку ви використовуєте зараз',
  differences: 'Що буде інакше',
  componentMap: 'Компоненти',
  filterPlaceholder: 'Наприклад, Modal',
  filterLabel: 'Знайти компонент',
  found: 'Знайдено рядків: {count}',
  sourceCol: 'У вас є',
  umstackCol: 'В umstack',
  notesCol: 'Варто знати',
  noRows: 'За запитом «{query}» нічого не знайдено.',
  propMap: 'Властивості й події',
  examplesHeading: 'Код до і після',
  before: '{library}, до',
  after: 'umstack, після',
  copy: 'Копіювати',
  copied: 'Скопійовано',
  copyFailed: 'Не вдалося скопіювати. Виділіть текст і скопіюйте його самостійно.',
  copyLabel: 'Копіювати: {name}',
  checklistHeading: 'План переходу',
  nextLinks: 'Далі',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function renderMigrationPage(container: HTMLElement, initialSource: MigrationSource = 'heroui'): void {
  clear(container)
  const locale = getContentLocale()
  const entryBySlug = new Map(registry.map(entry => [entry.slug, entry]))
  let activeSource: MigrationSource = initialSource

  const radioInputs = new Map<MigrationSource, HTMLInputElement>()
  const tabList = el(
    'fieldset',
    { className: 'migration__tabs' },
    el('legend', { className: 'sr-only' }, msg('tabsLabel')),
  )
  const panel = el('div', { className: 'migration__panel', id: 'migration-panel' })

  /** A tab that the reader opens goes to the address, so a link or a change of language keeps it. */
  function openSource(next: MigrationSource) {
    history.replaceState(history.state, '', `#migration/${next}`)
    selectSource(next)
  }

  function selectSource(next: MigrationSource) {
    activeSource = next
    for (const [src, input] of radioInputs) {
      input.checked = src === next
    }
    renderPanel()
  }

  for (const src of SOURCES) {
    const selected = src === activeSource
    const label = locale === 'uk' ? MIGRATION_GUIDES[src].tabLabel.uk : MIGRATION_GUIDES[src].tabLabel.en
    const input = el('input', {
      type: 'radio',
      id: `migration-tab-${src}`,
      name: 'migration-source',
      value: src,
      className: 'migration__tab-input',
      checked: selected ? '' : null,
      onChange() {
        if (input.checked) openSource(src)
      },
    }) as HTMLInputElement
    const option = el(
      'label',
      { className: 'migration__tab', for: input.id },
      input,
      el('span', null, label),
    )
    radioInputs.set(src, input)
    tabList.append(option)
  }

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
    const found = el('p', { className: 'sr-only', role: 'status' })

    function renderMapRows() {
      clear(mapTbody)
      const query = filterInput.value.trim()
      const rows = filterMigrationMappings(guide.componentMap, query, registry)
      found.textContent = query ? msg('found', { count: rows.length }) : ''
      if (rows.length === 0) {
        mapTbody.append(
          el('tr', null, el('td', { colspan: '3', className: 'migration__empty' }, msg('noRows', { query }))),
        )
        return
      }
      for (const row of rows) {
        const links = el(
          'div',
          { className: 'migration__slug-links' },
          ...row.slugs.map(slug => {
            const entry = entryBySlug.get(slug)
            return el(
              'a',
              { className: 'migration__comp-link', href: `#${slug}` },
              entry ? entry.name : slug,
              entry ? statusBadge(entry.status) : null,
            )
          }),
        )
        mapTbody.append(
          el(
            'tr',
            null,
            el('th', { scope: 'row' }, el('code', { className: 'migration__code' }, row.source)),
            el('td', null, el('code', { className: 'migration__code migration__code--accent' }, row.umstack.join(', ')), links),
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
      el('label', { className: 'migration__filter-label', for: filterInput.id }, msg('filterLabel')),
      filterInput,
      found,
      el(
        'div',
        { className: 'migration__table-wrap', tabindex: '0', role: 'region', 'aria-label': msg('componentMap') },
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
        { className: 'migration__table-wrap', tabindex: '0', role: 'region', 'aria-label': msg('propMap') },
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
          el(
            'tbody',
            null,
            ...guide.propMap.map(item =>
              el(
                'tr',
                null,
                el('th', { scope: 'row' }, el('code', { className: 'migration__code' }, item.before)),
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
        const title = locale === 'uk' ? ex.title.uk : ex.title.en
        const codeCard = (heading: string, code: string, isAfter: boolean) => {
          const name = `${title}. ${heading}`
          const status = el('span', { className: 'migration__copy-status', role: 'status' })
          const iconSlot = el('span', { className: 'migration__copy-icon', 'aria-hidden': 'true' }, createIconElement(iconCopy, { size: 15, strokeWidth: 1.75 }))
          const labelSlot = el('span', null, msg('copy'))
          return el('div', { className: isAfter ? 'migration__code-card migration__code-card--after' : 'migration__code-card' },
            el('div', { className: 'migration__code-head' },
              el('span', null, heading),
              status,
              el('button', {
                type: 'button',
                className: 'migration__copy',
                'aria-label': msg('copyLabel', { name }),
                async onClick() {
                  const ok = await copyTextToClipboard(code)
                  status.textContent = ok ? msg('copied') : msg('copyFailed')
                  if (ok) iconSlot.replaceChildren(createIconElement(iconCheck, { size: 15, strokeWidth: 1.75 }))
                },
              }, iconSlot, labelSlot)),
            el('pre', { className: 'migration__pre', dir: 'ltr', tabindex: '0', role: 'region', 'aria-label': name }, el('code', null, code)))
        }
        return el('div', { className: 'migration__example' },
          el('h3', { className: 'migration__h3' }, title),
          el('div', { className: 'migration__compare' },
            codeCard(msg('before', { library: guide.library }), ex.beforeCode, false),
            codeCard(msg('after'), ex.afterCode, true)))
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
        el('a', { className: 'getting-started-link', href: '#getting-started' }, docsPageTitle('getting-started')),
        el('a', { className: 'getting-started-link', href: '#theme-builder' }, docsPageTitle('theme-builder')),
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
        el(
          'a',
          { className: 'getting-started-link', href: '#' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, msg('backHome')),
        ),
        el('h1', { className: 'migration__title' }, docsPageTitle('migration')),
        el('p', { className: 'migration__intro' }, msg('intro')),
      ),
      tabList,
      panel,
    ),
  )

  selectSource(activeSource)
}
