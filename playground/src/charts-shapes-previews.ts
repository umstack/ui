import { LiveChartBuffer, chartTableToCsv } from '@umstack/core'
import type { ChartControlLabels, ChartShapeLabels, ChartShapeSummary } from '@umstack/core'
import type { UmGauge, UmLiveChart, UmLocale } from '@umstack/web'
import {
  admissionsFunnelData,
  apiLatencyLiveData,
  applicantFlowData,
  budgetTreemapData,
  examScoresData,
  serverLoadGaugeData,
  sharePriceData,
  studyScatterData,
  supplierRadarData,
  universitySpendingData,
  yearlyApplications,
} from './catalog-example-data'
import { count, ukLabels } from './charts-bars-previews'
import type { ChartShapeKind } from './remix-charts-shapes'
import { setOptions } from './set-options'
import { section, showcase } from './showcase'

const frame = (content: string) => `<div style="inline-size:100%;max-inline-size:46rem">${content}</div>`
const remixSection = section('Remix', frame('<div data-remix-demo></div>'))

function mountRemix(container: HTMLElement, kind: ChartShapeKind) {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-charts-shapes').then(({ mountRemixChartShape }) => {
    if (!disposed) dispose = mountRemixChartShape(container.querySelector<HTMLElement>('[data-remix-demo]')!, kind)
  })
  return () => { disposed = true; dispose?.() }
}

const ukrainianControls: ChartControlLabels = {
  controls: 'Керування діаграмою',
  zoomIn: 'Збільшити',
  zoomOut: 'Зменшити',
  zoomReset: 'Скинути масштаб',
  panLeft: 'Зсунути ліворуч',
  panRight: 'Зсунути праворуч',
  panUp: 'Зсунути вгору',
  panDown: 'Зсунути вниз',
  zoomLevel: pct => `Масштаб ${pct}%`,
  exportSvg: 'Зберегти SVG',
  exportPng: 'Зберегти PNG',
  exportCsv: 'Зберегти CSV',
  exportDone: fmt => `Збережено у форматі ${fmt}`,
  exportFailed: 'Не вдалося зберегти діаграму. Спробуйте ще раз.',
}

const ukrainianLabels: Partial<ChartShapeLabels> = {
  ...ukrainianControls,
  dataTable: 'Таблиця даних',
  empty: 'Немає даних для показу',
  missing: 'Немає даних',
  category: 'Категорія',
  value: 'Значення',
  share: 'Частка',
  total: 'Усього',
  explore: 'Переглянути значення',
  bin: 'Інтервал',
  count: 'Кількість',
  density: 'Щільність',
  series: 'Серія',
  x: 'X',
  y: 'Y',
  size: 'Розмір',
  stage: 'Етап',
  conversion: 'Конверсія кроку',
  overallShare: 'Від першого етапу',
  group: 'Група',
  item: 'Елемент',
  metric: 'Показник',
  target: 'Ціль',
  zone: 'Зона',
  scale: 'Шкала',
  overlapping: hidden => `ще ${count(hidden, 'точка', 'точки', 'точок')} тут`,
  range: (from, to) => `${from}–${to}`,
  pause: 'Призупинити оновлення',
  resume: 'Відновити оновлення',
  liveStatus: (paused, buffered) => (paused
    ? buffered > 0 ? `Оновлення на паузі, у буфері: ${buffered}` : 'Оновлення на паузі'
    : 'Оновлення активні'),
  summary: ({ type, points, min, max, total, value, zone, bins }: ChartShapeSummary) => {
    const range = min === undefined ? '' : `, від ${min} до ${max}`
    if (type === 'histogram') return `Гістограма: ${count(points, 'значення', 'значення', 'значень')}, ${count(bins ?? 0, 'інтервал', 'інтервали', 'інтервалів')}${range}`
    if (type === 'scatter') return `Точкова діаграма: ${count(points, 'точка', 'точки', 'точок')}${range}`
    if (type === 'gauge') return `Шкала: ${value ?? 'немає даних'}${zone ? `, ${zone}` : ''}`
    if (type === 'funnel') return `Воронка: ${count(points, 'етап', 'етапи', 'етапів')}${total ? `, на початку ${total}` : ''}`
    if (type === 'treemap') return `Деревоподібна карта: ${count(points, 'елемент', 'елементи', 'елементів')}${total ? `, усього ${total}` : ''}`
    return `Потоковий графік: ${count(points, 'вимір', 'виміри', 'вимірів')}${range}`
  },
}

export function histogramPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Exam score distribution with zoom and export', frame('<um-histogram id="hist-main" zoomable exportable></um-histogram>')),
    section('Probability density mode', frame('<um-histogram id="hist-density" density color="3"></um-histogram>')),
    section('Localized Ukrainian histogram', frame('<um-histogram id="hist-uk" locale="uk" color="2" exportable></um-histogram>')),
    remixSection,
  )
  setOptions(container.querySelector('#hist-main')!, examScoresData)
  setOptions(container.querySelector('#hist-density')!, {
    label: 'Response time density',
    description: 'Server response times in milliseconds plotted as probability density.',
    values: [42, 48, 51, 55, 59, 62, 64, 67, 70, 74, 82, 95, 118, 134],
    bins: 'auto',
  })
  setOptions(container.querySelector('#hist-uk')!, {
    label: 'Розподіл балів за іспит',
    description: 'Результати 36 студентів за 100-бальною шкалою.',
    values: examScoresData.values,
    bins: 5,
    min: 40,
    max: 100,
    labels: ukrainianLabels,
  })
  return mountRemix(container, 'histogram')
}

export function scatterChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Multi-series scatter with marker shapes, zoom, and export', frame('<um-scatter-chart id="scatter-main" zoomable exportable></um-scatter-chart>')),
    section('Localized Ukrainian scatter chart', frame('<um-scatter-chart id="scatter-uk" locale="uk" zoomable exportable></um-scatter-chart>')),
    remixSection,
  )
  setOptions(container.querySelector('#scatter-main')!, studyScatterData)
  setOptions(container.querySelector('#scatter-uk')!, {
    label: 'Години підготовки та підсумковий бал',
    description: 'Кожна освітня програма має власну форму маркера.',
    xLabel: 'Годин на тиждень',
    yLabel: 'Бал іспиту',
    series: [
      {
        name: 'Комп’ютерні науки',
        points: [
          { x: 4, y: 64, size: 8, label: 'КН-21' },
          { x: 8, y: 81, size: 15, label: 'КН-22' },
          { x: 12, y: 93, size: 22, label: 'КН-23' },
        ],
      },
      {
        name: 'Прикладна математика',
        points: [
          { x: 5, y: 70, size: 11, label: 'ПМ-21' },
          { x: 9, y: 85, size: 17, label: 'ПМ-22' },
          { x: 14, y: 96, size: 24, label: 'ПМ-23' },
        ],
      },
    ],
    labels: ukrainianLabels,
  })
  return mountRemix(container, 'scatter-chart')
}

export function gaugePreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Interactive threshold gauge with native meter', frame(`
      <div style="display:flex;flex-direction:column;gap:0.75rem;align-items:flex-start">
        <label style="display:flex;align-items:center;gap:0.5rem;font-size:var(--um-font-size-small)">
          Current load: <input id="gauge-slider" type="range" min="0" max="100" value="74" />
          <span id="gauge-slider-val" style="font-variant-numeric:tabular-nums">74%</span>
        </label>
        <um-gauge id="gauge-main" exportable></um-gauge>
      </div>
    `)),
    section('Localized Ukrainian gauge', frame('<um-gauge id="gauge-uk" locale="uk" exportable></um-gauge>')),
    remixSection,
  )
  const main = container.querySelector<UmGauge>('#gauge-main')!
  setOptions(main, serverLoadGaugeData)
  const slider = container.querySelector<HTMLInputElement>('#gauge-slider')!
  const readout = container.querySelector<HTMLElement>('#gauge-slider-val')!
  const onInput = () => {
    const val = Number(slider.value)
    main.value = val
    readout.textContent = `${val}%`
  }
  slider.addEventListener('input', onInput)

  setOptions(container.querySelector('#gauge-uk')!, {
    label: 'Завантаження кластера',
    description: 'Порогові зони поєднано з текстурами та підписами.',
    value: 68,
    min: 0,
    max: 100,
    unit: '%',
    target: 80,
    targetLabel: 'Поріг масштабування',
    zones: [
      { from: 0, to: 60, label: 'Норма', color: 2 },
      { from: 60, to: 85, label: 'Підвищене', color: 4 },
      { from: 85, to: 100, label: 'Критичне', color: 5 },
    ],
    labels: ukrainianLabels,
  })

  const disposeRemix = mountRemix(container, 'gauge')
  return () => {
    slider.removeEventListener('input', onInput)
    disposeRemix()
  }
}

export function funnelChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('University admissions funnel', frame('<um-funnel-chart id="funnel-main" exportable></um-funnel-chart>')),
    section('Localized Ukrainian funnel', frame('<um-funnel-chart id="funnel-uk" locale="uk" exportable></um-funnel-chart>')),
    remixSection,
  )
  setOptions(container.querySelector('#funnel-main')!, admissionsFunnelData)
  setOptions(container.querySelector('#funnel-uk')!, {
    label: 'Воронка вступної кампанії',
    description: 'Конверсія між етапами осіннього набору.',
    stages: [
      { label: 'Перегляди програми', value: 4200 },
      { label: 'Подані заяви', value: 1680 },
      { label: 'Перевірені документи', value: 924 },
      { label: 'Зараховані студенти', value: 630 },
    ],
    labels: ukrainianLabels,
  })
  return mountRemix(container, 'funnel-chart')
}

export function treemapPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Grouped faculty budget treemap with zoom', frame('<um-treemap id="treemap-main" zoomable exportable></um-treemap>')),
    section('Localized Ukrainian treemap', frame('<um-treemap id="treemap-uk" locale="uk" zoomable exportable></um-treemap>')),
    remixSection,
  )
  setOptions(container.querySelector('#treemap-main')!, budgetTreemapData)
  setOptions(container.querySelector('#treemap-uk')!, {
    label: 'Розподіл бюджету факультету',
    description: 'Тисячі гривень за підрозділами з окремими текстурами.',
    items: [
      {
        label: 'Інженерія',
        children: [
          { label: 'Обчислювальний кластер', value: 420 },
          { label: 'Лабораторія робототехніки', value: 210 },
          { label: 'Робочі станції', value: 150 },
        ],
      },
      {
        label: 'Дослідження',
        children: [
          { label: 'Цифрова бібліотека', value: 260 },
          { label: 'Польові гранти', value: 185 },
          { label: 'Конференції', value: 95 },
        ],
      },
    ],
    labels: ukrainianLabels,
  })
  return mountRemix(container, 'treemap')
}

/** Gives the Ukrainian demo its built-in texts. Only visitors of these pages load the pack. */
function useUkrainianPack(container: HTMLElement) {
  let disposed = false
  void import('@umstack/core/locales/uk').then(({ uk }) => {
    const provider = container.querySelector<UmLocale>('um-locale')
    if (!disposed && provider) provider.locales = [uk]
  })
  return () => { disposed = true }
}

export function radarChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Two suppliers in six criteria', frame('<um-radar-chart id="radar-main"></um-radar-chart>')),
    section('Lines without areas for more series', frame('<um-radar-chart id="radar-more"></um-radar-chart>')),
    section('In Ukrainian, with the texts of the language pack', frame('<um-locale lang="uk"><um-radar-chart id="radar-uk" exportable></um-radar-chart></um-locale>')),
    remixSection,
  )
  setOptions(container.querySelector('#radar-main')!, { ...supplierRadarData })
  setOptions(container.querySelector('#radar-more')!, {
    label: 'Skills of three teams',
    description: 'Self-assessment from 1 to 5',
    hideArea: true,
    min: 1,
    max: 5,
    categories: ['Planning', 'Design', 'Development', 'Testing', 'Support'],
    series: [
      { name: 'Web', values: [3, 5, 4, 2, 3] },
      { name: 'Mobile', values: [4, 3, 5, 3, 2] },
      { name: 'Platform', values: [5, 2, 4, 5, 4] },
    ],
  })
  setOptions(container.querySelector('#radar-uk')!, {
    label: 'Оцінки постачальників',
    description: 'Бали від 0 до 100 за п’ятьма критеріями.',
    max: 100,
    categories: ['Ціна', 'Якість', 'Доставка', 'Підтримка', 'Гарантія'],
    series: [
      { name: 'Нова', values: [82, 64, 91, 70, 58] },
      { name: 'Оріон', values: [61, 88, 73, 79, 84] },
    ],
  })
  const stop = useUkrainianPack(container)
  const disposeRemix = mountRemix(container, 'radar-chart')
  return () => { stop(); disposeRemix() }
}

export function sankeyChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Applicants from the first contact to enrolment', frame('<um-sankey-chart id="sankey-main"></um-sankey-chart>')),
    section('Names and colors of the nodes', frame('<um-sankey-chart id="sankey-more"></um-sankey-chart>')),
    section('In Ukrainian, with the texts of the language pack', frame('<um-locale lang="uk"><um-sankey-chart id="sankey-uk" zoomable exportable></um-sankey-chart></um-locale>')),
    remixSection,
  )
  setOptions(container.querySelector('#sankey-main')!, { ...applicantFlowData })
  setOptions(container.querySelector('#sankey-more')!, {
    label: 'Energy of the campus',
    description: 'Megawatt-hours a year',
    nodes: [{ id: 'sun', label: 'Solar panels', color: 4 }, { id: 'grid', label: 'City grid', color: 1 }, { id: 'store', label: 'Battery', color: 3 }],
    links: [
      { source: 'sun', target: 'store', value: 180 },
      { source: 'sun', target: 'Laboratories', value: 140 },
      { source: 'grid', target: 'Laboratories', value: 310 },
      { source: 'grid', target: 'Dormitories', value: 420 },
      { source: 'store', target: 'Dormitories', value: 165 },
      { source: 'store', target: 'Losses', value: 15 },
    ],
    height: 260,
  })
  setOptions(container.querySelector('#sankey-uk')!, {
    label: 'Від першого контакту до зарахування',
    description: 'Вступники осіннього набору.',
    links: [
      { source: 'Сайт', target: 'Заява', value: 420 },
      { source: 'Візити до шкіл', target: 'Заява', value: 260 },
      { source: 'Заява', target: 'Співбесіда', value: 440 },
      { source: 'Заява', target: 'Відмова', value: 240 },
      { source: 'Співбесіда', target: 'Зараховано', value: 330 },
      { source: 'Співбесіда', target: 'Відмова', value: 110 },
      { source: 'Співбесіда', target: 'Заява', value: 12 },
    ],
  })
  const stop = useUkrainianPack(container)
  const disposeRemix = mountRemix(container, 'sankey-chart')
  return () => { stop(); disposeRemix() }
}

export function candlestickChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Share price for each trading day', frame('<um-candlestick-chart id="candlestick-main"></um-candlestick-chart>')),
    section('In Ukrainian, with the texts of the language pack', frame('<um-locale lang="uk"><um-candlestick-chart id="candlestick-uk" zoomable exportable></um-candlestick-chart></um-locale>')),
    remixSection,
  )
  setOptions(container.querySelector('#candlestick-main')!, { ...sharePriceData })
  setOptions(container.querySelector('#candlestick-uk')!, {
    label: 'Ціна акції',
    description: 'Гривні за кожен торговий день.',
    items: [
      { label: '2 бер.', open: 142, high: 149, low: 140, close: 147 },
      { label: '3 бер.', open: 147, high: 151, low: 145, close: 150 },
      { label: '4 бер.', open: 150, high: 152, low: 143, close: 144 },
      { label: '5 бер.', open: 144, high: 148, low: 141, close: 144 },
      { label: '6 бер.', open: 145, high: 156, low: 144, close: 155 },
      { label: '9 бер.', open: 155, high: 158, low: 149, close: 151 },
    ],
  })
  const stop = useUkrainianPack(container)
  const disposeRemix = mountRemix(container, 'candlestick-chart')
  return () => { stop(); disposeRemix() }
}

export function sunburstChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('University spending in three levels', frame('<um-sunburst-chart id="sunburst-main"></um-sunburst-chart>')),
    section('Two levels in a small chart without a total', frame('<um-sunburst-chart id="sunburst-more"></um-sunburst-chart>')),
    section('In Ukrainian, with the texts of the language pack', frame('<um-locale lang="uk"><um-sunburst-chart id="sunburst-uk" exportable></um-sunburst-chart></um-locale>')),
    remixSection,
  )
  setOptions(container.querySelector('#sunburst-main')!, { ...universitySpendingData })
  setOptions(container.querySelector('#sunburst-more')!, {
    label: 'Time of a working week',
    size: 240,
    hideTotal: true,
    items: [
      { label: 'Meetings', children: [{ label: 'Team', value: 5 }, { label: 'Clients', value: 4 }] },
      { label: 'Focus', children: [{ label: 'Code', value: 18 }, { label: 'Review', value: 6 }] },
      { label: 'Email', value: 7 },
    ],
  })
  setOptions(container.querySelector('#sunburst-uk')!, {
    label: 'Витрати університету',
    description: 'Мільйони гривень за напрямами та підрозділами.',
    items: [
      { label: 'Навчання', children: [{ label: 'Зарплати', value: 60 }, { label: 'Матеріали', value: 12 }] },
      { label: 'Кампус', children: [{ label: 'Опалення', value: 14 }, { label: 'Ремонт', value: 9 }] },
      { label: 'Наука', children: [{ label: 'Лабораторії', value: 20 }, { label: 'Поїздки', value: 5 }] },
    ],
  })
  const stop = useUkrainianPack(container)
  const disposeRemix = mountRemix(container, 'sunburst-chart')
  return () => { stop(); disposeRemix() }
}

export function liveChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Live stream with stabilized Y-axis and pause/resume', frame(`
      <div style="display:flex;flex-direction:column;gap:0.75rem">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">
          <button type="button" id="live-push" class="chart-action">Push sample</button>
          <button type="button" id="live-spike" class="chart-action">Push spike</button>
          <button type="button" id="live-stream" class="chart-action">Start stream (1s)</button>
          <span id="live-buffer-info" class="chart-badge">Buffered: 0</span>
        </div>
        <um-live-chart id="live-main" zoomable exportable></um-live-chart>
      </div>
    `)),
    section('Localized Ukrainian live chart', frame('<um-live-chart id="live-uk" locale="uk" exportable></um-live-chart>')),
    remixSection,
  )

  const buffer = new LiveChartBuffer(
    [{ name: 'p50 (ms)', color: 1 }, { name: 'p95 (ms)', color: 2 }],
    { windowSize: 12 },
  )
  apiLatencyLiveData.categories.forEach((cat, idx) => {
    buffer.push(cat, [apiLatencyLiveData.series[0]!.values[idx]!, apiLatencyLiveData.series[1]!.values[idx]!])
  })

  const liveEl = container.querySelector<UmLiveChart>('#live-main')!
  const infoEl = container.querySelector<HTMLElement>('#live-buffer-info')!
  const pushBtn = container.querySelector<HTMLButtonElement>('#live-push')!
  const spikeBtn = container.querySelector<HTMLButtonElement>('#live-spike')!
  const streamBtn = container.querySelector<HTMLButtonElement>('#live-stream')!

  let tickCount = 40
  const syncLive = () => {
    const snap = buffer.snapshot()
    setOptions(liveEl, {
      label: apiLatencyLiveData.label,
      description: apiLatencyLiveData.description,
      categories: snap.categories,
      series: snap.series,
      windowSize: 12,
      pendingCount: snap.pendingCount,
    })
    infoEl.textContent = `Buffered: ${snap.pendingCount}`
  }
  syncLive()

  const pushNext = (spike = false) => {
    tickCount += 5
    const mm = String(Math.floor(tickCount / 60)).padStart(2, '0')
    const ss = String(tickCount % 60).padStart(2, '0')
    const base50 = spike ? 78 : 38 + ((tickCount * 7) % 9)
    const base95 = spike ? 165 : 86 + ((tickCount * 11) % 14)
    buffer.push(`10:${mm}:${ss}`, [base50, base95])
    syncLive()
  }

  const onPausedChange = (event: Event) => {
    const paused = (event as CustomEvent<{ paused: boolean }>).detail.paused
    if (paused) buffer.pause()
    else buffer.resume()
    syncLive()
  }
  liveEl.addEventListener('um-paused-change', onPausedChange)

  const onPush = () => pushNext(false)
  const onSpike = () => pushNext(true)
  let timer: ReturnType<typeof setInterval> | undefined
  const onToggleStream = () => {
    if (timer) {
      clearInterval(timer)
      timer = undefined
      streamBtn.textContent = 'Start stream (1s)'
    } else {
      timer = setInterval(() => pushNext(false), 1000)
      streamBtn.textContent = 'Stop stream'
    }
  }
  pushBtn.addEventListener('click', onPush)
  spikeBtn.addEventListener('click', onSpike)
  streamBtn.addEventListener('click', onToggleStream)

  setOptions(container.querySelector('#live-uk')!, {
    label: 'Затримка API у реальному часі',
    description: 'Стабілізована вісь Y запобігає стрибкам графіка.',
    categories: ['10:00', '10:01', '10:02', '10:03', '10:04', '10:05'],
    series: [
      { name: 'Медіана (мс)', values: [39, 41, 40, 42, 41, 43] },
      { name: '95-й перцентиль (мс)', values: [88, 91, 87, 94, 90, 92] },
    ],
    windowSize: 10,
    labels: ukrainianLabels,
  })

  const disposeRemix = mountRemix(container, 'live-chart')
  return () => {
    if (timer) clearInterval(timer)
    liveEl.removeEventListener('um-paused-change', onPausedChange)
    pushBtn.removeEventListener('click', onPush)
    spikeBtn.removeEventListener('click', onSpike)
    streamBtn.removeEventListener('click', onToggleStream)
    disposeRemix()
  }
}

export function interactiveChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Bar chart with zoom along the months and export', frame('<um-interactive-chart id="interactive-main"></um-interactive-chart>')),
    section('Localized Ukrainian area chart', frame('<um-interactive-chart id="interactive-uk" locale="uk" type="area" stacked zoomable exportable></um-interactive-chart>')),
    section('Donut chart with export', frame('<um-interactive-chart id="interactive-donut" type="donut" exportable></um-interactive-chart>')),
    remixSection,
  )
  setOptions(container.querySelector('#interactive-main')!, { ...yearlyApplications })
  setOptions(container.querySelector('#interactive-uk')!, {
    label: 'Активні слухачі за тиждень',
    description: 'Два факультети, накопичені значення',
    categories: Array.from({ length: 14 }, (_, week) => `Тиждень ${week + 1}`),
    series: [
      { name: 'Інженерія', values: [210, 228, 241, 256, 249, 262, 274, 281, 268, 290, 301, 296, 312, 325] },
      { name: 'Право', values: [120, 131, 128, 142, 150, 147, 158, 163, 171, 168, 179, 184, 181, 192] },
    ],
    labels: { ...ukLabels, ...ukrainianControls },
  })
  setOptions(container.querySelector('#interactive-donut')!, {
    label: 'Teaching load',
    description: 'Hours per semester',
    items: [{ label: 'Lectures', value: 64 }, { label: 'Seminars', value: 48 }, { label: 'Labs', value: 32 }],
  })
  return mountRemix(container, 'interactive-chart')
}

export function chartZoomPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Zoom and move with the mouse, touch, keyboard, or buttons', frame(`
      <p style="margin:0 0 0.75rem;color:var(--um-default-600);font-size:var(--um-font-size-small)">
        Hold Ctrl or ⌘ and turn the wheel, pinch with two fingers, press + − 0, or use the buttons. Drag or press Shift+Arrows to move. The plain wheel and one finger still scroll the page.
      </p>
      <um-scatter-chart id="zoom-scatter" zoomable></um-scatter-chart>
    `)),
    section('Zoom along the categories of a bar chart', frame('<um-interactive-chart id="zoom-bars" type="bar" zoomable></um-interactive-chart>')),
    section('Zoom into a treemap', frame('<um-treemap id="zoom-treemap" zoomable></um-treemap>')),
  )
  const { label, description, categories, series } = yearlyApplications
  setOptions(container.querySelector('#zoom-scatter')!, studyScatterData)
  setOptions(container.querySelector('#zoom-bars')!, { label, description, categories, series })
  setOptions(container.querySelector('#zoom-treemap')!, budgetTreemapData)
}

export function chartExportPreview(container: HTMLElement) {
  const rows = {
    columns: ['Stage', 'Count', 'Share of the first'],
    rows: admissionsFunnelData.stages.map(({ label, value }) => [label, value, (value ?? 0) / 4200]),
  }
  const csv = (locale: string) => chartTableToCsv(rows, { locale, includeBom: false }).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const pre = (text: string) => `<pre style="margin:0;padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);overflow:auto;font-size:var(--um-font-size-tiny)">${text}</pre>`

  container.innerHTML = showcase(
    section('Save as SVG, PNG, or CSV from the chart', frame('<um-funnel-chart id="export-funnel" exportable></um-funnel-chart>')),
    section('CSV for a spreadsheet in English', frame(pre(csv('en-US')))),
    section('CSV for a spreadsheet in Ukrainian: decimal comma and semicolons', frame(pre(csv('uk')))),
  )
  setOptions(container.querySelector('#export-funnel')!, admissionsFunnelData)
}
