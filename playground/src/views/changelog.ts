import { getAllChanges, getAvailableReleases } from '../changelog-loader'
import {
  filterChanges,
  groupChangesByComponent,
  type ChangeRecord,
} from '../changelog-model'
import { categoryLabel, getLocale } from '../i18n'
import { registry } from '../registry'
import { clear, el } from '../ui'
import './changelog.css'

const en = {
  title: 'Changes by component',
  intro: 'Reads .changeset/*.md and CHANGELOG.md directly against the component registry, so every new changeset and component appears here automatically.',
  backHome: 'Back to catalog',
  filterComponent: 'Component',
  allComponents: 'All components',
  workspaceOnly: 'Workspace & cross-cutting',
  filterRelease: 'Release',
  allReleases: 'All releases',
  unreleased: 'Unreleased',
  searchLabel: 'Search notes',
  searchPlaceholder: 'Filter by feature, prop, or package…',
  breakingOnly: 'Breaking changes only',
  groupByComponent: 'Group by component',
  groupByRelease: 'Group by release',
  empty: 'No changes match the current filters.',
  count: '{count} change entries',
  workspaceHeading: 'Workspace & cross-cutting',
  breakingBadge: 'Breaking',
  openComponent: 'Open component',
} as const

const uk: Record<keyof typeof en, string> = {
  title: 'Зміни за компонентами',
  intro: 'Читає .changeset/*.md і CHANGELOG.md напряму разом із реєстром компонентів, тому нові зміни й компоненти з’являються тут автоматично.',
  backHome: 'До каталогу',
  filterComponent: 'Компонент',
  allComponents: 'Усі компоненти',
  workspaceOnly: 'Робочий простір і спільне',
  filterRelease: 'Реліз',
  allReleases: 'Усі релізи',
  unreleased: 'Неопубліковано',
  searchLabel: 'Пошук за текстом',
  searchPlaceholder: 'Фільтр за функцією, властивістю чи пакетом…',
  breakingOnly: 'Лише несумісні зміни (Breaking)',
  groupByComponent: 'За компонентами',
  groupByRelease: 'За релізами',
  empty: 'За вибраними фільтрами змін не знайдено.',
  count: 'Записів про зміни: {count}',
  workspaceHeading: 'Робочий простір і спільні зміни',
  breakingBadge: 'Breaking',
  openComponent: 'Відкрити компонент',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function changelogLabel(): string {
  return msg('title')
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
      record.bump !== 'none'
        ? el('span', { className: `changelog__badge changelog__badge--${record.bump}` }, record.bump)
        : null,
      record.breaking ? el('span', { className: 'changelog__badge changelog__badge--breaking' }, msg('breakingBadge')) : null,
      record.filename ? el('code', { className: 'changelog__file' }, `.changeset/${record.filename}`) : null,
    )

    const chips =
      record.componentSlugs.length > 0
        ? el(
            'div',
            { className: 'changelog__links' },
            ...record.componentSlugs.map(slug => {
              const entry = entryBySlug.get(slug)
              return el('a', { className: 'changelog__chip', href: `#${slug}` }, entry?.name ?? slug)
            }),
          )
        : null

    const pkgs =
      record.packages.length > 0
        ? el('p', { className: 'changelog__packages' }, record.packages.join(' · '))
        : null

    return el(
      'li',
      { className: 'changelog__item' },
      badges,
      el('p', { className: 'changelog__summary' }, record.summary),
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

    if (viewMode === 'component') {
      const grouped = groupChangesByComponent(filtered, registry)
      for (const group of grouped.components) {
        if (selectedSlug !== 'all' && selectedSlug !== group.slug) continue
        listEl.append(
          el(
            'section',
            { className: 'changelog__group' },
            el(
              'div',
              { className: 'changelog__group-head' },
              el('h2', { className: 'changelog__group-title' }, group.name),
              el('span', { className: 'changelog__group-cat' }, categoryLabel(group.category)),
              el('a', { className: 'changelog__group-link', href: `#${group.slug}` }, `${msg('openComponent')} →`),
            ),
            el('ul', { className: 'changelog__items' }, ...group.changes.map(renderRecordCard)),
          ),
        )
      }
      if (grouped.workspace.length > 0 && (selectedSlug === 'all' || selectedSlug === '_workspace')) {
        listEl.append(
          el(
            'section',
            { className: 'changelog__group' },
            el('div', { className: 'changelog__group-head' }, el('h2', { className: 'changelog__group-title' }, msg('workspaceHeading'))),
            el('ul', { className: 'changelog__items' }, ...grouped.workspace.map(renderRecordCard)),
          ),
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
    for (const [rel, items] of byRelease) {
      listEl.append(
        el(
          'section',
          { className: 'changelog__group' },
          el(
            'div',
            { className: 'changelog__group-head' },
            el('h2', { className: 'changelog__group-title' }, rel === 'unreleased' ? msg('unreleased') : `v${rel}`),
          ),
          el('ul', { className: 'changelog__items' }, ...items.map(renderRecordCard)),
        ),
      )
    }
  }

  container.append(
    el(
      'article',
      { className: 'changelog-page' },
      el(
        'header',
        { className: 'changelog__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'changelog__title' }, msg('title')),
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
        el('div', { className: 'changelog__modes', role: 'group' }, byCompBtn, byReleaseBtn),
        statusEl,
      ),
      listEl,
    ),
  )

  renderList()
}
