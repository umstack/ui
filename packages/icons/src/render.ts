import type { IconDefinition, IconRenderOptions } from './types.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

function formatSize(size: number | string | undefined): string {
  if (size === undefined) return '1em'
  return typeof size === 'number' ? `${size}` : size
}

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/** Compute standard SVG attributes for rendering an icon in any framework. */
export function iconSvgAttributes(
  icon: IconDefinition,
  options: IconRenderOptions = {},
): Record<string, string> {
  const size = formatSize(options.size)
  const strokeWidth = String(options.strokeWidth ?? icon.strokeWidth ?? 2)
  const classes: string[] = []
  if (icon.rtlMirror && options.mirrorRtl !== false) classes.push('um-mirror-rtl')
  if (options.className) classes.push(options.className)

  const attrs: Record<string, string> = {
    viewBox: icon.viewBox,
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    focusable: 'false',
  }
  if (classes.length) attrs.class = classes.join(' ')
  if (options.label) {
    attrs.role = 'img'
    attrs['aria-label'] = options.label
  } else {
    attrs['aria-hidden'] = 'true'
  }
  return attrs
}

/** Convert standard SVG attributes to React camelCase prop names. */
export function iconReactAttributes(
  icon: IconDefinition,
  options: IconRenderOptions = {},
): Record<string, string> {
  const raw = iconSvgAttributes(icon, options)
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key === 'class') out.className = value
    else if (key.startsWith('aria-') || key.startsWith('data-')) out[key] = value
    else out[key.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase())] = value
  }
  return out
}

/** Render an icon as a deterministic, SSR-safe `<svg>` markup string. */
export function renderIconSvg(icon: IconDefinition, options: IconRenderOptions = {}): string {
  const attrs = iconSvgAttributes(icon, options)
  const attrStr = Object.entries(attrs)
    .map(([key, value]) => `${key}="${escapeAttr(value)}"`)
    .join(' ')
  const children = icon.nodes
    .map(node => {
      const nodeAttrs = Object.entries(node.attrs)
        .map(([key, value]) => `${key}="${escapeAttr(value)}"`)
        .join(' ')
      return `<${node.tag} ${nodeAttrs}/>`
    })
    .join('')
  return `<svg xmlns="${SVG_NS}" ${attrStr}>${children}</svg>`
}

/** Create a real namespaced `SVGSVGElement` in the browser without `innerHTML`. */
export function createIconElement(
  icon: IconDefinition,
  options: IconRenderOptions = {},
  doc: Document = document,
): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg')
  for (const [key, value] of Object.entries(iconSvgAttributes(icon, options))) {
    svg.setAttribute(key, value)
  }
  for (const node of icon.nodes) {
    const child = doc.createElementNS(SVG_NS, node.tag)
    for (const [key, value] of Object.entries(node.attrs)) child.setAttribute(key, value)
    svg.append(child)
  }
  return svg
}
