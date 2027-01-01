import {
  chooseInSelect,
  fillField,
  pickDate,
  selectTab,
  toggleCheckbox,
  toggleSwitch,
} from '@umstack/core/testing'
import { getLocale } from './i18n'
import { el } from './ui'

const testingCopy = {
  en: {
    intro: 'Each button runs a helper from @umstack/core/testing on the components below.',
    selectCity: 'Run chooseInSelect("Lviv")',
    pickDate: 'Run pickDate("2026-06-15")',
    selectTab: 'Run selectTab("Details")',
    toggleControls: 'Run toggleCheckbox & toggleSwitch',
    fillTitle: 'Run fillField("Release QA")',
    runAll: 'Run full scenario',
    logTitle: 'Helper call log',
    emptyLog: 'No helper calls yet. Click a button above to run one.',
    cityLabel: 'City',
    dateLabel: 'Event date',
    titleLabel: 'Event title',
    terms: 'Accept terms',
    alerts: 'Email alerts',
    overview: 'Overview',
    details: 'Details',
    overviewBody: 'Overview panel content.',
    detailsBody: 'Details panel content revealed by selectTab().',
  },
  uk: {
    intro: 'Кожна кнопка запускає функцію з @umstack/core/testing на компонентах нижче.',
    selectCity: 'Виконати chooseInSelect("Львів")',
    pickDate: 'Виконати pickDate("2026-06-15")',
    selectTab: 'Виконати selectTab("Деталі")',
    toggleControls: 'Виконати toggleCheckbox і toggleSwitch',
    fillTitle: 'Виконати fillField("Перевірка релізу")',
    runAll: 'Виконати весь сценарій',
    logTitle: 'Журнал викликів',
    emptyLog: 'Викликів ще немає. Натисніть кнопку вище, щоб запустити перевірку.',
    cityLabel: 'Місто',
    dateLabel: 'Дата події',
    titleLabel: 'Назва події',
    terms: 'Прийняти умови',
    alerts: 'Сповіщення на пошту',
    overview: 'Огляд',
    details: 'Деталі',
    overviewBody: 'Вміст вкладки огляду.',
    detailsBody: 'Вміст вкладки деталей, відкритої через selectTab().',
  },
} as const

export function testingHelpersPreview(container: HTMLElement): () => void {
  const uk = getLocale() === 'uk'
  const copy = uk ? testingCopy.uk : testingCopy.en
  const cityOptions = uk
    ? [
        { value: 'kyiv', label: 'Київ' },
        { value: 'lviv', label: 'Львів' },
        { value: 'odesa', label: 'Одеса', disabled: true },
      ]
    : [
        { value: 'kyiv', label: 'Kyiv' },
        { value: 'lviv', label: 'Lviv' },
        { value: 'odesa', label: 'Odesa', disabled: true },
      ]
  const targetCity = uk ? 'Львів' : 'Lviv'
  const targetTitle = uk ? 'Перевірка релізу' : 'Release QA'

  let disposed = false
  const logLines: string[] = []
  const logList = el('pre', {
    className: 'code-block',
    role: 'status',
    'aria-live': 'polite',
    style: 'margin: 0; white-space: pre-wrap; min-height: 5rem;',
  }, copy.emptyLog)

  function appendLog(line: string) {
    if (disposed) return
    logLines.push(line)
    logList.textContent = logLines.slice(-8).join('\n')
  }

  const stage = el('div', {
    style: 'display: grid; gap: 1rem; padding: 1rem; border: 1px solid var(--um-border-subtle, #e4e4e7); border-radius: var(--um-radius-md, 12px);',
  })
  stage.innerHTML = `
    <um-select label="${copy.cityLabel}" options='${JSON.stringify(cityOptions)}'></um-select>
    <um-calendar label="${copy.dateLabel}" focused-value="2026-05-01"></um-calendar>
    <um-tabs default-selected-key="overview">
      <um-tab-list>
        <um-tab tab-id="overview">${copy.overview}</um-tab>
        <um-tab tab-id="details">${copy.details}</um-tab>
      </um-tab-list>
      <um-tab-panel tab-id="overview">${copy.overviewBody}</um-tab-panel>
      <um-tab-panel tab-id="details">${copy.detailsBody}</um-tab-panel>
    </um-tabs>
    <div style="display: flex; flex-wrap: wrap; gap: 1rem;">
      <um-checkbox>${copy.terms}</um-checkbox>
      <um-switch>${copy.alerts}</um-switch>
    </div>
    <um-input label="${copy.titleLabel}"></um-input>
  `

  async function runAction(label: string, task: () => Promise<string>) {
    try {
      const result = await task()
      appendLog(`✓ ${label} -> ${result}`)
    } catch (error) {
      appendLog(`✗ ${label} -> ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const actions = el(
    'div',
    { style: 'display: flex; flex-wrap: wrap; gap: 0.5rem;' },
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'bordered',
      'data-size': 'sm',
      onClick: () => void runAction(`chooseInSelect("${targetCity}")`, () => chooseInSelect(stage, targetCity, { label: copy.cityLabel })),
    }, copy.selectCity),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'bordered',
      'data-size': 'sm',
      onClick: () => void runAction('pickDate("2026-06-15")', () => pickDate(stage, '2026-06-15', { label: copy.dateLabel })),
    }, copy.pickDate),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'bordered',
      'data-size': 'sm',
      onClick: () => void runAction(`selectTab("${copy.details}")`, async () => {
        const panel = await selectTab(stage, copy.details)
        return panel?.id ?? 'selected'
      }),
    }, copy.selectTab),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'bordered',
      'data-size': 'sm',
      onClick: () => void runAction('toggleCheckbox + toggleSwitch', async () => {
        const c = await toggleCheckbox(stage, copy.terms, { checked: true })
        const s = await toggleSwitch(stage, copy.alerts, { checked: true })
        return `checkbox=${c}, switch=${s}`
      }),
    }, copy.toggleControls),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'bordered',
      'data-size': 'sm',
      onClick: () => void runAction(`fillField("${targetTitle}")`, async () => {
        const input = await fillField(stage, targetTitle, { label: copy.titleLabel })
        return JSON.stringify(input.value)
      }),
    }, copy.fillTitle),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'solid',
      'data-color': 'primary',
      'data-size': 'sm',
      onClick: () => void (async () => {
        await runAction(`chooseInSelect("${targetCity}")`, () => chooseInSelect(stage, targetCity, { label: copy.cityLabel }))
        await runAction('pickDate("2026-06-15")', () => pickDate(stage, '2026-06-15', { label: copy.dateLabel }))
        await runAction(`selectTab("${copy.details}")`, async () => (await selectTab(stage, copy.details))?.id ?? 'selected')
        await runAction('toggleCheckbox', async () => String(await toggleCheckbox(stage, copy.terms, { checked: true })))
        await runAction('toggleSwitch', async () => String(await toggleSwitch(stage, copy.alerts, { checked: true })))
        await runAction(`fillField("${targetTitle}")`, async () => (await fillField(stage, targetTitle, { label: copy.titleLabel })).value)
      })(),
    }, copy.runAll),
  )

  const layout = el(
    'div',
    { style: 'display: grid; gap: 1rem;' },
    el('p', { style: 'margin: 0; color: var(--um-text-muted, #52525b);' }, copy.intro),
    actions,
    stage,
    el('div', { style: 'display: grid; gap: 0.35rem;' }, el('strong', null, copy.logTitle), logList),
  )

  container.append(layout)
  return () => {
    disposed = true
  }
}

/* ── Item 737: Large-list slow-phone benchmark page ─────────── */

interface BenchmarkRunRecord {
  component: 'Table' | 'Listbox' | 'Select'
  itemCount: number
  mountMs: number
  filterMs: number | null
  selectMs: number | null
}

const benchmarkCopy = {
  en: {
    intro: 'Measure how fast large Table, Listbox and Select lists appear and react in this browser. Open the page on a slow phone to learn how they feel there.',
    sizeLabel: 'List size',
    runTable: 'Measure Table',
    runListbox: 'Measure Listbox',
    runSelect: 'Measure Select',
    runAll: 'Run all measurements',
    copyJson: 'Copy JSON report',
    copied: 'Copied JSON report',
    copyFailed: 'Could not copy. Select the text in the box below and copy it yourself.',
    deviceTitle: 'This device',
    resultsTitle: 'Measured results (ms)',
    empty: 'Not measured yet. Press a button above.',
    colComponent: 'Component',
    colItems: 'Items',
    colMount: 'Mount + paint',
    colFilter: 'Filter',
    colSelect: 'Select item',
    running: 'Measuring…',
    done: 'Measurement complete.',
  },
  uk: {
    intro: 'Виміряйте, як швидко великі списки Table, Listbox і Select з’являються та реагують у цьому браузері. Відкрийте сторінку на повільному телефоні, щоб побачити, як вони працюють там.',
    sizeLabel: 'Розмір списку',
    runTable: 'Виміряти Table',
    runListbox: 'Виміряти Listbox',
    runSelect: 'Виміряти Select',
    runAll: 'Виміряти все',
    copyJson: 'Копіювати JSON-звіт',
    copied: 'JSON-звіт скопійовано',
    copyFailed: 'Не вдалося скопіювати. Виділіть текст у полі нижче й скопіюйте його самостійно.',
    deviceTitle: 'Цей пристрій',
    resultsTitle: 'Виміряні результати (мс)',
    empty: 'Ще не виміряно. Натисніть одну з кнопок вище.',
    colComponent: 'Компонент',
    colItems: 'Елементи',
    colMount: 'Поява на екрані',
    colFilter: 'Фільтрація',
    colSelect: 'Вибір елемента',
    running: 'Вимірювання…',
    done: 'Вимірювання завершено.',
  },
} as const

function nextPaint(): Promise<void> {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

function roundMs(value: number): number {
  return Math.round(value * 10) / 10
}

export function listBenchmarkPreview(container: HTMLElement): () => void {
  const uk = getLocale() === 'uk'
  const copy = uk ? benchmarkCopy.uk : benchmarkCopy.en
  let disposed = false
  let itemCount = 1000
  const runs: BenchmarkRunRecord[] = []

  const statusEl = el('p', {
    role: 'status',
    'aria-live': 'polite',
    'data-benchmark-status': 'idle',
    style: 'margin: 0; font-weight: 500;',
  }, copy.empty)

  const tbody = el('tbody')
  const jsonPre = el('pre', {
    className: 'code-block',
    'data-benchmark-json': '',
    style: 'margin: 0; max-height: 12rem; overflow: auto;',
  }, '{}')

  const stage = el('div', {
    style: 'max-height: 280px; overflow: auto; border: 1px solid var(--um-border-subtle, #e4e4e7); border-radius: var(--um-radius-md, 12px); padding: 0.75rem;',
  })

  const navInfo = navigator as Navigator & { deviceMemory?: number; userAgentData?: { mobile?: boolean } }
  const deviceInfo = {
    // What the browser says about itself. A desktop browser that emulates a phone says the same.
    mobile: navInfo.userAgentData?.mobile ?? /Mobi|Android/i.test(navigator.userAgent),
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    deviceMemoryGb: navInfo.deviceMemory ?? null,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    devicePixelRatio: window.devicePixelRatio ?? 1,
  }

  function refreshReport() {
    if (disposed) return
    tbody.replaceChildren(
      ...runs.map(run =>
        el(
          'tr',
          null,
          el('td', null, run.component),
          el('td', null, String(run.itemCount)),
          el('td', null, `${run.mountMs} ms`),
          el('td', null, run.filterMs === null ? '—' : `${run.filterMs} ms`),
          el('td', null, run.selectMs === null ? '—' : `${run.selectMs} ms`),
        ),
      ),
    )
    jsonPre.textContent = JSON.stringify({
      measuredAt: new Date().toISOString(),
      device: deviceInfo,
      runs,
    }, null, 2)
  }

  async function measureTable(count: number): Promise<BenchmarkRunRecord> {
    stage.replaceChildren()
    const rows = Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `Course #${i + 1} — ${i % 3 === 0 ? 'Algorithms' : i % 3 === 1 ? 'Systems' : 'Design'}`,
      credits: (i % 6) + 1,
    }))

    const row = (cells: string[], tag: string) => {
      const element = document.createElement('um-table-row')
      element.append(...cells.map(text => {
        const cell = document.createElement(tag)
        cell.textContent = text
        return cell
      }))
      return element
    }

    const t0 = performance.now()
    const table = document.createElement('um-table')
    table.setAttribute('aria-label', 'Benchmark courses')
    const header = document.createElement('um-table-header')
    header.append(row(['ID', 'Course', 'Credits'], 'um-table-column'))
    const body = document.createElement('um-table-body')
    const elements = rows.map(({ id, name, credits }) => row([String(id), name, String(credits)], 'um-table-cell'))
    body.append(...elements)
    table.append(header, body)
    stage.append(table)
    await nextPaint()
    const mountMs = roundMs(performance.now() - t0)

    const tf0 = performance.now()
    table.querySelector('tbody')!.replaceChildren(...elements.filter((_, index) => rows[index]!.name.includes('Algorithms')))
    await nextPaint()
    const filterMs = roundMs(performance.now() - tf0)

    return { component: 'Table', itemCount: count, mountMs, filterMs, selectMs: null }
  }

  async function measureListbox(count: number): Promise<BenchmarkRunRecord> {
    stage.replaceChildren()
    const t0 = performance.now()
    const listbox = document.createElement('um-listbox')
    listbox.setAttribute('label', 'Benchmark items')
    listbox.setAttribute('selection-mode', 'single')
    const frag = document.createDocumentFragment()
    for (let i = 0; i < count; i++) {
      const item = document.createElement('um-listbox-item')
      item.setAttribute('value', `item-${i}`)
      item.textContent = `Option ${i + 1}`
      frag.append(item)
    }
    listbox.append(frag)
    stage.append(listbox)
    await nextPaint()
    const mountMs = roundMs(performance.now() - t0)

    const ts0 = performance.now()
    const target = listbox.querySelector<HTMLElement>('[role="option"]')
    target?.click()
    await nextPaint()
    const selectMs = roundMs(performance.now() - ts0)

    return { component: 'Listbox', itemCount: count, mountMs, filterMs: null, selectMs }
  }

  async function measureSelect(count: number): Promise<BenchmarkRunRecord> {
    stage.replaceChildren()
    const options = Array.from({ length: count }, (_, i) => ({ value: `v-${i}`, label: `Item ${i + 1}` }))
    const t0 = performance.now()
    const select = document.createElement('um-select')
    select.setAttribute('label', 'Large select')
    select.setAttribute('options', JSON.stringify(options))
    stage.append(select)
    await nextPaint()
    const mountMs = roundMs(performance.now() - t0)

    const ts0 = performance.now()
    const native = select.querySelector('select')
    if (native) {
      native.value = `v-${Math.min(count - 1, 50)}`
      native.dispatchEvent(new Event('change', { bubbles: true }))
    }
    await nextPaint()
    const selectMs = roundMs(performance.now() - ts0)

    return { component: 'Select', itemCount: count, mountMs, filterMs: null, selectMs }
  }

  async function execute(...measures: ((count: number) => Promise<BenchmarkRunRecord>)[]) {
    // A second run at the same time would slow down the first one.
    if (statusEl.getAttribute('data-benchmark-status') === 'running') return
    statusEl.setAttribute('data-benchmark-status', 'running')
    statusEl.textContent = copy.running
    for (const measure of measures) {
      runs.push(await measure(itemCount))
      if (disposed) return
    }
    refreshReport()
    statusEl.setAttribute('data-benchmark-status', 'done')
    statusEl.textContent = copy.done
  }

  const sizeSelect = el(
    'select',
    {
      className: 'select-native',
      'aria-label': copy.sizeLabel,
      onChange(event: Event) {
        itemCount = Number((event.target as HTMLSelectElement).value)
      },
    },
    el('option', { value: '200' }, '200'),
    el('option', { value: '1000', selected: 'selected' }, '1,000'),
    el('option', { value: '3000' }, '3,000'),
  ) as HTMLSelectElement
  sizeSelect.value = '1000'

  const controls = el(
    'div',
    { style: 'display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;' },
    el('label', { style: 'display: inline-flex; align-items: center; gap: 0.4rem;' }, el('span', null, copy.sizeLabel), sizeSelect),
    el('button', { type: 'button', className: 'btn', 'data-variant': 'bordered', 'data-size': 'sm', onClick: () => void execute(measureTable) }, copy.runTable),
    el('button', { type: 'button', className: 'btn', 'data-variant': 'bordered', 'data-size': 'sm', onClick: () => void execute(measureListbox) }, copy.runListbox),
    el('button', { type: 'button', className: 'btn', 'data-variant': 'bordered', 'data-size': 'sm', onClick: () => void execute(measureSelect) }, copy.runSelect),
    el('button', { type: 'button', className: 'btn', 'data-variant': 'solid', 'data-color': 'primary', 'data-size': 'sm', 'data-benchmark-run-all': '', onClick: () => void execute(measureTable, measureListbox, measureSelect) }, copy.runAll),
    el('button', {
      type: 'button',
      className: 'btn',
      'data-variant': 'flat',
      'data-size': 'sm',
      onClick: () => void (async () => {
        try {
          await navigator.clipboard.writeText(jsonPre.textContent ?? '{}')
          statusEl.textContent = copy.copied
        } catch {
          statusEl.textContent = copy.copyFailed
        }
      })(),
    }, copy.copyJson),
  )

  const table = el(
    'table',
    { className: 'table' },
    el('thead', null, el('tr', null,
      el('th', null, copy.colComponent),
      el('th', null, copy.colItems),
      el('th', null, copy.colMount),
      el('th', null, copy.colFilter),
      el('th', null, copy.colSelect),
    )),
    tbody,
  )

  const deviceSummary = el(
    'p',
    { style: 'margin: 0; font-size: 0.875rem; color: var(--um-text-muted, #52525b);' },
    `${copy.deviceTitle}: ${deviceInfo.viewport} · cores=${deviceInfo.hardwareConcurrency ?? '?'} · RAM=${deviceInfo.deviceMemoryGb ?? '?'} GB`,
  )

  container.append(
    el('div', { style: 'display: grid; gap: 1rem;' },
      el('p', { style: 'margin: 0; color: var(--um-text-muted, #52525b);' }, copy.intro),
      deviceSummary,
      controls,
      statusEl,
      stage,
      el('div', { style: 'display: grid; gap: 0.5rem;' }, el('strong', null, copy.resultsTitle),
        el('div', { style: 'overflow-x: auto;', tabindex: '0', role: 'group', 'aria-label': copy.resultsTitle }, table)),
      jsonPre,
    ),
  )

  return () => {
    disposed = true
  }
}
