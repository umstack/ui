export interface WatermarkOptions {
  text: string | readonly string[]
  rotate?: number
  gap?: readonly [number, number]
  offset?: readonly [number, number]
  fontSize?: number
  fontWeight?: number | string
  fontFamily?: string
  color?: string
  opacity?: number
  zIndex?: number
  fullPage?: boolean
  /** Puts the watermark back when a script removes or hides it. A deterrent only: anyone can still bypass it. */
  protect?: boolean
}

export interface WatermarkTile {
  width: number
  height: number
  lines: string[]
  isEmpty: boolean
  svg: string
  dataUrl: string
  styleVars: Record<string, string>
}

/** Escape untrusted text before embedding it inside an SVG document. */
export function escapeSvgText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const MAX_LINE_LENGTH = 120

/** An SVG image with a lone surrogate or a control character is invalid, and the browser then shows no watermark at all. */
function cleanSvgText(value: string): string {
  return value.replace(/\p{Surrogate}/gu, '\uFFFD').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
}

function limitLine(line: string): string {
  const characters = [...line]
  return characters.length > MAX_LINE_LENGTH ? `${characters.slice(0, MAX_LINE_LENGTH - 1).join('')}…` : line
}

/** A generous width estimate in font sizes, so neighboring marks do not overlap. */
function estimateWidth(line: string): number {
  let width = 0
  for (const character of line) {
    // Emoji and East Asian characters are square.
    if (character.codePointAt(0)! >= 0x1100) width += 1.1
    else width += character !== character.toLowerCase() ? 0.8 : 0.62
  }
  return width
}

/** Normalize single-line, newline-delimited, or array watermark text into non-empty lines. */
export function normalizeWatermarkLines(text: string | readonly string[] | null | undefined): string[] {
  if (text == null) return []
  const raw = typeof text === 'string' ? text.split(/\r?\n/) : [...text]
  return raw.map(line => limitLine(cleanSvgText(line).trim())).filter(Boolean)
}

function finiteNumber(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/**
 * Build a deterministic, XSS-safe staggered SVG tile for the Watermark overlay.
 * Uses CSS mask-image by default so the watermark automatically adapts to light and dark themes.
 */
export function buildWatermarkTile(options: WatermarkOptions): WatermarkTile {
  const lines = normalizeWatermarkLines(options.text)
  const fontSize = finiteNumber(options.fontSize, 14, 8, 96)
  const rotate = finiteNumber(options.rotate, -22, -180, 180)
  const gapX = finiteNumber(options.gap?.[0], 96, 16, 1000)
  const gapY = finiteNumber(options.gap?.[1], 72, 16, 1000)
  const offsetX = finiteNumber(options.offset?.[0], 0, -1000, 1000)
  const offsetY = finiteNumber(options.offset?.[1], 0, -1000, 1000)
  const opacity = finiteNumber(options.opacity, 0.14, 0, 1)
  const zIndex = Math.round(finiteNumber(options.zIndex, 10, 0, 10_000))
  const fontWeight = String(options.fontWeight ?? 500).replace(/[^a-zA-Z0-9_-]/g, '') || '500'
  const fontFamily = escapeSvgText(cleanSvgText(options.fontFamily ?? '').trim() || 'system-ui, -apple-system, sans-serif')

  if (lines.length === 0) {
    return {
      width: 0,
      height: 0,
      lines: [],
      isEmpty: true,
      svg: '',
      dataUrl: '',
      styleVars: {},
    }
  }

  const lineHeight = Math.round(fontSize * 1.4)
  const textWidth = Math.max(fontSize * 3, Math.ceil(Math.max(...lines.map(estimateWidth)) * fontSize))
  const textHeight = lines.length * lineHeight
  const radians = (rotate * Math.PI) / 180
  // Beyond a quarter turn the cosine is negative, but the text still needs its room.
  const cos = Math.abs(Math.cos(radians))
  const sin = Math.abs(Math.sin(radians))
  const rotatedWidth = Math.ceil(textWidth * cos + textHeight * sin)
  const rotatedHeight = Math.ceil(textWidth * sin + textHeight * cos)

  const cellWidth = Math.max(80, rotatedWidth + gapX)
  const cellHeight = Math.max(60, rotatedHeight + gapY)
  const width = cellWidth * 2
  const height = cellHeight * 2

  const renderGroup = (cx: number, cy: number) => {
    const startY = cy - ((lines.length - 1) * lineHeight) / 2
    const tspans = lines
      .map((line, idx) => `<tspan x="${cx}" y="${Math.round(startY + idx * lineHeight)}">${escapeSvgText(line)}</tspan>`)
      .join('')
    return `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" fill="#000" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" transform="rotate(${rotate} ${cx} ${cy})">${tspans}</text>`
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${renderGroup(Math.round(cellWidth * 0.5), Math.round(cellHeight * 0.5))}${renderGroup(Math.round(cellWidth * 1.5), Math.round(cellHeight * 1.5))}</svg>`
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

  const styleVars: Record<string, string> = {
    '--watermark-image': `url("${dataUrl}")`,
    '--watermark-size': `${width}px ${height}px`,
    '--watermark-opacity': String(opacity),
    '--watermark-z': String(zIndex),
    '--watermark-offset': `${offsetX}px ${offsetY}px`,
  }
  const color = options.color?.trim()
  // Style strings are built from these values in some adapters, so a color cannot end the declaration.
  if (color && !/[;{}]/.test(color)) styleVars['--watermark-color'] = color

  return { width, height, lines, isEmpty: false, svg, dataUrl, styleVars }
}

const OVERLAY_CLASS = 'watermark-overlay'
const MAX_RESTORES = 10
const RESTORE_WINDOW_MS = 1000

function hasStyles(overlay: HTMLElement, styles: Record<string, string>): boolean {
  const entries = Object.entries(styles)
  return overlay.style.length === entries.length
    && entries.every(([name, value]) => overlay.style.getPropertyValue(name).trim() === value)
}

/**
 * Puts a watermark overlay back when a script removes, hides, or restyles it. Repairs the same element that the
 * framework rendered, so the framework never has to know. This is a deterrent, not a security feature: whoever controls
 * the page can stop this observer or read the content below. Returns the cleanup function.
 */
export function observeWatermarkProtection(
  host: HTMLElement,
  getOverlay: () => HTMLElement | null | undefined,
  getStyles: () => Record<string, string>,
): () => void {
  if (typeof MutationObserver === 'undefined') return () => {}
  let restores = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const check = () => {
    const overlay = getOverlay()
    if (!overlay) return
    const styles = getStyles()
    const attached = overlay.parentNode === host
    const intact = overlay.className === OVERLAY_CLASS && !overlay.hidden
      && overlay.getAttribute('aria-hidden') === 'true' && hasStyles(overlay, styles)
    if (attached && intact) return
    // Another script that removes the overlay every time must not freeze the page.
    if (restores === MAX_RESTORES) return
    restores += 1
    timer ??= setTimeout(() => {
      timer = undefined
      restores = 0
      check()
    }, RESTORE_WINDOW_MS)

    if (!attached) host.append(overlay)
    if (!intact) {
      overlay.className = OVERLAY_CLASS
      overlay.hidden = false
      overlay.setAttribute('aria-hidden', 'true')
      overlay.removeAttribute('style')
      for (const [name, value] of Object.entries(styles)) overlay.style.setProperty(name, value)
    }
    // The repair itself is not a new change.
    observer.takeRecords()
  }

  const observer = new MutationObserver(check)
  observer.observe(host, { childList: true })
  const overlay = getOverlay()
  if (overlay) observer.observe(overlay, { attributes: true, attributeFilter: ['style', 'class', 'hidden', 'aria-hidden'] })
  return () => {
    observer.disconnect()
    clearTimeout(timer)
  }
}
