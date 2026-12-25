export const emptyStateIllustrationNames = [
  'empty-box',
  'no-results',
  'no-data',
  'no-messages',
  'offline',
  'error',
  'no-access',
  'empty-folder',
] as const

export type EmptyStateIllustrationName = (typeof emptyStateIllustrationNames)[number]

export interface EmptyStateShape {
  readonly tag: 'path' | 'rect' | 'circle' | 'line'
  readonly attrs: Readonly<Record<string, string>>
}

export interface EmptyStateIllustration {
  readonly name: EmptyStateIllustrationName
  readonly viewBox: string
  readonly shapes: readonly EmptyStateShape[]
}

const SVG_NS = 'http://www.w3.org/2000/svg'

const illustrations: Readonly<Record<EmptyStateIllustrationName, EmptyStateIllustration>> = {
  'empty-box': {
    name: 'empty-box',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '52', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'path', attrs: { d: 'M30 44 60 30l30 14v28L60 86 30 72V44Z', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'stroke-linejoin': 'round', 'data-tone': 'surface' } },
      { tag: 'path', attrs: { d: 'M30 44 60 58l30-14', fill: 'none', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'stroke-linejoin': 'round', 'data-tone': 'stroke' } },
      { tag: 'line', attrs: { x1: '60', y1: '58', x2: '60', y2: '86', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'data-tone': 'stroke' } },
      { tag: 'path', attrs: { d: 'M42 38 72 52', stroke: 'var(--um-primary)', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'data-tone': 'accent' } },
      { tag: 'circle', attrs: { cx: '92', cy: '24', r: '5', fill: 'var(--um-primary-100)', stroke: 'var(--um-primary)', 'stroke-width': '1.5', 'data-tone': 'accent' } },
    ],
  },
  'no-results': {
    name: 'no-results',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '58', cy: '48', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'circle', attrs: { cx: '54', cy: '44', r: '22', fill: 'var(--um-content1)', stroke: 'var(--um-primary)', 'stroke-width': '2.5', 'data-tone': 'surface' } },
      { tag: 'line', attrs: { x1: '70', y1: '60', x2: '88', y2: '78', stroke: 'var(--um-primary)', 'stroke-width': '4', 'stroke-linecap': 'round', 'data-tone': 'accent' } },
      { tag: 'line', attrs: { x1: '47', y1: '37', x2: '61', y2: '51', stroke: 'var(--um-default-400)', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'data-tone': 'stroke' } },
      { tag: 'line', attrs: { x1: '61', y1: '37', x2: '47', y2: '51', stroke: 'var(--um-default-400)', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'data-tone': 'stroke' } },
    ],
  },
  'no-data': {
    name: 'no-data',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'rect', attrs: { x: '18', y: '18', width: '84', height: '62', rx: '10', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'data-tone': 'surface' } },
      { tag: 'rect', attrs: { x: '30', y: '52', width: '12', height: '18', rx: '3', fill: 'var(--um-default-200)', 'data-tone': 'muted' } },
      { tag: 'rect', attrs: { x: '48', y: '42', width: '12', height: '28', rx: '3', fill: 'var(--um-primary-100)', stroke: 'var(--um-primary)', 'stroke-width': '1.5', 'data-tone': 'accent' } },
      { tag: 'rect', attrs: { x: '66', y: '48', width: '12', height: '22', rx: '3', fill: 'var(--um-default-200)', 'data-tone': 'muted' } },
      { tag: 'rect', attrs: { x: '84', y: '34', width: '8', height: '36', rx: '3', fill: 'var(--um-default-200)', 'data-tone': 'muted' } },
      { tag: 'line', attrs: { x1: '26', y1: '70', x2: '94', y2: '70', stroke: 'var(--um-default-400)', 'stroke-width': '2', 'stroke-linecap': 'round', 'data-tone': 'stroke' } },
    ],
  },
  'no-messages': {
    name: 'no-messages',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '48', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'rect', attrs: { x: '24', y: '28', width: '72', height: '44', rx: '10', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'data-tone': 'surface' } },
      { tag: 'path', attrs: { d: 'M46 72 38 82v-10', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'stroke-linejoin': 'round', 'data-tone': 'surface' } },
      { tag: 'circle', attrs: { cx: '46', cy: '50', r: '3.5', fill: 'var(--um-primary)', 'data-tone': 'accent' } },
      { tag: 'circle', attrs: { cx: '60', cy: '50', r: '3.5', fill: 'var(--um-primary-300)', 'data-tone': 'accent' } },
      { tag: 'circle', attrs: { cx: '74', cy: '50', r: '3.5', fill: 'var(--um-default-300)', 'data-tone': 'muted' } },
    ],
  },
  offline: {
    name: 'offline',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '48', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'path', attrs: { d: 'M34 62h50a14 14 0 0 0 2-27.8A20 20 0 0 0 47 28a16 16 0 0 0-13 34Z', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'stroke-linejoin': 'round', 'data-tone': 'surface' } },
      { tag: 'line', attrs: { x1: '36', y1: '74', x2: '84', y2: '22', stroke: 'var(--um-warning)', 'stroke-width': '3', 'stroke-linecap': 'round', 'data-tone': 'accent' } },
    ],
  },
  error: {
    name: 'error',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '48', r: '36', fill: 'var(--um-danger-50)', 'data-tone': 'muted' } },
      { tag: 'path', attrs: { d: 'M60 20 92 74H28L60 20Z', fill: 'var(--um-content1)', stroke: 'var(--um-danger)', 'stroke-width': '2.5', 'stroke-linejoin': 'round', 'data-tone': 'surface' } },
      { tag: 'line', attrs: { x1: '60', y1: '40', x2: '60', y2: '56', stroke: 'var(--um-danger)', 'stroke-width': '3', 'stroke-linecap': 'round', 'data-tone': 'accent' } },
      { tag: 'circle', attrs: { cx: '60', cy: '64', r: '2.5', fill: 'var(--um-danger)', 'data-tone': 'accent' } },
    ],
  },
  'no-access': {
    name: 'no-access',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '48', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'path', attrs: { d: 'M46 44V34a14 14 0 0 1 28 0v10', fill: 'none', stroke: 'var(--um-default-400)', 'stroke-width': '3', 'stroke-linecap': 'round', 'data-tone': 'stroke' } },
      { tag: 'rect', attrs: { x: '36', y: '44', width: '48', height: '34', rx: '8', fill: 'var(--um-content1)', stroke: 'var(--um-primary)', 'stroke-width': '2', 'data-tone': 'surface' } },
      { tag: 'circle', attrs: { cx: '60', cy: '58', r: '4', fill: 'var(--um-primary)', 'data-tone': 'accent' } },
      { tag: 'line', attrs: { x1: '60', y1: '62', x2: '60', y2: '69', stroke: 'var(--um-primary)', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'data-tone': 'accent' } },
    ],
  },
  'empty-folder': {
    name: 'empty-folder',
    viewBox: '0 0 120 96',
    shapes: [
      { tag: 'circle', attrs: { cx: '60', cy: '50', r: '36', fill: 'var(--um-default-100)', 'data-tone': 'muted' } },
      { tag: 'path', attrs: { d: 'M26 32a6 6 0 0 1 6-6h18l8 8h30a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6V32Z', fill: 'var(--um-content1)', stroke: 'var(--um-default-300)', 'stroke-width': '2', 'stroke-linejoin': 'round', 'data-tone': 'surface' } },
      { tag: 'path', attrs: { d: 'M26 42h68', stroke: 'var(--um-primary-300)', 'stroke-width': '2', 'data-tone': 'accent' } },
      { tag: 'line', attrs: { x1: '48', y1: '56', x2: '72', y2: '56', stroke: 'var(--um-default-300)', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'data-tone': 'stroke' } },
    ],
  },
}

export function isEmptyStateIllustration(value: unknown): value is EmptyStateIllustrationName {
  return typeof value === 'string' && value in illustrations
}

export function getEmptyStateIllustration(name: EmptyStateIllustrationName | string | null | undefined): EmptyStateIllustration | undefined {
  return isEmptyStateIllustration(name) ? illustrations[name] : undefined
}

/** Render a theme-colored empty-state illustration as a deterministic SVG markup string (safe for SSR). */
export function renderEmptyStateIllustrationSvg(name: EmptyStateIllustrationName): string {
  const item = illustrations[name]
  const body = item.shapes
    .map(shape => {
      const attrs = Object.entries(shape.attrs).map(([k, v]) => `${k}="${v}"`).join(' ')
      return `<${shape.tag} ${attrs}/>`
    })
    .join('')
  return `<svg xmlns="${SVG_NS}" viewBox="${item.viewBox}" fill="none" aria-hidden="true" focusable="false">${body}</svg>`
}

/** Build a real SVGElement via DOM namespaces without using `innerHTML`. */
export function createEmptyStateIllustrationElement(
  doc: Document,
  name: EmptyStateIllustrationName,
): SVGSVGElement {
  const item = illustrations[name]
  const svg = doc.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', item.viewBox)
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  for (const shape of item.shapes) {
    const node = doc.createElementNS(SVG_NS, shape.tag)
    for (const [k, v] of Object.entries(shape.attrs)) node.setAttribute(k, v)
    svg.append(node)
  }
  return svg
}
