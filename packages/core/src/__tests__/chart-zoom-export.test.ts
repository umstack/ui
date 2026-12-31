import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChartTable } from '../chart.js'
import {
  chartTableToCsv,
  downloadChartCsv,
  downloadChartPng,
  downloadChartSvg,
  sanitizeExportFilename,
  serializeChartSvg,
  svgToPngBlob,
} from '../chart-export.js'
import {
  ChartZoomController,
  clampZoomViewport,
  initialZoomViewport,
  isZoomed,
  panZoomViewport,
  resetZoomViewport,
  viewBoxForZoom,
  zoomAround,
  zoomByStep,
  zoomPercent,
  zoomVisibleDomain,
  zoomVisibleYDomain,
} from '../chart-zoom.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('chart-zoom math', () => {
  it('clamps scales and pan offsets inside valid bounds and handles non-finite inputs', () => {
    expect(clampZoomViewport({ x: -2, y: 5, scaleX: 0.2, scaleY: 99 }, 1, 8)).toEqual({
      x: 0, y: 0.875, scaleX: 1, scaleY: 8,
    })
    expect(clampZoomViewport({ x: NaN, y: Infinity, scaleX: NaN, scaleY: -Infinity })).toEqual(initialZoomViewport)
  })

  it('keeps the focal point stationary while zooming around a cursor anchor', () => {
    const zoomed = zoomAround(initialZoomViewport, 2, 0.25, 0.75)
    expect(zoomed.scaleX).toBe(2)
    expect(zoomed.scaleY).toBe(2)
    // World coordinate under anchor (0.25, 0.75) must remain (0.25, 0.75).
    expect(zoomed.x + 0.25 / zoomed.scaleX).toBeCloseTo(0.25, 5)
    expect(zoomed.y + 0.75 / zoomed.scaleY).toBeCloseTo(0.75, 5)

    // Zooming on X axis only keeps Y untouched.
    const xOnly = zoomAround(initialZoomViewport, 4, 0.5, 0.5, { axis: 'x' })
    expect(xOnly).toEqual({ x: 0.375, y: 0, scaleX: 4, scaleY: 1 })
    expect(isZoomed(xOnly)).toBe(true)
    expect(zoomPercent(xOnly)).toBe(400)
  })

  it('pans proportionally to visible span and maps horizontal and vertical domains', () => {
    const zoomed = zoomByStep(initialZoomViewport, 'in', { step: 2 })
    expect(zoomed).toEqual({ x: 0.25, y: 0.25, scaleX: 2, scaleY: 2 })
    const panned = panZoomViewport(zoomed, 0.5, -0.5)
    expect(panned).toEqual({ x: 0.5, y: 0, scaleX: 2, scaleY: 2 })
    expect(zoomVisibleDomain(0, 100, panned.x, panned.scaleX)).toEqual([50, 100])
    expect(zoomVisibleYDomain(0, 100, panned.y, panned.scaleY)).toEqual([50, 100])
    expect(viewBoxForZoom(400, 200, panned)).toEqual({ x: 200, y: 0, width: 200, height: 100, viewBox: '200 0 200 100' })
    expect(resetZoomViewport()).toEqual(initialZoomViewport)
  })
})

describe('ChartZoomController', () => {
  const createHost = () => {
    const host = document.createElement('div')
    host.tabIndex = 0
    host.getBoundingClientRect = () => new DOMRect(100, 50, 400, 200)
    document.body.append(host)
    return host
  }

  it('handles wheel zoom with Ctrl, drag pan, and keyboard shortcuts, and leaves a plain wheel to the page', () => {
    const host = createHost()
    const states: ReturnType<ChartZoomController['getViewport']>[] = []
    const controller = new ChartZoomController(host, next => states.push(next))

    // A plain wheel belongs to the page in both directions.
    for (const deltaY of [120, -120]) {
      const scroll = new WheelEvent('wheel', { deltaY, clientX: 300, clientY: 150, cancelable: true })
      host.dispatchEvent(scroll)
      expect(scroll.defaultPrevented).toBe(false)
    }
    expect(states).toHaveLength(0)

    // Ctrl with the wheel zooms, and the point under the pointer stays where it is.
    const zoomIn = new WheelEvent('wheel', { deltaY: -40, ctrlKey: true, clientX: 200, clientY: 100, cancelable: true })
    host.dispatchEvent(zoomIn)
    expect(zoomIn.defaultPrevented).toBe(true)
    const zoomed = controller.getViewport()
    expect(isZoomed(zoomed)).toBe(true)
    expect(zoomed.x + 0.25 / zoomed.scaleX).toBeCloseTo(0.25)
    expect(zoomed.y + 0.25 / zoomed.scaleY).toBeCloseTo(0.25)

    // Mouse drag pans when zoomed.
    const beforeDrag = controller.getViewport()
    host.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 250, clientY: 150 }))
    host.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 200, clientY: 120 }))
    host.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 200, clientY: 120 }))
    expect(controller.getViewport().x).toBeGreaterThan(beforeDrag.x)
    expect(controller.getViewport().y).toBeGreaterThan(beforeDrag.y)

    // Keyboard +, Shift+Arrow, -, 0 work and leave Alt/Ctrl shortcuts alone.
    const beforeKey = controller.getViewport()
    const plus = new KeyboardEvent('keydown', { key: '+', cancelable: true })
    host.dispatchEvent(plus)
    expect(plus.defaultPrevented).toBe(true)
    expect(controller.getViewport().scaleX).toBeGreaterThan(beforeKey.scaleX)

    const shiftLeft = new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, cancelable: true })
    host.dispatchEvent(shiftLeft)
    expect(shiftLeft.defaultPrevented).toBe(true)

    const altPlus = new KeyboardEvent('keydown', { key: '+', altKey: true, cancelable: true })
    host.dispatchEvent(altPlus)
    expect(altPlus.defaultPrevented).toBe(false)

    const reset = new KeyboardEvent('keydown', { key: '0', cancelable: true })
    host.dispatchEvent(reset)
    expect(reset.defaultPrevented).toBe(true)
    expect(controller.getViewport()).toEqual(initialZoomViewport)

    controller.dispose()
    const afterDispose = states.length
    host.dispatchEvent(new KeyboardEvent('keydown', { key: '+', cancelable: true }))
    expect(states.length).toBe(afterDispose)
  })

  it('supports two-finger touch pinch zooming', () => {
    const host = createHost()
    const controller = new ChartZoomController(host, () => {})
    const pointer = (type: string, pointerId: number, clientX: number, clientY: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY })
      Object.defineProperty(event, 'pointerId', { value: pointerId })
      Object.defineProperty(event, 'pointerType', { value: 'touch' })
      host.dispatchEvent(event)
    }

    pointer('pointerdown', 1, 250, 150)
    pointer('pointerdown', 2, 350, 150)
    // Spread fingers apart from 100px to 200px -> ~2x zoom
    pointer('pointermove', 2, 450, 150)
    expect(controller.getViewport().scaleX).toBeCloseTo(2, 1)
    pointer('pointerup', 1, 250, 150)
    pointer('pointerup', 2, 450, 150)
    controller.dispose()
  })
})

describe('chart-export helpers', () => {
  const sampleTable: ChartTable = {
    caption: 'Результати іспиту (2026)',
    columns: ['Група', 'Бал, середній', 'Коментар'],
    rows: [
      { key: '1', header: 'ІП-21', cells: ['-15.5', '=SUM(A1:A2)'] },
      { key: '2', header: 'ІП-22', cells: ['88,4', 'Потребує "уваги"\nперевірити'] },
    ],
  }

  it('generates RFC 4180 CSV with UTF-8 BOM, quotes, and safe formula neutralization', () => {
    const csv = chartTableToCsv(sampleTable)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0]).toBe('Група,"Бал, середній",Коментар')
    // Negative numbers remain untouched, while spreadsheet formulas are neutralized.
    expect(lines[1]).toBe("ІП-21,-15.5,'=SUM(A1:A2)")
    expect(lines.slice(2).join('\r\n')).toBe('ІП-22,"88,4","Потребує ""уваги""\nперевірити"')

    const plain = chartTableToCsv(sampleTable, { includeBom: false, delimiter: ';', neutralizeFormulas: false })
    expect(plain.startsWith('Група;')).toBe(true)
    expect(plain).toContain(';=SUM(A1:A2)')
  })

  it('sanitizes English and Ukrainian filenames cleanly', () => {
    expect(sanitizeExportFilename('Exam Scores: 2026 / Q1!', 'csv')).toBe('exam-scores-2026-q1.csv')
    expect(sanitizeExportFilename('Розподіл балів (2026)', '.svg')).toBe('розподіл-балів-2026.svg')
    expect(sanitizeExportFilename('   ', 'png')).toBe('chart.png')
  })

  it('serializes SVG with namespace, title, background, and inlined styles', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 320 200')
    svg.setAttribute('aria-label', 'Scores. Histogram')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M0 0H10V10H0Z')
    path.style.fill = 'rgb(0, 111, 238)'
    svg.append(path)
    document.body.append(svg)

    const markup = serializeChartSvg(svg, { background: '#ffffff', title: 'Scores' })
    expect(markup).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(markup).toContain('width="320"')
    expect(markup).toContain('height="200"')
    expect(markup).toContain('<title>Scores</title>')
    expect(markup).toContain('fill="#ffffff"')
    expect(markup).toContain('fill="rgb(0, 111, 238)"')
    // A strict Content Security Policy blocks style attributes, also while the picture is made.
    expect(markup).not.toMatch(/\sstyle=/)
  })

  it('triggers CSV, SVG, and PNG downloads and revokes object URLs', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    const clicked: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download)
    })

    const csvResult = downloadChartCsv(sampleTable)
    expect(csvResult.downloaded).toBe(true)
    expect(csvResult.filename).toBe('результати-іспиту-2026.csv')

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 200 100')
    svg.setAttribute('aria-label', 'Scores. Summary')
    document.body.append(svg)
    const svgResult = downloadChartSvg(svg)
    expect(svgResult.downloaded).toBe(true)
    expect(svgResult.filename).toBe('scores.svg')

    // Stub Image + Canvas for PNG export in jsdom.
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      set src(_value: string) { queueMicrotask(() => this.onload?.()) }
    })
    const drawImage = vi.fn()
    const scale = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, scale } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
      callback(new Blob(['png-bytes'], { type: 'image/png' }))
    })

    const pngResult = await downloadChartPng(svg, 'scores.png', { scale: 2 })
    expect(pngResult.downloaded).toBe(true)
    expect(pngResult.blob.type).toBe('image/png')
    expect(scale).toHaveBeenCalledWith(2, 2)
    expect(drawImage).toHaveBeenCalled()
    expect(clicked).toEqual(['результати-іспиту-2026.csv', 'scores.svg', 'scores.png'])
    expect(revokeObjectURL).toHaveBeenCalled()

    await expect(svgToPngBlob('<svg/>', 100, 50, { doc: undefined as unknown as Document })).resolves.toBeInstanceOf(Blob)
  })
})
