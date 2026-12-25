import {
  getAppShowcaseSlots,
  listAllAppShowcaseSlots,
  type AppScreenshotSlot,
  type MockupKind,
} from '../app-showcase-model'
import { categoryLabel, getLocale } from '../i18n'
import { categories, registry, type ComponentEntry } from '../registry'
import { clear, el } from '../ui'
import './app-showcase.css'

const en = {
  title: 'In real apps',
  intro: 'Placeholders with invented examples showing how umstack components sit inside real application screens. Replace each placeholder with a sanitized screenshot from your own apps.',
  backHome: 'Back to catalog',
  privacyTitle: 'Privacy before adding real screenshots',
  privacyBody: 'Do not capture personal student, staff, or customer data. Use synthetic accounts, blur emails/IDs, and store approved images under playground/public/app-shots/.',
  placeholderBadge: 'Sample mockup — awaiting real screenshot',
  providedBadge: 'Real app screenshot',
  fileLabel: 'Target file',
  checklistLink: 'View full screenshot checklist',
  filterCategory: 'Filter by category',
  filterAll: 'All categories',
  priorityOnly: 'Priority screens only ({count})',
  allSlots: 'All components ({count})',
  statsPending: '{pending} awaiting screenshots · {provided} provided',
  captureTip: 'What to capture',
  openComponent: 'Open component',
} as const

const uk: Record<keyof typeof en, string> = {
  title: 'У реальних застосунках',
  intro: 'Макетні місця з вигаданими прикладами показують, як компоненти umstack працюють на реальних екранах. Замініть їх знеличеними знімками з ваших застосунків.',
  backHome: 'До каталогу',
  privacyTitle: 'Приватність перед додаванням знімків',
  privacyBody: 'Не робіть знімків із персональними даними студентів, співробітників чи клієнтів. Використовуйте вигадані акаунти, приховуйте пошти й ID та зберігайте файли в playground/public/app-shots/.',
  placeholderBadge: 'Приклад макета — очікує реальний знімок',
  providedBadge: 'Знімок із реального застосунку',
  fileLabel: 'Цільовий файл',
  checklistLink: 'Відкрити повний список знімків',
  filterCategory: 'Фільтр за категорією',
  filterAll: 'Усі категорії',
  priorityOnly: 'Лише пріоритетні екрани ({count})',
  allSlots: 'Усі компоненти ({count})',
  statsPending: 'Очікують знімків: {pending} · Додано: {provided}',
  captureTip: 'Що зняти',
  openComponent: 'Відкрити компонент',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function realAppsLabel(): string {
  return msg('title')
}

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}

/** Deterministic SVG wireframe using theme CSS custom properties — zero network requests, zero personal data. */
function renderInventedMockupSvg(kind: MockupKind, title: string): SVGElement {
  const svg = svgEl('svg', {
    viewBox: '0 0 360 190',
    class: 'app-shot__svg',
    role: 'img',
    'aria-label': title,
  })

  // Window frame
  svg.append(
    svgEl('rect', { x: '1', y: '1', width: '358', height: '188', rx: '10', fill: 'var(--bg-root)', stroke: 'var(--border)' }),
    svgEl('rect', { x: '1', y: '1', width: '358', height: '26', rx: '10', fill: 'var(--bg-raised)' }),
    svgEl('circle', { cx: '16', cy: '14', r: '4', fill: 'var(--border)' }),
    svgEl('circle', { cx: '30', cy: '14', r: '4', fill: 'var(--border)' }),
    svgEl('circle', { cx: '44', cy: '14', r: '4', fill: 'var(--border)' }),
    svgEl('rect', { x: '68', y: '9', width: '120', height: '10', rx: '4', fill: 'var(--border-subtle)' }),
  )

  if (kind === 'toolbar') {
    svg.append(
      svgEl('rect', { x: '18', y: '44', width: '324', height: '42', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '30', y: '58', width: '110', height: '12', rx: '4', fill: 'var(--text-3)', opacity: '0.45' }),
      svgEl('rect', { x: '204', y: '53', width: '56', height: '24', rx: '5', fill: 'var(--bg-raised)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '268', y: '53', width: '64', height: '24', rx: '5', fill: 'var(--accent)' }),
      svgEl('rect', { x: '18', y: '100', width: '324', height: '72', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
    )
  } else if (kind === 'form') {
    svg.append(
      svgEl('rect', { x: '18', y: '40', width: '324', height: '134', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '32', y: '54', width: '76', height: '8', rx: '3', fill: 'var(--text-3)', opacity: '0.5' }),
      svgEl('rect', { x: '32', y: '66', width: '296', height: '24', rx: '5', fill: 'var(--bg-raised)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '32', y: '100', width: '92', height: '8', rx: '3', fill: 'var(--text-3)', opacity: '0.5' }),
      svgEl('rect', { x: '32', y: '112', width: '190', height: '24', rx: '5', fill: 'var(--bg-raised)', stroke: 'var(--accent)' }),
      svgEl('rect', { x: '256', y: '144', width: '72', height: '20', rx: '5', fill: 'var(--accent)' }),
    )
  } else if (kind === 'table') {
    svg.append(
      svgEl('rect', { x: '18', y: '40', width: '324', height: '134', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '18', y: '40', width: '324', height: '26', rx: '8', fill: 'var(--bg-raised)' }),
    )
    for (const y of [78, 106, 134, 158]) {
      svg.append(
        svgEl('rect', { x: '30', y: String(y), width: '96', height: '10', rx: '3', fill: 'var(--text-3)', opacity: '0.45' }),
        svgEl('rect', { x: '148', y: String(y), width: '80', height: '10', rx: '3', fill: 'var(--border)' }),
        svgEl('rect', { x: '272', y: String(y - 2), width: '54', height: '14', rx: '7', fill: 'var(--accent-dim)', stroke: 'var(--accent)' }),
      )
    }
  } else if (kind === 'chart') {
    svg.append(
      svgEl('rect', { x: '18', y: '40', width: '324', height: '134', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '44', y: '112', width: '28', height: '44', rx: '4', fill: 'var(--accent-dim)', stroke: 'var(--accent)' }),
      svgEl('rect', { x: '88', y: '86', width: '28', height: '70', rx: '4', fill: 'var(--accent)' }),
      svgEl('rect', { x: '132', y: '98', width: '28', height: '58', rx: '4', fill: 'var(--accent-dim)', stroke: 'var(--accent)' }),
      svgEl('rect', { x: '176', y: '68', width: '28', height: '88', rx: '4', fill: 'var(--accent)' }),
      svgEl('polyline', {
        points: '224,132 254,104 284,116 318,74',
        fill: 'none',
        stroke: 'var(--green)',
        'stroke-width': '3',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    )
  } else if (kind === 'overlay') {
    svg.append(
      svgEl('rect', { x: '18', y: '40', width: '324', height: '134', rx: '8', fill: 'var(--bg-raised)', opacity: '0.6' }),
      svgEl('rect', { x: '78', y: '52', width: '204', height: '110', rx: '10', fill: 'var(--bg-surface)', stroke: 'var(--accent)', 'stroke-width': '1.5' }),
      svgEl('rect', { x: '94', y: '68', width: '108', height: '10', rx: '4', fill: 'var(--text-2)', opacity: '0.6' }),
      svgEl('rect', { x: '94', y: '88', width: '172', height: '24', rx: '5', fill: 'var(--bg-raised)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '198', y: '126', width: '68', height: '22', rx: '5', fill: 'var(--accent)' }),
    )
  } else if (kind === 'navigation') {
    svg.append(
      svgEl('rect', { x: '18', y: '40', width: '88', height: '134', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '28', y: '54', width: '68', height: '14', rx: '4', fill: 'var(--accent-dim)', stroke: 'var(--accent)' }),
      svgEl('rect', { x: '28', y: '78', width: '58', height: '10', rx: '4', fill: 'var(--border)' }),
      svgEl('rect', { x: '28', y: '98', width: '62', height: '10', rx: '4', fill: 'var(--border)' }),
      svgEl('rect', { x: '118', y: '40', width: '224', height: '134', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '134', y: '56', width: '54', height: '14', rx: '4', fill: 'var(--accent)' }),
      svgEl('rect', { x: '196', y: '56', width: '54', height: '14', rx: '4', fill: 'var(--bg-raised)' }),
    )
  } else if (kind === 'feedback') {
    svg.append(
      svgEl('rect', { x: '18', y: '42', width: '324', height: '42', rx: '8', fill: 'var(--accent-dim)', stroke: 'var(--accent)' }),
      svgEl('rect', { x: '34', y: '56', width: '180', height: '12', rx: '4', fill: 'var(--accent)', opacity: '0.7' }),
      svgEl('rect', { x: '18', y: '98', width: '324', height: '74', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '196', y: '134', width: '132', height: '26', rx: '6', fill: 'var(--bg-raised)', stroke: 'var(--green)' }),
    )
  } else {
    svg.append(
      svgEl('rect', { x: '18', y: '42', width: '154', height: '60', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '188', y: '42', width: '154', height: '60', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--border)' }),
      svgEl('rect', { x: '18', y: '114', width: '324', height: '58', rx: '8', fill: 'var(--bg-surface)', stroke: 'var(--accent)' }),
    )
  }

  return svg
}

function renderSlotCard(slot: AppScreenshotSlot, showComponentLink: boolean): HTMLElement {
  const locale = getLocale()
  const titleText = locale === 'uk' ? slot.screenTitle.uk : slot.screenTitle.en
  const appText = locale === 'uk' ? slot.appName.uk : slot.appName.en
  const captionText = locale === 'uk' ? slot.caption.uk : slot.caption.en
  const captureText = locale === 'uk' ? slot.captureNotes.uk : slot.captureNotes.en

  const media =
    slot.status === 'provided' && slot.imageSrc
      ? el('img', {
          className: 'app-shot__img',
          src: slot.imageSrc,
          alt: (locale === 'uk' ? slot.imageAlt?.uk : slot.imageAlt?.en) ?? titleText,
          loading: 'lazy',
        })
      : (renderInventedMockupSvg(slot.mockupKind, `${titleText} — ${appText}`) as unknown as HTMLElement)

  return el(
    'figure',
    { className: `app-shot__card app-shot__card--${slot.status}` },
    el('div', { className: 'app-shot__media' }, media),
    el(
      'figcaption',
      { className: 'app-shot__body' },
      el(
        'div',
        { className: 'app-shot__meta' },
        el('span', { className: 'app-shot__app' }, appText),
        el(
          'span',
          { className: `app-shot__badge app-shot__badge--${slot.status}` },
          slot.status === 'provided' ? msg('providedBadge') : msg('placeholderBadge'),
        ),
      ),
      el('p', { className: 'app-shot__title' }, titleText),
      el('p', { className: 'app-shot__caption' }, captionText),
      el(
        'div',
        { className: 'app-shot__slot-info' },
        el('span', { className: 'app-shot__file-label' }, `${msg('fileLabel')}: `),
        el('code', { className: 'app-shot__file' }, slot.suggestedFile),
      ),
      el('p', { className: 'app-shot__capture' }, `${msg('captureTip')}: ${captureText}`),
      showComponentLink
        ? el('a', { className: 'app-shot__link', href: `#${slot.slug}` }, `${msg('openComponent')} →`)
        : null,
    ),
  )
}

/** Compact real-apps gallery section embedded on each component page. */
export function renderAppShowcaseStrip(entry: ComponentEntry): HTMLElement {
  const slots = getAppShowcaseSlots(entry)
  return el(
    'div',
    { className: 'app-shot__strip' },
    el('div', { className: 'app-shot__grid' }, ...slots.map(slot => renderSlotCard(slot, false))),
    el('a', { className: 'getting-started-link', href: '#real-apps' }, `${msg('checklistLink')} →`),
  )
}

/** Standalone `#real-apps` overview & owner screenshot checklist page. */
export function renderRealAppsPage(container: HTMLElement): void {
  clear(container)
  const allSlots = listAllAppShowcaseSlots(registry)
  const entryBySlug = new Map(registry.map(entry => [entry.slug, entry]))

  let priorityOnly = true
  let selectedCategory = 'all'

  const priorityCount = allSlots.filter(slot => slot.priority === 'high').length
  const providedCount = allSlots.filter(slot => slot.status === 'provided').length
  const pendingCount = allSlots.length - providedCount

  const gridBox = el('div', { className: 'app-shot__grid app-shot__grid--page' })

  const priorityBtn = el(
    'button',
    {
      type: 'button',
      className: 'app-shot__filter-btn is-active',
      'aria-pressed': 'true',
      onClick() {
        priorityOnly = true
        syncFilters()
      },
    },
    msg('priorityOnly', { count: priorityCount }),
  ) as HTMLButtonElement

  const allBtn = el(
    'button',
    {
      type: 'button',
      className: 'app-shot__filter-btn',
      'aria-pressed': 'false',
      onClick() {
        priorityOnly = false
        syncFilters()
      },
    },
    msg('allSlots', { count: allSlots.length }),
  ) as HTMLButtonElement

  const categorySelect = el(
    'select',
    {
      id: 'real-apps-category',
      className: 'app-shot__select',
      onChange() {
        selectedCategory = categorySelect.value
        syncFilters()
      },
    },
    el('option', { value: 'all' }, msg('filterAll')),
    ...categories.map(cat => el('option', { value: cat }, categoryLabel(cat))),
  ) as HTMLSelectElement

  function syncFilters() {
    priorityBtn.setAttribute('aria-pressed', String(priorityOnly))
    priorityBtn.classList.toggle('is-active', priorityOnly)
    allBtn.setAttribute('aria-pressed', String(!priorityOnly))
    allBtn.classList.toggle('is-active', !priorityOnly)

    const filtered = allSlots.filter(slot => {
      if (priorityOnly && slot.priority !== 'high') return false
      if (selectedCategory !== 'all') {
        const entry = entryBySlug.get(slot.slug)
        if (entry?.category !== selectedCategory) return false
      }
      return true
    })

    clear(gridBox)
    for (const slot of filtered) {
      gridBox.append(renderSlotCard(slot, true))
    }
  }

  container.append(
    el(
      'article',
      { className: 'real-apps-page' },
      el(
        'header',
        { className: 'real-apps__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'real-apps__title' }, msg('title')),
        el('p', { className: 'real-apps__intro' }, msg('intro')),
        el(
          'p',
          { className: 'real-apps__stats' },
          msg('statsPending', { pending: pendingCount, provided: providedCount }),
        ),
      ),
      el(
        'aside',
        { className: 'real-apps__privacy' },
        el('strong', null, `${msg('privacyTitle')}: `),
        msg('privacyBody'),
      ),
      el(
        'div',
        { className: 'app-shot__toolbar' },
        el('div', { className: 'app-shot__toggle-group', role: 'group' }, priorityBtn, allBtn),
        el(
          'label',
          { className: 'app-shot__select-wrap', for: categorySelect.id },
          el('span', null, msg('filterCategory')),
          categorySelect,
        ),
      ),
      gridBox,
    ),
  )

  syncFilters()
}
