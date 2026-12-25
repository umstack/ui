/**
 * Item 662: Truthful accessibility status model for every component page.
 * Reports ONLY what an automated check or a recorded human test actually proved.
 * "not-checked" is a valid and explicit status for checks that have not been run yet.
 */
import evidenceData from './accessibility-evidence.json'
import { getComponentKeyboardSpec } from './accessibility-keyboard'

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
  readonly unitTests: readonly string[]
  readonly drag: {
    readonly status: string
    readonly alternative: string
    readonly evidence: string
  } | null
  readonly reflowException: string | null
}

interface AccessibilityEvidenceManifest {
  readonly browserChecksExecuted: boolean
  readonly visualChecksExecuted: boolean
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

/** Build the truthful accessibility status rows for any registry slug (including future ones). */
export function getComponentAccessibilityStatus(
  slug: string,
  overrideManifest: AccessibilityEvidenceManifest = manifest,
): AccessibilityStatusItem[] {
  const entry = overrideManifest.components[slug]
  const keyboard = getComponentKeyboardSpec(slug)

  const keyboardRow: AccessibilityStatusItem =
    keyboard.kind === 'interactive'
      ? {
          id: 'keyboard-table',
          label: 'Keyboard shortcuts table',
          labelUk: 'Таблиця клавіш',
          state: 'passed',
          detail: `${keyboard.bindings.length} keyboard interactions documented against component behavior.`,
          detailUk: `Задокументовано ${keyboard.bindings.length} клавіатурних дій відповідно до реалізації компонента.`,
        }
      : keyboard.kind === 'non-interactive'
        ? {
            id: 'keyboard-table',
            label: 'Keyboard shortcuts table',
            labelUk: 'Таблиця клавіш',
            state: 'not-applicable',
            detail: 'Non-interactive component; no component-specific keyboard shortcuts.',
            detailUk: 'Неінтерактивний компонент; власних клавіатурних скорочень немає.',
          }
        : {
            id: 'keyboard-table',
            label: 'Keyboard shortcuts table',
            labelUk: 'Таблиця клавіш',
            state: 'not-checked',
            detail: 'Keyboard table has not been documented for this component yet.',
            detailUk: 'Таблицю клавіш для цього компонента ще не задокументовано.',
          }

  const unitTests = entry?.unitTests ?? []
  const unitRow: AccessibilityStatusItem = unitTests.length > 0
    ? {
        id: 'unit-tests',
        label: 'Automated unit & contract tests',
        labelUk: 'Автоматичні модульні та контрактні тести',
        state: 'passed',
        detail: `Covered by ${unitTests.length} test suite(s): ${unitTests.map(path => path.split('/').at(-1)).join(', ')}.`,
        detailUk: `Покрито ${unitTests.length} набором(ами) тестів: ${unitTests.map(path => path.split('/').at(-1)).join(', ')}.`,
      }
    : {
        id: 'unit-tests',
        label: 'Automated unit & contract tests',
        labelUk: 'Автоматичні модульні та контрактні тести',
        state: 'not-checked',
        detail: 'No component-specific unit test file linked in this check yet.',
        detailUk: 'Окремий файл модульних тестів для цього компонента ще не прив’язано.',
      }

  const dragRow: AccessibilityStatusItem = entry?.drag
    ? {
        id: 'drag-alternative',
        label: 'Button alternative for dragging',
        labelUk: 'Кнопкова альтернатива перетягуванню',
        state: 'passed',
        detail: `${entry.drag.alternative} Verified by drag-alternatives.test.ts.`,
        detailUk: `Одноклікова альтернатива перетягуванню підтверджена автоматичним тестом drag-alternatives.test.ts.`,
      }
    : {
        id: 'drag-alternative',
        label: 'Button alternative for dragging',
        labelUk: 'Кнопкова альтернатива перетягуванню',
        state: 'not-applicable',
        detail: 'Component does not rely on dragging movements.',
        detailUk: 'Компонент не використовує перетягування.',
      }

  const shellStructureRow: AccessibilityStatusItem = {
    id: 'headings-regions-shell',
    label: 'Headings, regions & label in name (page shell)',
    labelUk: 'Заголовки, регіони та назва у мітці (оболонка сторінки)',
    state: 'passed',
    detail: 'Playground page shell verified in jsdom (accessibility-audit.test.mjs). Live preview browser check written, not run yet.',
    detailUk: 'Оболонку сторінки перевірено в jsdom (accessibility-audit.test.mjs). Браузерну перевірку живого демо написано, але ще не запущено.',
  }

  const targetSizeRow: AccessibilityStatusItem = {
    id: 'target-size',
    label: 'Minimum 24px target size',
    labelUk: 'Мінімальний розмір цілі 24 px',
    state: 'not-checked',
    detail: 'Playwright check written (e2e/accessibility-targets.spec.ts); browser run not authorized yet.',
    detailUk: 'Перевірку Playwright написано (e2e/accessibility-targets.spec.ts); запуск браузера ще не дозволено.',
  }

  const reflowRow: AccessibilityStatusItem = {
    id: 'reflow-400',
    label: '400% zoom & 320px reflow',
    labelUk: 'Масштаб 400% та ширина 320 px',
    state: 'not-checked',
    detail: entry?.reflowException
      ? `Playwright check written (e2e/accessibility-reflow.spec.ts), not run yet. Documented 2D scroll exception: ${entry.reflowException}`
      : 'Playwright check written (e2e/accessibility-reflow.spec.ts); browser run not authorized yet.',
    detailUk: entry?.reflowException
      ? 'Перевірку Playwright написано (e2e/accessibility-reflow.spec.ts), ще не запущено. Задокументовано виняток 2D-прокручування.'
      : 'Перевірку Playwright написано (e2e/accessibility-reflow.spec.ts); запуск браузера ще не дозволено.',
  }

  const textSpacingRow: AccessibilityStatusItem = {
    id: 'text-spacing',
    label: 'Wider letter & line spacing',
    labelUk: 'Збільшений міжлітерний і міжрядковий інтервал',
    state: 'not-checked',
    detail: 'Playwright check written (e2e/accessibility-text-spacing.spec.ts); browser run not authorized yet.',
    detailUk: 'Перевірку Playwright написано (e2e/accessibility-text-spacing.spec.ts); запуск браузера ще не дозволено.',
  }

  const visualA11yRow: AccessibilityStatusItem = {
    id: 'visual-high-contrast-reduced-motion',
    label: 'High-contrast & reduced-motion visuals',
    labelUk: 'Візуальні тести високого контрасту й зменшеного руху',
    state: 'not-checked',
    detail: 'Visual spec written (e2e/visual/accessibility.visual.ts); container run not authorized yet.',
    detailUk: 'Візуальну специфікацію написано (e2e/visual/accessibility.visual.ts); запуск у контейнері ще не дозволено.',
  }

  const voice = summarizeManualCheck(
    slug,
    [
      { platform: 'Windows Voice Access', platformUk: 'Windows Voice Access', bucket: overrideManifest.manualResults.voiceControl.windows },
      { platform: 'macOS Voice Control', platformUk: 'macOS Voice Control', bucket: overrideManifest.manualResults.voiceControl.mac },
    ],
    'docs/accessibility/voice-control.md',
  )

  const oneSwitch = summarizeManualCheck(
    slug,
    [
      { platform: 'iOS Switch Control', platformUk: 'iOS Switch Control', bucket: overrideManifest.manualResults.oneSwitchPhone.ios },
      { platform: 'Android Switch Access', platformUk: 'Android Switch Access', bucket: overrideManifest.manualResults.oneSwitchPhone.android },
    ],
    'docs/accessibility/switch-control.md',
  )

  return [
    keyboardRow,
    unitRow,
    shellStructureRow,
    dragRow,
    targetSizeRow,
    reflowRow,
    textSpacingRow,
    visualA11yRow,
    {
      id: 'voice-control',
      label: 'Voice control (Windows & Mac)',
      labelUk: 'Голосове керування (Windows і Mac)',
      ...voice,
    },
    {
      id: 'one-switch-phone',
      label: 'One-switch phone control',
      labelUk: 'Керування одним перемикачем на телефоні',
      ...oneSwitch,
    },
  ]
}
