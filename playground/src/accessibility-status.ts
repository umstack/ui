/**
 * The accessibility status of a component page. Every "passed" comes from accessibility-evidence.json, which
 * scripts/generate-a11y-evidence.mjs writes from checks that ran. Without evidence a row is "not-checked".
 */
import evidenceData from './accessibility-evidence.json'
import { componentKeyIds, getComponentKeyboardSpec } from './accessibility-keyboard'

export type AccessibilityCheckState = 'passed' | 'not-checked' | 'not-applicable' | 'issue'

export interface AccessibilityStatusItem {
  readonly id: string
  readonly label: string
  readonly labelUk: string
  readonly state: AccessibilityCheckState
  readonly detail: string
  readonly detailUk: string
}

export interface ManualComponentRecord {
  readonly status: 'passed' | 'issue'
  readonly date?: string
  readonly tester?: string
  readonly notes?: string
}

interface ManualPlatformBucket {
  readonly runs: readonly unknown[]
  readonly components: Readonly<Record<string, ManualComponentRecord>>
}

interface ComponentEvidenceEntry {
  /** Ids of the keys that were pressed in the live preview and did what the table says. */
  readonly keyboard: readonly string[]
  /** Languages in which the page and its live preview passed the heading, region and name checks. */
  readonly structure: readonly string[]
  readonly drag: { readonly alternative: string; readonly alternativeUk: string; readonly test: string } | null
  readonly reflowException: boolean
}

type BrowserCheck = 'targetSize' | 'reflow' | 'textSpacing'

export interface AccessibilityEvidenceManifest {
  readonly browserResults: Readonly<Partial<Record<BrowserCheck, { readonly date: string; readonly components: readonly string[] }>>>
  readonly manualResults: {
    readonly voiceControl: {
      readonly windows: ManualPlatformBucket
      readonly mac: ManualPlatformBucket
    }
    readonly oneSwitchPhone: {
      readonly ios: ManualPlatformBucket
      readonly android: ManualPlatformBucket
    }
  }
  readonly components: Readonly<Record<string, ComponentEvidenceEntry>>
}

const manifest = evidenceData as unknown as AccessibilityEvidenceManifest

function summarizeManualCheck(
  slug: string,
  buckets: readonly { readonly platform: string; readonly platformUk: string; readonly bucket: ManualPlatformBucket }[],
  guidePath: string,
): Pick<AccessibilityStatusItem, 'state' | 'detail' | 'detailUk'> {
  const passed: string[] = []
  const passedUk: string[] = []
  const issues: string[] = []
  const issuesUk: string[] = []

  for (const { platform, platformUk, bucket } of buckets) {
    const record = bucket.components[slug]
    if (!record) continue
    const suffix = record.date ? ` (${record.date})` : ''
    if (record.status === 'passed') {
      passed.push(`${platform}${suffix}`)
      passedUk.push(`${platformUk}${suffix}`)
    } else if (record.status === 'issue') {
      const note = record.notes ? `: ${record.notes}` : ''
      issues.push(`${platform}${suffix}${note}`)
      issuesUk.push(`${platformUk}${suffix}${note}`)
    }
  }

  if (issues.length > 0) {
    return {
      state: 'issue',
      detail: `Manual device issues recorded on ${issues.join('; ')}.`,
      detailUk: `Зафіксовано зауваження на пристрої: ${issuesUk.join('; ')}.`,
    }
  }
  if (passed.length === buckets.length && passed.length > 0) {
    return {
      state: 'passed',
      detail: `Verified manually on ${passed.join(' and ')}.`,
      detailUk: `Перевірено вручну на ${passedUk.join(' та ')}.`,
    }
  }
  if (passed.length > 0) {
    return {
      state: 'not-checked',
      detail: `Checked on ${passed.join(', ')}; other platform not checked yet (${guidePath}).`,
      detailUk: `Перевірено на ${passedUk.join(', ')}; іншу платформу ще не перевірено (${guidePath}).`,
    }
  }
  return {
    state: 'not-checked',
    detail: `Not checked yet on real devices. Test guide: ${guidePath}.`,
    detailUk: `Ще не перевірено на реальних пристроях. Інструкція: ${guidePath}.`,
  }
}

type Result = Pick<AccessibilityStatusItem, 'state' | 'detail' | 'detailUk'>

const result = (state: AccessibilityCheckState, detail: string, detailUk: string): Result => ({ state, detail, detailUk })

function keyboardResult(slug: string, proven: readonly string[]): Result {
  const spec = getComponentKeyboardSpec(slug)
  if (spec.kind === 'undocumented') {
    return result('not-checked', 'The keys are not documented yet.', 'Клавіші ще не описано.')
  }
  if (spec.kind === 'non-interactive') {
    return result('not-applicable', 'The component handles no keys.', 'Компонент не обробляє клавіш.')
  }
  const own = [...new Set(componentKeyIds(spec))]
  if (own.length === 0) {
    return result(
      'not-checked',
      'The browser handles every key of this component. They are not tested in a real browser yet.',
      'Усі клавіші цього компонента обробляє браузер. У справжньому браузері їх ще не перевірено.',
    )
  }
  const missing = own.filter(id => !proven.includes(id))
  if (missing.length > 0) {
    return result('not-checked', 'Not every key in the table has a test.', 'Не для кожної клавіші з таблиці є тест.')
  }
  const native = spec.bindings.some(binding => binding.native)
  return result(
    'passed',
    `A test pressed every key that the component handles (${own.length}) in the Web Components example.${native ? ' Browser keys are not tested.' : ''}`,
    `Тест натиснув кожну клавішу, яку обробляє компонент (${own.length}), у прикладі Web Components.${native ? ' Клавіші браузера не перевірено.' : ''}`,
  )
}

/** Components built on the browser's own slider, which people can also click or move with keys. */
const nativeSliders = new Set(['slider', 'color-picker'])

/** Components that are dragged by the code of another component. The button that replaces the drag is tested there. */
const sharedDrag: Readonly<Record<string, string>> = {
  timetable: 'EventCalendar',
  'gantt-chart': 'EventCalendar',
  'resource-planner': 'EventCalendar',
  histogram: 'ChartZoom',
  'scatter-chart': 'ChartZoom',
  treemap: 'ChartZoom',
  'live-chart': 'ChartZoom',
  'interactive-chart': 'ChartZoom',
  'sankey-chart': 'ChartZoom',
  'candlestick-chart': 'ChartZoom',
}

function dragResult(slug: string, entry: ComponentEvidenceEntry | undefined): Result {
  if (!entry) return result('not-checked', 'Not checked yet.', 'Ще не перевірено.')
  if (entry.drag) {
    return result(
      'passed',
      `${entry.drag.alternative} Proven by a unit test of the shared code.`,
      `${entry.drag.alternativeUk} Доведено модульним тестом спільного коду.`,
    )
  }
  const source = sharedDrag[slug]
  if (source) {
    return result(
      'not-checked',
      `Has the same buttons instead of dragging as ${source}, but no test of its own.`,
      `Має такі самі кнопки замість перетягування, як ${source}, але без власного тесту.`,
    )
  }
  return nativeSliders.has(slug)
    ? result('not-applicable', 'Uses the slider of the browser, which also works with clicks and keys.', 'Використовує повзунок браузера, який працює також від натискань і клавіш.')
    : result('not-applicable', 'Nothing in the component is dragged.', 'У компоненті нічого не перетягують.')
}

function structureResult(entry: ComponentEvidenceEntry | undefined): Result {
  if (!entry) return result('not-checked', 'No result for this page.', 'Для цієї сторінки немає результату.')
  return entry.structure.includes('en') && entry.structure.includes('uk')
    ? result(
        'passed',
        'This page with its Web Components example passed in English and Ukrainian.',
        'Ця сторінка з прикладом Web Components пройшла перевірку англійською та українською.',
      )
    : result(
        'issue',
        'This page with its Web Components example does not pass the check yet.',
        'Ця сторінка з прикладом Web Components ще не проходить перевірку.',
      )
}

/** Build the accessibility status rows for any registry slug, including future ones. */
export function getComponentAccessibilityStatus(
  slug: string,
  evidence: AccessibilityEvidenceManifest = manifest,
): AccessibilityStatusItem[] {
  const entry = evidence.components[slug]
  const inBrowser = (check: BrowserCheck, note = '', noteUk = ''): Result => {
    const run = evidence.browserResults[check]
    return run?.components.includes(slug)
      ? result('passed', `Passed in a browser on ${run.date}.${note}`, `Пройдено в браузері ${run.date}.${noteUk}`)
      : result('not-checked', `The browser test exists but has no recorded result.${note}`, `Браузерний тест є, але його результат не записано.${noteUk}`)
  }
  const { voiceControl, oneSwitchPhone } = evidence.manualResults

  return [
    { id: 'keyboard-table', label: 'Keyboard', labelUk: 'Клавіатура', ...keyboardResult(slug, entry?.keyboard ?? []) },
    {
      id: 'headings-regions-names',
      label: 'Headings, page regions and spoken names',
      labelUk: 'Заголовки, області сторінки та озвучені назви',
      ...structureResult(entry),
    },
    { id: 'drag-alternative', label: 'Works without dragging', labelUk: 'Працює без перетягування', ...dragResult(slug, entry) },
    { id: 'target-size', label: 'Targets of at least 24 px', labelUk: 'Цілі щонайменше 24 px', ...inBrowser('targetSize') },
    {
      id: 'reflow-400',
      label: '400% zoom (320 px wide)',
      labelUk: 'Масштаб 400% (ширина 320 px)',
      ...(entry?.reflowException
        ? inBrowser('reflow', ' The component may scroll sideways inside its own area.', ' Компонент може прокручуватися вбік у власній області.')
        : inBrowser('reflow')),
    },
    { id: 'text-spacing', label: 'Wider letter and line spacing', labelUk: 'Збільшені відстані між літерами й рядками', ...inBrowser('textSpacing') },
    {
      id: 'visual-high-contrast-reduced-motion',
      label: 'High contrast and reduced motion pictures',
      labelUk: 'Зображення з високим контрастом і зменшеним рухом',
      ...result('not-checked', 'The picture tests exist but have no approved pictures yet.', 'Тести зображень є, але затверджених зображень ще немає.'),
    },
    {
      id: 'voice-control',
      label: 'Voice control (Windows and Mac)',
      labelUk: 'Голосове керування (Windows і Mac)',
      ...summarizeManualCheck(slug, [
        { platform: 'Windows Voice Access', platformUk: 'Windows Voice Access', bucket: voiceControl.windows },
        { platform: 'macOS Voice Control', platformUk: 'macOS Voice Control', bucket: voiceControl.mac },
      ], 'docs/accessibility/voice-control.md'),
    },
    {
      id: 'one-switch-phone',
      label: 'One-switch phone control',
      labelUk: 'Керування телефоном одним перемикачем',
      ...summarizeManualCheck(slug, [
        { platform: 'iOS Switch Control', platformUk: 'iOS Switch Control', bucket: oneSwitchPhone.ios },
        { platform: 'Android Switch Access', platformUk: 'Android Switch Access', bucket: oneSwitchPhone.android },
      ], 'docs/accessibility/switch-control.md'),
    },
  ]
}
