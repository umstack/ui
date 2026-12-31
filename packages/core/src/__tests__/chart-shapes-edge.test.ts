import { afterEach, describe, expect, it, vi } from 'vitest'
import { chartTableToCsv, downloadChartSvg, sanitizeExportFilename, serializeChartSvg, svgToPngBlob } from '../chart-export.js'
import { funnelChartView } from '../funnel-chart.js'
import { gaugeView } from '../gauge.js'
import { computeHistogramBins, histogramView } from '../histogram.js'
import { scatterChartView } from '../scatter-chart.js'
import { treemapView } from '../treemap.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const rows = (csv: string) => csv.replace('\uFEFF', '').split('\r\n')

describe('CSV for spreadsheets', () => {
  const data = { columns: ['Група', 'Кількість', 'Частка'], rows: [['ІП-21', 1234567.5, 0.255], ['ІП-22', -3, null]] }

  it('writes numbers without grouping, units, or percent signs', () => {
    expect(rows(chartTableToCsv(data))).toEqual(['Група,Кількість,Частка', 'ІП-21,1234567.5,0.255', 'ІП-22,-3,'])
  })

  it('uses the separators that spreadsheets expect for the locale', () => {
    expect(rows(chartTableToCsv(data, { locale: 'uk' }))).toEqual(['Група;Кількість;Частка', 'ІП-21;1234567,5;0,255', 'ІП-22;-3;'])
    expect(rows(chartTableToCsv(data, { locale: 'uk', delimiter: '\t', decimalSeparator: '.' }))[1]).toBe('ІП-21\t1234567.5\t0.255')
  })

  it('keeps text that a spreadsheet would run as a formula as text', () => {
    const dangerous = ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1+1', '\r=1+1', '\n=1+1', '  =1+1', '＝1+1', '-2+3+cmd|x']
    for (const text of dangerous) {
      const [line] = rows(chartTableToCsv({ columns: [text], rows: [] }, { includeBom: false }))
      expect(line!.replace(/^"/, ''), JSON.stringify(text)).toMatch(/^'/)
    }
    expect(rows(chartTableToCsv({ columns: ['-15,5', '-5%', '-1 000'], rows: [] }, { delimiter: ';' }))).toEqual(['-15,5;-5%;-1 000'])
  })

  it('stays fast on long runs of control characters', () => {
    const text = `x;${'\u000b'.repeat(26)}y`
    const start = performance.now()
    expect(chartTableToCsv({ columns: [text], rows: [] }, { includeBom: false })).toBe(text)
    expect(performance.now() - start).toBeLessThan(100)
  })

  it('neutralizes a formula behind the separator of another spreadsheet setting', () => {
    const cell = (text: string, delimiter: string) => chartTableToCsv({ columns: [text], rows: [] }, { includeBom: false, delimiter })
    // A Ukrainian Excel splits a comma file at the semicolons, and quotes in the middle of a cell do not stop it.
    expect(cell('x;=1+1', ',')).toBe("x;'=1+1")
    expect(cell('x,=1+1', ';')).toBe("x,'=1+1")
    expect(cell('x; "=1+1', ',')).toBe('"x; ""\'=1+1"')
    expect(cell('x\t@SUM(A1)', ',')).toBe('"x\t\'@SUM(A1)"')
    expect(cell('x\n=1+1', ';')).toBe('"x\n\'=1+1"')
    expect(cell('x;-2+3', ',')).toBe("x;'-2+3")
    // The separator closest to the formula decides, also right behind the delimiter of the file.
    expect(cell('x,\n=1+1', ',')).toBe('"x,\n\'=1+1"')
    expect(cell('x,\t=1+1', ',')).toBe('"x,\t\'=1+1"')
    expect(cell('x;\r\n=1+1', ';')).toBe('"x;\r\n\'=1+1"')
    expect(cell('x;\u0001=1+1', ',')).toBe("x;\u0001'=1+1")
    // Ordinary text and numbers stay as they are.
    expect(cell('A; B, C', ',')).toBe('"A; B, C"')
    expect(cell('Low; -5', ',')).toBe('Low; -5')
    expect(cell('x;=1+1', ';')).toBe('"x;=1+1"')
  })

  it('gives every shape raw numbers for its CSV', () => {
    const histogram = histogramView({ label: 'A', values: [1, 2, 3, 4], bins: 2 }, 'x')
    expect(histogram.csv!.rows.map(row => row.slice(1))).toEqual([[2, 0.5], [2, 0.5]])
    const funnel = funnelChartView({ label: 'A', stages: [{ label: 'One', value: 4200 }, { label: 'Two', value: 1050 }] }, 'x')
    expect(funnel.csv!.rows).toEqual([['One', 4200, 1, 1], ['Two', 1050, 0.25, 0.25]])
    const scatter = scatterChartView({ label: 'A', series: [{ name: 'S', points: [{ x: 1500, y: 2.5, label: 'P' }] }] }, 'x')
    expect(scatter.csv!.rows).toEqual([['P', 1500, 2.5]])
    const treemap = treemapView({ label: 'A', items: [{ label: 'T', value: 3000 }, { label: 'U', value: 1000 }, { label: 'None' }] }, 'x')
    expect(treemap.csv!.rows).toEqual([['T', 3000, 0.75], ['U', 1000, 0.25], ['None', null, null]])
  })
})

describe('picture export', () => {
  const chart = (svg: string, legend = '') => {
    document.body.innerHTML = `<figure class="chart"><figcaption><span class="chart-title">Бали</span></figcaption>
      <svg class="chart-image" viewBox="10 20 320 200" width="320" height="200">${svg}</svg>${legend}</figure>`
    return document.querySelector<SVGSVGElement>('svg.chart-image')!
  }
  const parse = (markup: string) => new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement

  it('keeps text readable when its outline is painted below the letters', () => {
    const svg = chart('<text style="paint-order: stroke; stroke: black">Cloud</text>')
    expect(serializeChartSvg(svg)).toContain('paint-order="stroke"')
  })

  it('fills the whole picture with the background, also when the drawing starts elsewhere', () => {
    const root = parse(serializeChartSvg(chart(''), { background: '#111111' }))
    const rect = root.querySelector('rect')!
    expect(root.getAttribute('viewBox')).toBe(`0 0 320 ${root.getAttribute('height')}`)
    expect(rect.getAttribute('width')).toBe('320')
    expect(rect.getAttribute('height')).toBe(root.getAttribute('height'))
  })

  it('names the series in the picture, because a legend outside the drawing would be lost', () => {
    const legend = `<ul class="chart-legend"><li class="chart-legend-item"><svg class="chart-key" viewBox="0 0 16 16"><path d="M0 0H9"/></svg>
      <span class="chart-legend-label">Денна форма</span> <span class="chart-legend-value">42</span></li></ul>`
    const root = parse(serializeChartSvg(chart('', legend)))
    const texts = [...root.querySelectorAll('text')].map(text => text.textContent)
    expect(texts).toEqual(['Бали', 'Денна форма 42'])
    expect(root.querySelector('path[d="M0 0H9"]')).not.toBeNull()
    expect(Number(root.getAttribute('height'))).toBeGreaterThan(200)
  })

  it('reports a failure instead of waiting forever when the canvas throws', async () => {
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      set src(_value: string) { queueMicrotask(() => { try { this.onload?.() } catch { /* a browser reports it and goes on */ } }) }
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      scale: () => {}, drawImage: () => { throw new Error('tainted') },
    } as unknown as CanvasRenderingContext2D)
    const result = await Promise.race([
      svgToPngBlob('<svg/>', 10, 10).then(() => 'done', () => 'failed'),
      (async () => { for (let turn = 0; turn < 20; turn++) await Promise.resolve(); return 'waiting' })(),
    ])
    expect(result).toBe('failed')
  })

  it('keeps Ukrainian letters and apostrophes in file names', () => {
    expect(sanitizeExportFilename('Комп’ютерні науки', 'png')).toBe('комп’ютерні-науки.png')
    expect(sanitizeExportFilename("Об'єм", 'csv')).toBe('об’єм.csv')
    // The same letters in decomposed form, as macOS file names have them.
    expect(sanitizeExportFilename('Її йод'.normalize('NFD'), 'csv')).toBe('її-йод.csv')
  })

  it('says whether the browser took the download', () => {
    vi.stubGlobal('URL', { createObjectURL: undefined })
    expect(downloadChartSvg(chart('')).downloaded).toBe(false)
  })
})

describe('histogram edges', () => {
  it('honors a number of bins for a single value', () => {
    expect(computeHistogramBins([7], { bins: 4, min: 0, max: 8 }).bins.map(bin => bin.count)).toEqual([0, 0, 0, 1])
  })

  it('puts a value on a border into the bin that starts there', () => {
    const { bins } = computeHistogramBins([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], { bins: 10 })
    expect(bins.map(bin => bin.count)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1, 2])
    expect(bins[3]!.from).toBe(0.3)
  })

  it('counts the values outside explicit borders instead of claiming that they are drawn', () => {
    const options = { label: 'A', values: [-5, 1, 2, 30, 40], binEdges: [0, 10] }
    expect(computeHistogramBins(options.values, options).outsideCount).toBe(3)
    expect(histogramView(options, 'x').imageLabel).toContain('Histogram of 2 values in 1 bin')
    expect(histogramView(options, 'x').imageLabel).toContain('3 values outside the bins')
  })

  it('gives neighboring bins different names, also far from zero', () => {
    const { bins } = computeHistogramBins([1_000_000.1, 1_000_000.9], { bins: 4 })
    expect(new Set(bins.map(bin => bin.label)).size).toBe(4)
    expect(computeHistogramBins([52, 95], { bins: 3 }).bins[0]!.label).toBe('52–66.3')
  })

  it('handles many values and many borders quickly', () => {
    const values = Array.from({ length: 200_000 }, (_, index) => index % 5000)
    const binEdges = Array.from({ length: 5001 }, (_, index) => index)
    const { bins } = computeHistogramBins(values, { binEdges })
    expect(bins.every(bin => bin.count === 40)).toBe(true)
  }, 2000)
})

describe('gauge limits', () => {
  const zones = [{ from: 0, to: 60, label: 'Normal' }, { from: 60, to: 100, label: 'Critical' }]

  it('keeps an excessive value in the last zone and tells its true share', () => {
    const view = gaugeView({ label: 'Load', value: 135, zones }, 'x')
    expect(view.point(0).valueText).toBe('Load: 135 (135%), Critical')
    expect(gaugeView({ label: 'Load', value: -10, zones }, 'x').point(0).valueText).toBe('Load: -10 (-10%), Normal')
  })

  it('accepts swapped limits and a negative range', () => {
    expect(gaugeView({ label: 'A', value: 100, min: 200, max: 50 }, 'x').meter).toMatchObject({ min: 50, max: 200, value: 100 })
    expect(gaugeView({ label: 'A', value: -25, min: -50, max: 50 }, 'x').point(0).valueText).toBe('A: -25 (25%)')
  })

  it('is read once: the drawing is silent beside the meter, and nothing to explore means no tab stop', () => {
    const plain = gaugeView({ label: 'A', value: 5 }, 'x')
    expect(plain.imageHidden).toBe(true)
    expect(plain.explorable).toBe(false)
    expect(gaugeView({ label: 'A', value: 5, zones }, 'x').explorable).toBe(true)
    const empty = gaugeView({ label: 'A', value: null }, 'x')
    expect(empty.meter).toBeUndefined()
    expect(empty.imageHidden).toBe(false)
  })
})

describe('funnel shares', () => {
  it('has no share of a first step without people', () => {
    const view = funnelChartView({ label: 'A', stages: [{ label: 'One', value: 0 }, { label: 'Two', value: 50 }, { label: 'Three', value: 25 }] }, 'x')
    expect(view.table!.rows.map(row => row.cells)).toEqual([['0', '–', '–'], ['50', '–', '–'], ['25', '50%', '–']])
    expect(view.imageLabel).toContain('starting at 0')
    expect(view.point(1).valueText).toBe('Two: 50')
  })

  it('reports a step that grew as more than 100%', () => {
    const view = funnelChartView({ label: 'A', stages: [{ label: 'One', value: 100 }, { label: 'Two', value: 150 }] }, 'x')
    expect(view.point(1).valueText).toBe('Two: 150, Step conversion 150%, Of first step 150%')
  })

  it('drops labels that would overlap', () => {
    const stages = Array.from({ length: 60 }, (_, index) => ({ label: `Step ${index}`, value: 100 - index }))
    expect(funnelChartView({ label: 'A', stages, height: 300 }, 'x').shapeLabels).toEqual([])
  })
})

describe('treemap', () => {
  const box = (d: string) => {
    const numbers = [...d.matchAll(/-?[\d.]+/g)].map(Number)
    return numbers
  }

  it('keeps the parts of a group next to each other', () => {
    const view = treemapView({
      label: 'A',
      items: [
        { label: 'North', children: [{ label: 'n1', value: 40 }, { label: 'n2', value: 5 }, { label: 'n3', value: 5 }] },
        { label: 'South', children: [{ label: 's1', value: 30 }, { label: 's2', value: 20 }] },
      ],
    }, 'x', 600)
    expect([0, 1, 2, 3, 4].map(index => view.point(index).title)).toEqual(['n1', 'n2', 'n3', 's1', 's2'])
    // Equal halves: no tile of the first group reaches into the second half.
    const north = view.marks.filter(mark => mark.kind === 'tile').slice(0, 3)
    for (const { d } of north) expect(box(d)[0]!).toBeLessThan(300)
  })

  it('shows names of small tiles once they are large enough to hold them', () => {
    const options = { label: 'A', zoomable: true, items: [{ label: 'Huge', value: 1000 }, { label: 'Tiny', value: 12 }] }
    const labels = (view: ReturnType<typeof treemapView>) => view.shapeLabels.map(({ text }) => text)
    expect(labels(treemapView(options, 'x', 600))).not.toContain('Tiny')
    expect(labels(treemapView(options, 'x', 600, { x: 0.875, y: 0.875, scaleX: 8, scaleY: 8 }))).toContain('Tiny')
  })

  it('keeps zero and negative values in the table without a tile', () => {
    const view = treemapView({ label: 'A', items: [{ label: 'a', value: 5 }, { label: 'b', value: 0 }, { label: 'c', value: -5 }] }, 'x')
    expect(view.count).toBe(1)
    expect(view.table!.rows.map(row => row.cells)).toEqual([['5', '100%'], ['0', '0%'], ['-5', '–']])
  })
})

describe('scatter overlaps', () => {
  it('tells how many points lie at the same place', () => {
    const points = [{ x: 1, y: 1, label: 'a' }, { x: 1, y: 1, label: 'b' }, { x: 2, y: 3, label: 'c' }]
    const view = scatterChartView({ label: 'A', series: [{ name: 'S', points }] }, 'x')
    expect(view.point(0).valueText).toBe('a: X 1, Y 1, 1 more at this place')
    expect(view.point(2).valueText).toBe('c: X 2, Y 3')
  })
})
