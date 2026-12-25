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
    intro: 'Click any action below to execute the real @umstack/core/testing helpers against the mounted components on the right.',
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
    intro: 'Натисніть будь-яку дію нижче, щоб виконати справжні допоміжні функції @umstack/core/testing на змонтованих компонентах.',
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
    <um-calendar label="${copy.dateLabel}" default-focused-value="2026-05-01"></um-calendar>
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
