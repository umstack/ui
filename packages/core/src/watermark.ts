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

/** Normalize single-line, newline-delimited, or array watermark text into non-empty lines. */
export function normalizeWatermarkLines(text: string | readonly string[] | null | undefined): string[] {
  if (text == null) return []
  const raw = typeof text === 'string' ? text.split(/\r?\n/) : [...text]
  return raw.map(line => line.trim()).filter(Boolean)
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
  const fontFamily = escapeSvgText(options.fontFamily?.trim() || 'system-ui, -apple-system, sans-serif')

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

  const maxChars = Math.max(...lines.map(line => line.length))
  const lineHeight = Math.round(fontSize * 1.4)
  const textWidth = Math.max(fontSize * 3, Math.ceil(maxChars * fontSize * 0.65))
  const textHeight = lines.length * lineHeight
  const radians = (Math.abs(rotate) * Math.PI) / 180
  const rotatedWidth = Math.ceil(textWidth * Math.cos(radians) + textHeight * Math.sin(radians))
  const rotatedHeight = Math.ceil(textWidth * Math.sin(radians) + textHeight * Math.cos(radians))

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
  if (options.color?.trim()) {
    styleVars['--watermark-color'] = options.color.trim()
  }

  return { width, height, lines, isEmpty: false, svg, dataUrl, styleVars }
}

/**
 * Observe a watermark overlay and restore it if a script removes or hides it while `protect` is enabled.
 * Always call the returned cleanup function on unmount.
 */
export function observeWatermarkProtection(
  host: HTMLElement,
  getOverlay: () => HTMLElement | null,
  restore: () => void,
): () => void {
  if (typeof MutationObserver === 'undefined') return () => {}
  let restoring = false
  const runRestore = () => {
    if (restoring) return
    restoring = true
    try {
      restore()
    } finally {
      restoring = false
    }
  }
  const observer = new MutationObserver(records => {
    const overlay = getOverlay()
    if (!overlay || !host.contains(overlay)) {
      runRestore()
      return
    }
    for (const record of records) {
      if (record.target === overlay && record.type === 'attributes') {
        runRestore()
        return
      }
    }
  })
  observer.observe(host, { childList: true })
  const overlay = getOverlay()
  if (overlay) {
    observer.observe(overlay, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] })
  }
  return () => observer.disconnect()
}
