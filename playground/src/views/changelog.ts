import { createIconElement, iconChevronDown, iconChevronLeft, iconChevronRight } from '@umstack/icons'
import { getAllChanges, getAvailableReleases } from '../changelog-loader'
import {
  ALL_PACKAGES,
  filterChanges,
  groupChangesByComponent,
  type ChangeRecord,
} from '../changelog-model'
import { categoryLabel, getContentLocale } from '../i18n'
import { docsPageTitle } from '../docs-pages'
import { appendInlineMarkdown } from '../guide-markdown'
import { registry } from '../registry'
import { clear, el } from '../ui'
import './changelog.css'

const en = {
  intro: 'What changed in each component. “Next version” lists changes that are ready but not published yet. The notes are in English.',
  backHome: 'Back to catalog',
  filterComponent: 'Component',
  allComponents: 'All components',
  workspaceOnly: 'Not about one component',
  filterRelease: 'Version',
  allReleases: 'All versions',
  unreleased: 'Next version',
  grouping: 'Grouping',
  searchLabel: 'Search in the notes',
  searchPlaceholder: 'Feature, prop, or package…',
  breakingOnly: 'Breaking changes only',
  groupByComponent: 'Group by component',
  groupByRelease: 'Group by version',
  empty: 'No changes match the current filters.',
  count: 'Changes shown: {count}',
  workspaceHeading: 'Not about one component',
  breakingBadge: 'Breaking change',
  minor: 'New or changed',
  patch: 'Fix',
  allPackages: 'All packages',
  openComponent: 'Open component',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Що змінилося в кожному компоненті. «Наступна версія» — це готові, але ще не опубліковані зміни. Описи змін англійською.',
  backHome: 'До каталогу',
  filterComponent: 'Компонент',
  allComponents: 'Усі компоненти',
  workspaceOnly: 'Не про окремий компонент',
  filterRelease: 'Версія',
  allReleases: 'Усі версії',
  unreleased: 'Наступна версія',
  grouping: 'Групування',
  searchLabel: 'Пошук в описах змін',
  searchPlaceholder: 'Функція, властивість або пакет…',
  breakingOnly: 'Лише несумісні зміни',
  groupByComponent: 'За компонентами',
  groupByRelease: 'За версіями',
  empty: 'За цими фільтрами змін немає.',
  count: 'Показано змін: {count}',
  workspaceHeading: 'Не про окремий компонент',
  breakingBadge: 'Несумісна зміна',
  minor: 'Нове або змінене',
  patch: 'Виправлення',
  allPackages: 'Усі пакети',
  openComponent: 'Відкрити компонент',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function renderChangelog(container: HTMLElement, initialSlug?: string): void {
  clear(container)
  const allRecords = getAllChanges()
  const releases = getAvailableReleases()
  const entryBySlug = new Map(registry.map(entry => [entry.slug, entry]))

  let selectedSlug = initialSlug && (initialSlug === '_workspace' || entryBySlug.has(initialSlug)) ? initialSlug : 'all'
  let selectedRelease = 'all'
  let searchQuery = ''
  let breakingOnly = false
  let viewMode: 'component' | 'release' = 'component'

  const statusEl = el('p', { className: 'changelog__status', role: 'status', 'aria-live': 'polite' })
  const listEl = el('div', { className: 'changelog__list' })

  const componentSelect = el(
    'select',
    {
      id: 'changelog-component',
      className: 'changelog__select',
      onChange() {
        selectedSlug = componentSelect.value
        renderList()
      },
    },
    el('option', { value: 'all' }, msg('allComponents')),
    el('option', { value: '_workspace' }, msg('workspaceOnly')),
    ...registry.map(entry => el('option', { value: entry.slug }, entry.name)),
  ) as HTMLSelectElement
  componentSelect.value = selectedSlug

  const releaseSelect = el(
    'select',
    {
      id: 'changelog-release',
      className: 'changelog__select',
      onChange() {
        selectedRelease = releaseSelect.value
        renderList()
      },
    },
    el('option', { value: 'all' }, msg('allReleases')),
    ...releases.map(rel =>
      el('option', { value: rel }, rel === 'unreleased' ? msg('unreleased') : `v${rel}`),
    ),
  ) as HTMLSelectElement

  const searchInput = el('input', {
    id: 'changelog-search',
    type: 'search',
    className: 'changelog__input',
    placeholder: msg('searchPlaceholder'),
    autocomplete: 'off',
    onInput() {
      searchQuery = searchInput.value
      renderList()
    },
  }) as HTMLInputElement

  const breakingInput = el('input', {
    id: 'changelog-breaking',
    type: 'checkbox',
    onChange() {
      breakingOnly = breakingInput.checked
      renderList()
    },
  }) as HTMLInputElement

  const byCompBtn = el(
    'button',
    {
      type: 'button',
      className: 'changelog__mode-btn is-active',
      'aria-pressed': 'true',
      onClick() {
        viewMode = 'component'
        syncModeButtons()
        renderList()
      },
    },
    msg('groupByComponent'),
  ) as HTMLButtonElement

  const byReleaseBtn = el(
    'button',
    {
      type: 'button',
      className: 'changelog__mode-btn',
      'aria-pressed': 'false',
      onClick() {
        viewMode = 'release'
        syncModeButtons()
        renderList()
      },
    },
    msg('groupByRelease'),
  ) as HTMLButtonElement

  function syncModeButtons() {
    byCompBtn.classList.toggle('is-active', viewMode === 'component')
    byCompBtn.setAttribute('aria-pressed', String(viewMode === 'component'))
    byReleaseBtn.classList.toggle('is-active', viewMode === 'release')
    byReleaseBtn.setAttribute('aria-pressed', String(viewMode === 'release'))
  }

  function renderRecordCard(record: ChangeRecord): HTMLElement {
    const releaseText = record.release === 'unreleased' ? msg('unreleased') : `v${record.release}`
    const badges = el(
      'div',
      { className: 'changelog__badges' },
      el('span', { className: `changelog__badge changelog__badge--${record.release === 'unreleased' ? 'unreleased' : 'released'}` }, releaseText),
      record.bump === 'minor' || record.bump === 'patch'
        ? el('span', { className: `changelog__badge changelog__badge--${record.bump}` }, msg(record.bump))
        : null,
      record.breaking ? el('span', { className: 'changelog__badge changelog__badge--breaking' }, msg('breakingBadge')) : null,
    )

    const chips =
      record.componentSlugs.length > 0
        ? el(
            'div',
            { className: 'changelog__links' },
            ...record.componentSlugs.map(slug => {
              const entry = entryBySlug.get(slug)
              return el('a', { className: 'changelog__chip', href: `#${slug}` }, entry ? entry.name : slug)
            }),
          )
        : null

    const pkgs =
      record.packages.length > 0
        ? el('p', { className: 'changelog__packages' }, record.packages.map(name => name === ALL_PACKAGES ? msg('allPackages') : name).join(' · '))
        : null

    const summary = el('p', { className: 'changelog__summary', lang: 'en' })
    appendInlineMarkdown(summary, record.summary)

    return el(
      'li',
      { className: 'changelog__item' },
      badges,
      summary,
      pkgs,
      chips,
    )
  }

  function renderList() {
    clear(listEl)
    const filtered = filterChanges(allRecords, {
      slug: selectedSlug,
      release: selectedRelease,
      query: searchQuery,
      breakingOnly,
    })

    statusEl.textContent = msg('count', { count: filtered.length })
    if (filtered.length === 0) {
      listEl.append(el('p', { className: 'changelog__empty' }, msg('empty')))
      return
    }

    const hasActiveFilter = selectedSlug !== 'all' || selectedRelease !== 'all' || searchQuery.trim().length > 0 || breakingOnly
    const renderGroupBox = (options: {
      title: string
      categoryText?: string
      linkHref?: string
      items: readonly ChangeRecord[]
      openByDefault: boolean
    }) => {
      const detailsEl = el(
        'details',
        { className: 'changelog__group-details', open: options.openByDefault ? '' : null },
        el(
          'summary',
          { className: 'changelog__group-head' },
          el('h2', { className: 'changelog__group-title' }, options.title),
          options.categoryText ? el('span', { className: 'changelog__group-cat' }, options.categoryText) : null,
          el('span', { className: 'changelog__group-count' }, String(options.items.length)),
          createIconElement(iconChevronDown, { size: 15, strokeWidth: 1.75, className: 'changelog__group-chevron' }),
        ),
        el('ul', { className: 'changelog__items' }, ...options.items.map(renderRecordCard)),
      )
      const compLink = options.linkHref
        ? el(
            'a',
            { className: 'changelog__group-link', href: options.linkHref },
            el('span', null, msg('openComponent')),
            createIconElement(iconChevronRight, { size: 14, strokeWidth: 1.75 }),
          )
        : null
      return el('section', { className: 'changelog__group' }, detailsEl, compLink)
    }

    if (viewMode === 'component') {
      const grouped = groupChangesByComponent(filtered, registry)
      let shownIndex = 0
      for (const group of grouped.components) {
        if (selectedSlug !== 'all' && selectedSlug !== group.slug) continue
        listEl.append(
          renderGroupBox({
            title: group.name,
            categoryText: categoryLabel(group.category),
            linkHref: `#${group.slug}`,
            items: group.changes,
            openByDefault: hasActiveFilter || shownIndex < 3,
          }),
        )
        shownIndex++
      }
      if (grouped.workspace.length > 0 && (selectedSlug === 'all' || selectedSlug === '_workspace')) {
        listEl.append(
          renderGroupBox({
            title: msg('workspaceHeading'),
            items: grouped.workspace,
            openByDefault: hasActiveFilter || shownIndex < 3,
          }),
        )
      }
      return
    }

    // Group by release
    const byRelease = new Map<string, ChangeRecord[]>()
    for (const record of filtered) {
      const list = byRelease.get(record.release)
      if (list) list.push(record)
      else byRelease.set(record.release, [record])
    }
    let releaseIndex = 0
    for (const [rel, items] of byRelease) {
      listEl.append(
        renderGroupBox({
          title: rel === 'unreleased' ? msg('unreleased') : `v${rel}`,
          items,
          openByDefault: hasActiveFilter || releaseIndex < 2,
        }),
      )
      releaseIndex++
    }
  }

  container.append(
    el(
      'article',
      { className: 'changelog-page' },
      el(
        'header',
        { className: 'changelog__header' },
        el(
          'a',
          { className: 'getting-started-link', href: '#' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, msg('backHome')),
        ),
        el('h1', { className: 'changelog__title' }, docsPageTitle('changelog')),
        el('p', { className: 'changelog__intro' }, msg('intro')),
      ),
      el(
        'div',
        { className: 'changelog__controls' },
        el('label', { className: 'changelog__field', for: componentSelect.id }, msg('filterComponent'), componentSelect),
        el('label', { className: 'changelog__field', for: releaseSelect.id }, msg('filterRelease'), releaseSelect),
        el('label', { className: 'changelog__field changelog__field--grow', for: searchInput.id }, msg('searchLabel'), searchInput),
        el(
          'label',
          { className: 'changelog__check', for: breakingInput.id },
          breakingInput,
          el('span', null, msg('breakingOnly')),
        ),
      ),
      el(
        'div',
        { className: 'changelog__bar' },
        el('div', { className: 'changelog__modes', role: 'group', 'aria-label': msg('grouping') }, byCompBtn, byReleaseBtn),
        statusEl,
      ),
      listEl,
    ),
  )

  renderList()
}
