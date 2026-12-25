import type { ChartTable } from './chart.js'

export interface ChartCsvOptions {
  /** Field separator. Defaults to `,`. */
  delimiter?: string
  /** Prepend a UTF-8 BOM (`\uFEFF`) so spreadsheet apps open Unicode/Ukrainian text cleanly. Defaults to `true`. */
  includeBom?: boolean
  /** Prefix spreadsheet formula triggers (`=`, `+`, `@`, or non-numeric `-`) with `'`. Defaults to `true`. */
  neutralizeFormulas?: boolean
}

export interface ChartSvgExportOptions {
  /** Override exported width in pixels. Defaults to the SVG's width/viewBox width. */
  width?: number
  /** Override exported height in pixels. Defaults to the SVG's height/viewBox height. */
  height?: number
  /** Background color behind the drawing. Defaults to computed `--chart-surface` or white/transparent. */
  background?: string
  /** Accessible `<title>` embedded inside the exported SVG. */
  title?: string
}

export interface ChartPngExportOptions extends ChartSvgExportOptions {
  /** Pixel density multiplier for sharp PNG output. Defaults to `2`. */
  scale?: number
}

const NUMERIC_CELL = /^[-−]?\d[\d\s.,\u00a0]*%?$/

function formatCsvCell(raw: string, delimiter: string, neutralizeFormulas: boolean): string {
  let value = String(raw ?? '')
  if (neutralizeFormulas && value.length > 0) {
    const first = value[0]!
    const isFormula = first === '=' || first === '+' || first === '@' || first === '\t' || first === '\r'
      || (first === '-' && !NUMERIC_CELL.test(value.trim()))
    if (isFormula) value = `'${value}`
  }
  const needsQuotes = value.includes(delimiter) || value.includes('"') || value.includes('\n') || value.includes('\r')
  return needsQuotes ? `"${value.replaceAll('"', '""')}"` : value
}

/** Convert any `ChartTable` into RFC 4180 CSV text. */
export function chartTableToCsv(table: ChartTable, options: ChartCsvOptions = {}): string {
  const delimiter = options.delimiter ?? ','
  const includeBom = options.includeBom ?? true
  const neutralizeFormulas = options.neutralizeFormulas ?? true
  const line = (cells: readonly string[]) => cells.map(cell => formatCsvCell(cell, delimiter, neutralizeFormulas)).join(delimiter)
  const lines = [
    line(table.columns),
    ...table.rows.map(({ header, cells }) => line([header, ...cells])),
  ]
  const body = lines.join('\r\n')
  return includeBom ? `\uFEFF${body}` : body
}

/** Turn a chart title (English, Ukrainian, or other Unicode) into a safe download filename. */
export function sanitizeExportFilename(label: string, extension: string): string {
  const ext = extension.replace(/^\.+/, '').toLowerCase() || 'txt'
  const stem = label
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${stem || 'chart'}.${ext}`
}

const INLINED_STYLE_PROPERTIES = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-opacity',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'font-variant-numeric',
  'text-anchor',
  'dominant-baseline',
] as const

function svgDimensions(svg: SVGSVGElement, options: ChartSvgExportOptions): { width: number; height: number } {
  const viewBox = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number) ?? []
  const vbWidth = viewBox.length === 4 && Number.isFinite(viewBox[2]) && viewBox[2]! > 0 ? viewBox[2]! : 640
  const vbHeight = viewBox.length === 4 && Number.isFinite(viewBox[3]) && viewBox[3]! > 0 ? viewBox[3]! : 280
  const attrWidth = Number(svg.getAttribute('width'))
  const attrHeight = Number(svg.getAttribute('height'))
  const width = options.width && Number.isFinite(options.width) && options.width > 0
    ? options.width
    : Number.isFinite(attrWidth) && attrWidth > 0 ? attrWidth : vbWidth
  const height = options.height && Number.isFinite(options.height) && options.height > 0
    ? options.height
    : Number.isFinite(attrHeight) && attrHeight > 0 ? attrHeight : vbHeight
  return { width: Math.round(width), height: Math.round(height) }
}

function inlineComputedStyles(sourceRoot: SVGSVGElement, clonedRoot: SVGSVGElement) {
  const win = sourceRoot.ownerDocument?.defaultView
  if (!win || typeof win.getComputedStyle !== 'function') return
  const sourceNodes = [sourceRoot, ...sourceRoot.querySelectorAll('*')]
  const clonedNodes = [clonedRoot, ...clonedRoot.querySelectorAll('*')]
  const length = Math.min(sourceNodes.length, clonedNodes.length)
  for (let index = 0; index < length; index++) {
    const source = sourceNodes[index]!
    const target = clonedNodes[index]!
    const computed = win.getComputedStyle(source)
    const declarations: string[] = []
    for (const property of INLINED_STYLE_PROPERTIES) {
      const value = computed.getPropertyValue(property).trim()
      if (!value || value === 'none' && (property === 'stroke-dasharray' || property === 'font-variant-numeric')) continue
      declarations.push(`${property}:${value}`)
    }
    if (declarations.length > 0) {
      const existing = target.getAttribute('style')
      target.setAttribute('style', existing ? `${existing};${declarations.join(';')}` : declarations.join(';'))
    }
  }
}

function resolveSurfaceBackground(svg: SVGSVGElement, explicit?: string): string | undefined {
  if (explicit) return explicit
  const win = svg.ownerDocument?.defaultView
  if (!win || typeof win.getComputedStyle !== 'function') return undefined
  const figure = svg.closest('.chart') ?? svg
  const surface = win.getComputedStyle(figure).getPropertyValue('--chart-surface').trim()
  if (surface) return surface
  const bg = win.getComputedStyle(figure).backgroundColor?.trim()
  if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return bg
  return undefined
}

/**
 * Serialize a rendered `<svg>` chart as standalone SVG markup with computed styles inlined
 * so it displays cleanly outside the page.
 */
export function serializeChartSvg(svg: SVGSVGElement, options: ChartSvgExportOptions = {}): string {
  const doc = svg.ownerDocument
  const clone = svg.cloneNode(true) as SVGSVGElement
  const { width, height } = svgDimensions(svg, options)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${width} ${height}`)

  inlineComputedStyles(svg, clone)

  const background = resolveSurfaceBackground(svg, options.background)
  if (background) {
    const rect = doc.createElementNS('http://www.w3.org/2000/svg', 'rect')
    rect.setAttribute('width', '100%')
    rect.setAttribute('height', '100%')
    rect.setAttribute('fill', background)
    clone.insertBefore(rect, clone.firstChild)
  }

  const titleText = options.title ?? svg.getAttribute('aria-label') ?? ''
  if (titleText) {
    const title = doc.createElementNS('http://www.w3.org/2000/svg', 'title')
    title.textContent = titleText
    clone.insertBefore(title, clone.firstChild)
  }

  if (typeof XMLSerializer !== 'undefined') return new XMLSerializer().serializeToString(clone)
  return clone.outerHTML
}

/** Rasterize standalone SVG markup to a PNG `Blob` using an offscreen `<canvas>`. */
export function svgToPngBlob(
  svgMarkup: string,
  width: number,
  height: number,
  options: { scale?: number; doc?: Document } = {},
): Promise<Blob> {
  const doc = options.doc ?? (typeof document !== 'undefined' ? document : undefined)
  const scale = options.scale && Number.isFinite(options.scale) && options.scale > 0 ? options.scale : 2
  if (!doc || typeof Image === 'undefined') {
    return Promise.reject(new Error('PNG export requires a browser document with Image and Canvas support'))
  }
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
  const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
    ? URL.createObjectURL(svgBlob)
    : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`
  const shouldRevoke = url.startsWith('blob:')

  return new Promise<Blob>((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = doc.createElement('canvas')
        canvas.width = Math.max(1, Math.round(width * scale))
        canvas.height = Math.max(1, Math.round(height * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('Could not obtain a 2D canvas context for PNG export'))
          return
        }
        context.scale(scale, scale)
        context.drawImage(image, 0, 0, width, height)
        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob(blob => {
            if (blob) resolve(blob)
            else reject(new Error('Canvas failed to encode PNG'))
          }, 'image/png')
        } else {
          reject(new Error('Canvas toBlob is unavailable'))
        }
      } finally {
        if (shouldRevoke) URL.revokeObjectURL(url)
      }
    }
    image.onerror = () => {
      if (shouldRevoke) URL.revokeObjectURL(url)
      reject(new Error('Failed to load serialized SVG into image for PNG export'))
    }
    image.src = url
  })
}

/** Trigger a browser file download for a `Blob` and revoke its object URL afterward. */
export function triggerBlobDownload(blob: Blob, filename: string, doc?: Document): boolean {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined)
  if (!targetDoc || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false
  const url = URL.createObjectURL(blob)
  const link = targetDoc.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  targetDoc.body?.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return true
}

/** Export a chart's data table as a `.csv` download. */
export function downloadChartCsv(
  table: ChartTable,
  filename?: string,
  options?: ChartCsvOptions,
  doc?: Document,
): { csv: string; filename: string; downloaded: boolean } {
  const csv = chartTableToCsv(table, options)
  const name = filename ?? sanitizeExportFilename(table.caption, 'csv')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  return { csv, filename: name, downloaded: triggerBlobDownload(blob, name, doc) }
}

/** Export a rendered `<svg>` chart as a `.svg` download. */
export function downloadChartSvg(
  svg: SVGSVGElement,
  filename?: string,
  options?: ChartSvgExportOptions,
): { svg: string; filename: string; downloaded: boolean } {
  const markup = serializeChartSvg(svg, options)
  const label = options?.title ?? svg.getAttribute('aria-label')?.split('.')[0] ?? 'chart'
  const name = filename ?? sanitizeExportFilename(label, 'svg')
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' })
  return { svg: markup, filename: name, downloaded: triggerBlobDownload(blob, name, svg.ownerDocument) }
}

/** Export a rendered `<svg>` chart as a `.png` download. */
export async function downloadChartPng(
  svg: SVGSVGElement,
  filename?: string,
  options: ChartPngExportOptions = {},
): Promise<{ filename: string; downloaded: boolean; blob: Blob }> {
  const markup = serializeChartSvg(svg, options)
  const { width, height } = svgDimensions(svg, options)
  const blob = await svgToPngBlob(markup, width, height, { scale: options.scale, doc: svg.ownerDocument })
  const label = options.title ?? svg.getAttribute('aria-label')?.split('.')[0] ?? 'chart'
  const name = filename ?? sanitizeExportFilename(label, 'png')
  return { filename: name, downloaded: triggerBlobDownload(blob, name, svg.ownerDocument), blob }
}
