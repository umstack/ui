import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChartShapeController, chartToolbar, initialChartShapeState, isPointShown } from '../chart-shapes-base.js'
import type { ChartShapeState, ChartShapeView } from '../chart-shapes-base.js'
import { histogramView } from '../histogram.js'
import { liveChartView } from '../live-chart.js'
import type { LiveChartMemory, LiveChartOptions } from '../live-chart.js'
import { scatterChartView } from '../scatter-chart.js'

type Create = (state: ChartShapeState, memory?: LiveChartMemory) => ChartShapeView

/** The smallest adapter: it keeps the state and draws only what the controller reads. */
function mount(initial: Create, parent: HTMLElement = document.body) {
  let create = initial
  let state = initialChartShapeState
  let view = create(state)
  const root = document.createElement('figure')
  root.className = 'chart'
  root.innerHTML = `<div class="chart-toolbar"></div><div class="chart-plot"><svg class="chart-image"></svg><input class="chart-cursor" type="range" min="0"></div>`
  parent.append(root)
  const cursor = root.querySelector('input')!
  const image = root.querySelector('svg')!
  const announcements: string[] = []
  const events = { onPausedChange: vi.fn(), onExport: vi.fn() }
  const draw = () => {
    view = create(state, view.memory)
    cursor.max = String(view.lastIndex)
    cursor.value = String(state.index)
    image.setAttribute('viewBox', view.viewBox)
    root.querySelector('.chart-toolbar')!.innerHTML = (chartToolbar(view, state)?.actions ?? [])
      .map(({ action, disabled }) => `<button data-chart-action="${action}" aria-disabled="${disabled}"></button>`).join('')
  }
  draw()
  const box = () => new DOMRect(0, 0, view.width, view.height)
  image.getBoundingClientRect = box
  root.querySelector<HTMLElement>('.chart-plot')!.getBoundingClientRect = box
  const controller = new ChartShapeController(root, () => view, {
    ...events,
    onStateChange: next => {
      if (next.announcement !== state.announcement) announcements.push(next.announcement)
      state = next
      draw()
    },
  })
  const plot = root.querySelector<HTMLElement>('.chart-plot')!
  return {
    root, plot, cursor, controller, announcements, events,
    get state() { return state },
    get view() { return view },
    reading: () => view.point(state.index).title,
    update: (next: Create) => { create = next; draw(); controller.sync() },
    click: (action: string) => root.querySelector<HTMLElement>(`[data-chart-action="${action}"]`)!.click(),
    actions: () => (chartToolbar(view, state)?.actions ?? []).map(({ action }) => action),
    key: (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      cursor.dispatchEvent(event)
      // A range input moves by itself when nobody handled the key.
      const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0
      if (!event.defaultPrevented && step) {
        cursor.value = String(Number(cursor.value) + step)
        cursor.dispatchEvent(new Event('input', { bubbles: true }))
      }
      return event.defaultPrevented
    },
    wheel: (init: WheelEventInit) => {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 300, clientY: 100, ...init })
      plot.dispatchEvent(event)
      return event.defaultPrevented
    },
    pointer: (type: string, x: number, y: number, init: { id?: number; pointerType?: string } = {}) => {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 })
      Object.defineProperties(event, { pointerId: { value: init.id ?? 1 }, pointerType: { value: init.pointerType ?? 'mouse' } })
      plot.dispatchEvent(event)
    },
  }
}

const values = Array.from({ length: 100 }, (_, index) => index)
const bins: Create = state => histogramView({ label: 'Scores', values, bins: 10, zoomable: true, exportable: true }, 'h', 640, state.zoom)
const live = (options: Partial<LiveChartOptions> & { values: number[]; from?: number }): Create => (state, memory) => {
  const { values: samples, from = 0, ...rest } = options
  return liveChartView({
    label: 'Latency', categories: samples.map((_, index) => `t${from + index}`), series: [{ name: 'API', values: samples }], ...rest,
  }, 'l', 640, state.zoom, memory, state.paused)
}

let charts: ReturnType<typeof mount>[] = []
const setup = (create: Create, parent?: HTMLElement) => { const chart = mount(create, parent); charts.push(chart); return chart }

beforeEach(() => { charts = [] })
afterEach(() => {
  for (const { controller } of charts) controller.dispose()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('lang')
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('zoom beside page scrolling', () => {
  it('leaves a plain wheel to the page, also on a zoomed chart, and zooms with Ctrl, Cmd, or a touchpad pinch', () => {
    const chart = setup(bins)
    expect(chart.wheel({ deltaY: -120 })).toBe(false)
    expect(chart.state.zoom.scaleX).toBe(1)
    expect(chart.wheel({ deltaY: -120, ctrlKey: true })).toBe(true)
    expect(chart.state.zoom.scaleX).toBeGreaterThan(1.4)
    const { scaleX } = chart.state.zoom
    expect(chart.wheel({ deltaY: 40 })).toBe(false)
    expect(chart.state.zoom.scaleX).toBe(scaleX)
    // Firefox counts lines instead of pixels.
    chart.wheel({ deltaY: -3, deltaMode: 1, metaKey: true })
    expect(chart.state.zoom.scaleX).toBeGreaterThan(scaleX * 1.4)
  })

  it('keeps the place under the pointer still, measured inside the axes', () => {
    const chart = setup(state => scatterChartView({
      label: 'A', zoomable: true, xMin: 0, xMax: 100, series: [{ name: 'S', points: [{ x: 0, y: 0 }, { x: 25, y: 5 }, { x: 100, y: 10 }] }],
    }, 's', 640, state.zoom))
    const marker = () => Number(/^M([\d.]+)/.exec(chart.view.point(1).highlight)![1])
    const before = marker()
    chart.wheel({ deltaY: -120, ctrlKey: true, clientX: before, clientY: 100 })
    expect(chart.state.zoom.scaleX).toBeGreaterThan(1)
    expect(marker()).toBeCloseTo(before, 0)
    const grabbed = marker()
    chart.pointer('pointerdown', 300, 100)
    chart.pointer('pointermove', 280, 100)
    chart.pointer('pointerup', 280, 100)
    expect(marker()).toBeCloseTo(grabbed - 20, 0)
  })

  it('announces a step once and stays quiet during a gesture', () => {
    const chart = setup(bins)
    for (let turn = 0; turn < 5; turn++) chart.wheel({ deltaY: -10, ctrlKey: true })
    expect(chart.announcements).toEqual([])
    chart.click('zoom-reset')
    chart.click('zoom-in')
    expect(chart.announcements).toEqual(['Zoom 100%', 'Zoom 150%'])
  })

  it('forgets a pointer that was released outside', () => {
    const chart = setup(bins)
    chart.pointer('pointerdown', 100, 100, { id: 1 })
    chart.pointer('pointerleave', 100, 100, { id: 1 })
    chart.pointer('pointerdown', 200, 100, { id: 2, pointerType: 'touch' })
    chart.pointer('pointermove', 300, 100, { id: 2, pointerType: 'touch' })
    expect(chart.state.zoom.scaleX).toBe(1)
  })

  it('offers buttons for every direction, so that dragging is never required', () => {
    const chart = setup(bins)
    expect(chart.actions()).toEqual(['zoom-in', 'zoom-out', 'zoom-reset', 'export-svg', 'export-png', 'export-csv'])
    chart.click('zoom-in')
    expect(chart.actions()).toEqual(['zoom-in', 'zoom-out', 'zoom-reset', 'pan-left', 'pan-right', 'export-svg', 'export-png', 'export-csv'])
    const before = chart.state.zoom.x
    chart.click('pan-right')
    expect(chart.state.zoom.x).toBeGreaterThan(before)
  })
})

describe('reading a zoomed chart', () => {
  it('zooms around the point that is being read and keeps it', () => {
    const chart = setup(bins)
    chart.cursor.focus()
    for (let step = 0; step < 8; step++) chart.key('ArrowRight')
    const point = chart.reading()
    for (let step = 0; step < 4; step++) expect(chart.key('+')).toBe(true)
    expect(chart.state.zoom.scaleX).toBeGreaterThan(5)
    expect(chart.reading()).toBe(point)
    expect(isPointShown(chart.view, chart.state)).toBe(true)
  })

  it('follows the reader past the edge of the visible part', () => {
    const chart = setup(bins)
    chart.cursor.focus()
    for (let step = 0; step < 4; step++) chart.key('+')
    const seen = new Set<string>()
    for (let step = 0; step < 10; step++) {
      seen.add(chart.reading())
      expect(isPointShown(chart.view, chart.state)).toBe(true)
      chart.key('ArrowRight')
    }
    expect(seen.size).toBe(10)
    expect(chart.state.zoom.scaleX).toBeGreaterThan(5)
  })

  it('takes the reader along when Shift and an arrow move the view', () => {
    const chart = setup(bins)
    chart.cursor.focus()
    for (let step = 0; step < 4; step++) chart.key('+')
    const start = chart.state.index
    for (let step = 0; step < 6; step++) expect(chart.key('ArrowRight', { shiftKey: true })).toBe(true)
    expect(chart.state.index).toBeGreaterThan(start)
    expect(isPointShown(chart.view, chart.state)).toBe(true)
  })

  it('hides the readout when no point is left in the visible part', () => {
    const chart = setup(state => scatterChartView({
      label: 'A', zoomable: true, series: [{ name: 'S', points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }],
    }, 's', 640, state.zoom))
    chart.pointer('pointermove', 60, 270)
    for (let step = 0; step < 4; step++) chart.click('zoom-in')
    expect(isPointShown(chart.view, chart.state)).toBe(false)
  })
})

describe('live chart', () => {
  it('stays on the sample that is being read while the window moves on', () => {
    const chart = setup(live({ values: [1, 2, 3, 4], windowSize: 4 }))
    chart.cursor.focus()
    chart.key('ArrowRight')
    chart.key('ArrowRight')
    const text = chart.view.point(chart.state.index).valueText
    chart.update(live({ values: [2, 3, 4, 5], from: 1, windowSize: 4 }))
    expect(chart.view.point(chart.state.index).valueText).toBe(text)
    chart.update(live({ values: [9, 9, 9, 9], from: 20, windowSize: 4 }))
    expect(chart.state.index).toBe(0)
    expect(chart.announcements).toEqual([])
  })

  it('freezes while paused without an owner and catches up afterwards', () => {
    const chart = setup(live({ values: [1, 2] }))
    chart.click('toggle-pause')
    chart.update(live({ values: [1, 2, 3], pendingCount: 1 }))
    expect(chart.view.count).toBe(2)
    expect(chartToolbar(chart.view, chart.state)!.badges).toContain('Live updates paused, 1 buffered')
    chart.click('toggle-pause')
    expect(chart.view.count).toBe(3)
    expect(chart.events.onPausedChange.mock.calls).toEqual([[true], [false]])
    expect(chart.announcements).toEqual(['Live updates paused', 'Live updates active'])
  })

  it('asks the owner and claims nothing when the owner refuses the pause', () => {
    const chart = setup(live({ values: [1, 2], paused: false }))
    chart.click('toggle-pause')
    chart.update(live({ values: [1, 2, 3], paused: false }))
    chart.click('toggle-pause')
    expect(chart.events.onPausedChange.mock.calls).toEqual([[true], [true]])
    expect(chart.announcements).toEqual([])
    chart.update(live({ values: [1, 2, 3], paused: true }))
    expect(chart.announcements).toEqual(['Live updates paused'])
  })
})

describe('export', () => {
  const downloads = () => {
    const files: { name: string; blob: Blob }[] = []
    let last: Blob
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    vi.stubGlobal('URL', { createObjectURL: (blob: Blob) => { last = blob; return 'blob:x' }, revokeObjectURL: vi.fn() })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { files.push({ name: this.download, blob: last }) })
    return files
  }
  const settle = async () => { for (let turn = 0; turn < 20; turn++) await Promise.resolve() }

  it('writes raw numbers with the separators of the page language', async () => {
    const files = downloads()
    document.documentElement.lang = 'uk'
    const chart = setup(bins)
    chart.click('export-csv')
    await settle()
    expect((await files[0]!.blob.text()).split('\r\n')[1]).toBe('0–9.9;10;0,1')
    expect(chart.events.onExport).toHaveBeenCalledWith('csv', 'scores.csv')
    chart.click('export-csv')
    await settle()
    // The same text again must still change the status region, or the second export is silent.
    expect(chart.announcements).toEqual(['Saved as CSV', 'Saved as CSV\u00a0'])
  })

  it('shows a message when a file cannot be made', async () => {
    downloads()
    vi.stubGlobal('Image', class { onerror: (() => void) | null = null; set src(_value: string) { queueMicrotask(() => this.onerror?.()) } })
    const chart = setup(bins)
    chart.click('export-png')
    await settle()
    expect(chart.state).toMatchObject({ announcement: 'The chart could not be saved. Try again.', failed: true })
    expect(chart.events.onExport).not.toHaveBeenCalled()
    vi.stubGlobal('URL', {})
    chart.click('export-csv')
    await settle()
    expect(chart.state.failed).toBe(true)
    chart.click('zoom-in')
    expect(chart.state.failed).toBe(false)
  })

  it('stays silent when the chart left the page before the picture was ready', async () => {
    downloads()
    let load = () => {}
    vi.stubGlobal('Image', class { onerror: (() => void) | null = null; set src(_value: string) { load = () => this.onerror?.() } })
    const chart = setup(bins)
    chart.click('export-png')
    chart.controller.dispose()
    load()
    await settle()
    expect(chart.state.announcement).toBe('')
  })
})
