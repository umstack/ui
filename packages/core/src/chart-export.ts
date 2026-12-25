import { textWidth } from './chart.js'
import type { ChartTable } from './chart.js'

/** A cell of raw data. Numbers stay numbers in the file; missing values become an empty cell. */
export type ChartCsvValue = string | number | null | undefined

/** Raw numbers and names behind a chart. A `ChartTable` holds the same data as text for people to read. */
export interface ChartCsvData {
  columns: readonly string[]
  rows: readonly (readonly ChartCsvValue[])[]
}

export interface ChartCsvOptions {
  /**
   * Locale of the spreadsheet that opens the file. Where decimals are written with a comma, such as in Ukrainian,
   * spreadsheets expect `;` between the cells. Defaults to `en-US`: `,` between the cells and a decimal point.
   */
  locale?: string
  /** Field separator. Follows `locale` by default. */
  delimiter?: string
  /** Decimal separator of numbers. Follows `locale` by default. */
  decimalSeparator?: '.' | ','
  /** Prepend a UTF-8 BOM (`\uFEFF`) so spreadsheet apps open Unicode/Ukrainian text cleanly. Defaults to `true`. */
  includeBom?: boolean
  /** Prefix text that a spreadsheet would run as a formula with `'`. Numbers never need it. Defaults to `true`. */
  neutralizeFormulas?: boolean
}

export interface ChartSvgExportOptions {
  /** Exported width in pixels. Defaults to the width of the drawing; the height keeps the proportions. */
  width?: number
  /** Exported height in pixels. */
  height?: number
  /** Background color behind the drawing. Defaults to the chart's surface color in the current theme. */
  background?: string
  /** Accessible `<title>` embedded inside the exported SVG. */
  title?: string
  /** Leave out the visible title and the legend, which are part of the picture by default. */
  drawingOnly?: boolean
}

export interface ChartPngExportOptions extends ChartSvgExportOptions {
  /** Pixel density multiplier for sharp PNG output. Defaults to `2`. */
  scale?: number
}

// ── CSV ────────────────────────────────────────────────────

/** Formula triggers of Excel, LibreOffice, and Google Sheets, with leading space or control characters and full-width forms. */
const FORMULA = /^[\s\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/
/** A number that was formatted for people. It holds no operator, so a leading minus is safe. */
const FORMATTED_NUMBER = /^-\d[\d\s.,]*%?$/

/**
 * Prefix everything that can start a formula. A spreadsheet with another list separator splits the text of a cell
 * again, also between quotes, so a formula behind such a separator counts as well.
 */
function neutralizeFormula(text: string, delimiter: string): string {
  const inner = text.replace(/([,;\t\r\n])((?:(?![\t\r\n])[\s"\u0000-\u001f])*)(?=[=+\-@＝＋－＠])/g, (match, separator: string, gap: string, index: number) => {
    const rest = /^[^;\t\r\n"]*/.exec(text.slice(index + match.length))![0]
    return separator === delimiter || FORMATTED_NUMBER.test(rest) ? match : `${separator}${gap}'`
  })
  return FORMULA.test(text) && !FORMATTED_NUMBER.test(text) ? `'${inner}` : inner
}

/** Convert raw chart data, or the formatted table of a chart, into RFC 4180 CSV text. */
export function chartTableToCsv(table: ChartCsvData | ChartTable, options: ChartCsvOptions = {}): string {
  const decimal = options.decimalSeparator
    ?? (new Intl.NumberFormat(options.locale || 'en-US').formatToParts(1.5).find(({ type }) => type === 'decimal')?.value === ',' ? ',' : '.')
  const delimiter = options.delimiter ?? (decimal === ',' ? ';' : ',')
  const neutralize = options.neutralizeFormulas ?? true
  const cell = (raw: ChartCsvValue) => {
    if (raw === null || raw === undefined) return ''
    let value: string
    if (typeof raw === 'number') {
      // Fifteen digits drop the noise of binary fractions, such as 0.30000000000000004.
      value = Number.isFinite(raw) ? String(Number(raw.toPrecision(15))).replace('.', decimal) : ''
    } else {
      value = neutralize ? neutralizeFormula(raw, delimiter) : raw
    }
    return value.includes(delimiter) || /["\r\n\t]/.test(value)
      ? `"${value.replaceAll('"', '""')}"`
      : value
  }
  const line = (cells: readonly ChartCsvValue[]) => cells.map(cell).join(delimiter)
  const rows = table.rows.map(row => ('cells' in row ? [row.header, ...row.cells] : row))
  return `${options.includeBom === false ? '' : '\uFEFF'}${[table.columns, ...rows].map(line).join('\r\n')}`
}

/** Turn a chart title (English, Ukrainian, or other Unicode) into a safe download filename. */
export function sanitizeExportFilename(label: string, extension: string): string {
  const ext = extension.replace(/^\.+/, '').toLowerCase() || 'txt'
  const stem = [...label
    // Letters such as "ї" can arrive as two characters, which would split the word.
    .normalize('NFC')
    .toLowerCase()
    .replace(/(?<=\p{L})['’ʼ`](?=\p{L})/gu, '’')
    .replace(/[^\p{L}\p{M}\p{N}’]+/gu, '-')]
    .slice(0, 80)
    .join('')
    .replace(/^[-’]+|[-’]+$/g, '')
  return `${stem || 'chart'}.${ext}`
}

// ── Picture ────────────────────────────────────────────────

const SVG = 'http://www.w3.org/2000/svg'
/** Styles that SVG also takes as attributes. A strict Content Security Policy blocks `style` attributes. */
const PICTURE_ATTRIBUTES = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-opacity',
  'opacity',
  // Without it the outline of a marker or a tile name covers its fill.
  'paint-order',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'text-anchor',
  'dominant-baseline',
] as const

const positive = (value: number | null | undefined) => (value && Number.isFinite(value) && value > 0 ? value : undefined)

/** Colors such as `oklch()` work in browsers only; office and drawing programs need plain RGB. */
function plainColors(doc: Document) {
  const known = new Map<string, string>()
  let context: CanvasRenderingContext2D | null | undefined
  return (color: string) => {
    if (!/^(?:oklch|oklab|lch|lab|hsla?|hwb|color|color-mix)\(/.test(color)) return color
    const cached = known.get(color)
    if (cached !== undefined) return cached
    let plain = color
    if (context === undefined) {
      const canvas = doc.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      context = canvas.getContext('2d', { willReadFrequently: true })
    }
    if (context && typeof context.getImageData === 'function') {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data
      plain = alpha === 255 ? `rgb(${red}, ${green}, ${blue})` : `rgba(${red}, ${green}, ${blue}, ${Math.round((alpha! / 255) * 1000) / 1000})`
    }
    known.set(color, plain)
    return plain
  }
}

function cloneWithStyles(source: Element, color: (value: string) => string): Element {
  const clone = source.cloneNode(true) as Element
  const win = source.ownerDocument.defaultView
  if (!win) return clone
  const targets = [clone, ...clone.querySelectorAll('*')]
  ;[source, ...source.querySelectorAll('*')].forEach((element, index) => {
    const computed = win.getComputedStyle(element)
    const target = targets[index]!
    for (const property of PICTURE_ATTRIBUTES) {
      const value = computed.getPropertyValue(property).trim()
      if (value) target.setAttribute(property, property === 'fill' || property === 'stroke' ? color(value) : value)
      // The own style of the element would win over the attribute.
      if (element.hasAttribute('style')) (target as SVGElement).style.removeProperty(property)
    }
    if (!target.getAttribute('style')) target.removeAttribute('style')
  })
  return clone
}

function surfaceColor(svg: SVGSVGElement, explicit?: string): string | undefined {
  if (explicit) return explicit
  const computed = svg.ownerDocument.defaultView?.getComputedStyle(svg.closest('.chart') ?? svg)
  const surface = computed?.getPropertyValue('--chart-surface').trim()
  if (surface) return surface
  const background = computed?.backgroundColor.trim()
  return background && background !== 'transparent' && background !== 'rgba(0, 0, 0, 0)' ? background : undefined
}

const TITLE_SIZE = 14
const LEGEND_SIZE = 12
const PADDING = 12

function wrapWords(text: string, width: number, size: number): string[] {
  const lines: string[] = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word
    if (lines.length && textWidth(joined) * (size / LEGEND_SIZE) <= width) lines[lines.length - 1] = joined
    else lines.push(word)
  }
  return lines
}

/** Standalone picture: the title, the drawing, and the legend, which are separate elements on the page. */
function chartPicture(svg: SVGSVGElement, options: ChartSvgExportOptions) {
  const doc = svg.ownerDocument
  const color = plainColors(doc)
  const create = (tag: string, attributes: Record<string, string | number>, text?: string) => {
    const element = doc.createElementNS(SVG, tag)
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
    if (text !== undefined) element.textContent = text
    return element
  }
  const viewBox = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number) ?? []
  const drawingWidth = Math.round(positive(Number(svg.getAttribute('width'))) ?? positive(viewBox[2]) ?? 640)
  const drawingHeight = Math.round(positive(Number(svg.getAttribute('height'))) ?? positive(viewBox[3]) ?? 280)

  const figure = options.drawingOnly ? null : svg.closest('.chart')
  const textElement = (source: Element, text: string, x: number, y: number, size: number) => {
    const computed = doc.defaultView?.getComputedStyle(source)
    return create('text', {
      x, y, 'font-size': size,
      fill: color(computed?.color || '#000000'),
      'font-family': computed?.fontFamily || 'sans-serif',
      'font-weight': computed?.fontWeight || 'normal',
    }, text)
  }
  const parts: Element[] = []

  let top = 0
  const title = figure?.querySelector('.chart-title')
  if (title?.textContent?.trim()) {
    top = PADDING
    for (const line of wrapWords(title.textContent, drawingWidth - PADDING * 2, TITLE_SIZE)) {
      top += TITLE_SIZE
      parts.push(textElement(title, line, PADDING, top, TITLE_SIZE))
      top += 4
    }
    top += 4
  }

  const drawing = cloneWithStyles(svg, color)
  for (const name of ['aria-hidden', 'aria-label', 'role', 'class']) drawing.removeAttribute(name)
  for (const [name, value] of Object.entries({ x: 0, y: top, width: drawingWidth, height: drawingHeight })) drawing.setAttribute(name, String(value))
  if (!drawing.getAttribute('viewBox')) drawing.setAttribute('viewBox', `0 0 ${drawingWidth} ${drawingHeight}`)
  parts.push(drawing)

  let bottom = top + drawingHeight
  const items = [...(figure?.querySelectorAll('.chart-legend-item') ?? [])]
  if (items.length) {
    let x = PADDING
    let y = bottom + PADDING
    for (const item of items) {
      const text = ['.chart-legend-label', '.chart-legend-value']
        .map(selector => item.querySelector(selector)?.textContent?.trim()).filter(Boolean).join(' ')
      const width = 22 + textWidth(text)
      if (x > PADDING && x + width > drawingWidth - PADDING) { x = PADDING; y += 22 }
      const key = item.querySelector('.chart-key')
      if (key) {
        const symbol = cloneWithStyles(key, color)
        symbol.removeAttribute('class')
        for (const [name, value] of Object.entries({ x, y, width: 16, height: 16 })) symbol.setAttribute(name, String(value))
        parts.push(symbol)
      }
      parts.push(textElement(item.querySelector('.chart-legend-label') ?? item, text, x + 22, y + LEGEND_SIZE, LEGEND_SIZE))
      x += width + 16
    }
    bottom = y + 16 + PADDING
  }

  const ratio = bottom / drawingWidth
  const width = Math.round(positive(options.width) ?? (positive(options.height) ? options.height! / ratio : drawingWidth))
  const height = Math.round(positive(options.height) ?? width * ratio)
  const root = create('svg', { width, height, viewBox: `0 0 ${drawingWidth} ${bottom}` })
  const name = options.title ?? title?.textContent?.trim() ?? svg.getAttribute('aria-label')
  if (name) root.append(create('title', {}, name))
  const background = surfaceColor(svg, options.background)
  if (background) root.append(create('rect', { width: drawingWidth, height: bottom, fill: color(background) }))
  root.append(...parts)
  return { markup: new XMLSerializer().serializeToString(root), width, height }
}

/**
 * Serialize a rendered `<svg>` chart as standalone SVG markup. The styles of the current theme are written into it,
 * and the title and legend of the surrounding `.chart` become part of the picture. Fonts are named, not embedded.
 */
export function serializeChartSvg(svg: SVGSVGElement, options: ChartSvgExportOptions = {}): string {
  return chartPicture(svg, options).markup
}

/** Rasterize standalone SVG markup to a PNG `Blob` using an offscreen `<canvas>`. Rejects when the browser cannot. */
export async function svgToPngBlob(
  svgMarkup: string,
  width: number,
  height: number,
  options: { scale?: number; doc?: Document } = {},
): Promise<Blob> {
  const doc = options.doc ?? (typeof document !== 'undefined' ? document : undefined)
  const scale = positive(options.scale) ?? 2
  if (!doc || typeof Image === 'undefined') throw new Error('PNG export requires a browser document with Image and Canvas support')
  const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
    ? URL.createObjectURL(new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' }))
    : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Failed to load serialized SVG into image for PNG export'))
      image.src = url
    })
    // Drawing stays outside `onload`: an error thrown there would leave the promise waiting forever.
    const canvas = doc.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not obtain a 2D canvas context for PNG export')
    context.scale(scale, scale)
    context.drawImage(image, 0, 0, width, height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Canvas failed to encode PNG'))), 'image/png')
    })
  } finally {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url)
  }
}

// ── Downloads ──────────────────────────────────────────────

/** Browsers read the blob after the click, so its address must outlive the click. */
const REVOKE_DELAY = 10_000

/** Trigger a browser file download for a `Blob`. Returns `false` when the environment cannot download. */
export function triggerBlobDownload(blob: Blob, filename: string, doc?: Document): boolean {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined)
  if (!targetDoc || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false
  const url = URL.createObjectURL(blob)
  const link = targetDoc.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  targetDoc.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY)
  return true
}

const pictureName = (svg: SVGSVGElement, options: ChartSvgExportOptions | undefined, extension: string) => sanitizeExportFilename(
  options?.title ?? svg.closest('.chart')?.querySelector('.chart-title')?.textContent ?? svg.getAttribute('aria-label')?.split('.')[0] ?? 'chart',
  extension,
)

/** Export raw chart data, or the formatted table of a chart, as a `.csv` download. */
export function downloadChartCsv(
  table: ChartCsvData | ChartTable,
  filename?: string,
  options?: ChartCsvOptions,
  doc?: Document,
): { csv: string; filename: string; downloaded: boolean } {
  const csv = chartTableToCsv(table, options)
  const name = filename ?? sanitizeExportFilename('caption' in table ? table.caption : 'chart', 'csv')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  return { csv, filename: name, downloaded: triggerBlobDownload(blob, name, doc) }
}

/** Export a rendered `<svg>` chart as a `.svg` download. */
export function downloadChartSvg(
  svg: SVGSVGElement,
  filename?: string,
  options?: ChartSvgExportOptions,
): { svg: string; filename: string; downloaded: boolean } {
  const { markup } = chartPicture(svg, options ?? {})
  const name = filename ?? pictureName(svg, options, 'svg')
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' })
  return { svg: markup, filename: name, downloaded: triggerBlobDownload(blob, name, svg.ownerDocument) }
}

/** Export a rendered `<svg>` chart as a `.png` download. Rejects when the browser cannot make the picture. */
export async function downloadChartPng(
  svg: SVGSVGElement,
  filename?: string,
  options: ChartPngExportOptions = {},
): Promise<{ filename: string; downloaded: boolean; blob: Blob }> {
  const { markup, width, height } = chartPicture(svg, options)
  const blob = await svgToPngBlob(markup, width, height, { scale: options.scale, doc: svg.ownerDocument })
  const name = filename ?? pictureName(svg, options, 'png')
  return { filename: name, downloaded: triggerBlobDownload(blob, name, svg.ownerDocument), blob }
}
