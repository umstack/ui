import { createIconElement, iconChevronLeft, iconChevronRight } from '@umstack/icons'
import { appPictures, renderAppPictures } from '../app-pictures'
import { exampleScreens, type ExampleScreen, type MockupKind } from '../app-showcase-model'
import { docsPageTitle } from '../docs-pages'
import { getContentLocale } from '../i18n'
import { getBySlug } from '../registry'
import { clear, el } from '../ui'
import './app-showcase.css'

const en = {
  intro: 'These screens are invented. They show where a component fits in an application, and none of them comes from a real one.',
  backHome: 'Back to catalog',
  badge: 'Invented example',
  drawing: 'Drawing, not a real application: {title}',
  openComponent: 'Open {name}',
  realPictures: 'Pictures from real apps',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Ці екрани вигадані. Вони показують, де в застосунку доречний компонент; серед них немає знімків справжніх застосунків.',
  backHome: 'До каталогу',
  badge: 'Вигаданий приклад',
  drawing: 'Малюнок, а не справжній застосунок: {title}',
  openComponent: 'Відкрити {name}',
  realPictures: 'Знімки зі справжніх застосунків',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}

/** Draws a simple screen from theme colours. */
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
  }

  return svg
}

function renderScreen(screen: ExampleScreen): HTMLElement {
  const locale = getContentLocale()
  const title = screen.screenTitle[locale]
  const entry = getBySlug(screen.slug)
  const componentName = entry ? entry.name : screen.slug
  return el('figure', { className: 'app-shot__card' },
    el('div', { className: 'app-shot__media' },
      renderInventedMockupSvg(screen.mockupKind, msg('drawing', { title }))),
    el('figcaption', { className: 'app-shot__body' },
      el('div', { className: 'app-shot__meta' },
        el('span', { className: 'app-shot__app' }, screen.appName[locale]),
        el('span', { className: 'app-shot__badge' }, msg('badge'))),
      el('p', { className: 'app-shot__title' }, title),
      el('p', { className: 'app-shot__caption' }, screen.caption[locale]),
      el(
        'a',
        { className: 'app-shot__link', href: `#${screen.slug}` },
        el('span', null, msg('openComponent', { name: componentName })),
        createIconElement(iconChevronRight, { size: 14, strokeWidth: 1.75 }),
      )))
}

/** Page `#real-apps`: invented screens, and pictures of real applications once there are some. */
export function renderRealAppsPage(container: HTMLElement): void {
  clear(container)
  const pictures = Object.values(appPictures).flat()
  container.append(el('article', { className: 'real-apps-page' },
    el('header', { className: 'real-apps__header' },
      el(
        'a',
        { className: 'getting-started-link', href: '#' },
        createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
        el('span', null, msg('backHome')),
      ),
      el('h1', { className: 'real-apps__title' }, docsPageTitle('real-apps')),
      el('p', { className: 'real-apps__intro' }, msg('intro'))),
    el('div', { className: 'app-shot__grid' }, ...exampleScreens.map(renderScreen)),
    pictures.length > 0
      ? el('section', { className: 'real-apps__pictures' }, el('h2', { className: 'section__title' }, msg('realPictures')), renderAppPictures(pictures))
      : null))
}
