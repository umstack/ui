import {
  AdoptedStyleManager,
  HistoryDirectionTracker,
  PopoverSourceTracker,
  SearchHighlightController,
  connectCommandInvokerFallback,
  createSvgIcon,
  createTrustedHtmlPolicy,
  detectBrowserFeatures,
  runViewTransition,
  syncContainerStyleFallback,
  type BrowserFeatureEnv,
} from '@umstack/core'
import { browserFeatureCatalog } from './browser-feature-catalog'
import { getContentLocale } from './i18n'
import { runScopedRegistryTrial } from './scoped-registry-trial'
import { el } from './ui'
import './browser-features-previews.css'

export interface BrowserFeaturesPreviewOptions {
  /** Optional feature environment override for deterministic tests. */
  env?: BrowserFeatureEnv
}

interface FeatureCopy {
  nativeBadge: string
  fallbackBadge: string
  summaryTitle: string
  summaryIntro: string
  usingNative: (name: string) => string
  usingFallback: (name: string) => string
  forceFallbackLabel: string
}

function getCopy(uk: boolean): FeatureCopy {
  return uk
    ? {
        nativeBadge: 'Підтримується',
        fallbackBadge: 'Запасний варіант',
        summaryTitle: 'Що підтримує ваш браузер',
        summaryIntro: 'Кожен приклад нижче працює у вашому браузері й показує, чи є в ньому потрібна можливість. Поруч указано перші версії браузерів, де вона доступна повністю.',
        usingNative: name => `Ваш браузер підтримує ${name}.`,
        usingFallback: name => `Ваш браузер не підтримує ${name}, тому працює запасний варіант.`,
        forceFallbackLabel: 'Показати запасний варіант',
      }
    : {
        nativeBadge: 'Supported',
        fallbackBadge: 'Fallback',
        summaryTitle: 'What your browser supports',
        summaryIntro: 'Every example below runs in your browser and shows whether it has the feature. The versions are the first ones with the whole feature.',
        usingNative: name => `Your browser supports ${name}.`,
        usingFallback: name => `Your browser does not support ${name}, so the fallback runs.`,
        forceFallbackLabel: 'Show the fallback',
      }
}

function statusPill(supported: boolean, copy: FeatureCopy): HTMLElement {
  return el('span', {
    className: 'bf-pill',
    'data-mode': supported ? 'native' : 'fallback',
  }, supported ? copy.nativeBadge : copy.fallbackBadge)
}

function demoSection(
  id: string,
  title: string,
  supported: boolean,
  featureName: string,
  copy: FeatureCopy,
  ...children: HTMLElement[]
): HTMLElement {
  return el('section', { className: 'showcase__section', id: `bf-section-${id}` },
    el('h3', { className: 'showcase__label' }, title),
    el('div', { className: 'bf-stack' },
      el('div', { className: 'bf-feature-head' },
        el('p', { className: 'bf-feature-note' }, supported ? copy.usingNative(featureName) : copy.usingFallback(featureName)),
        statusPill(supported, copy),
      ),
      ...children,
    ),
  )
}

export function browserFeaturesPreview(
  container: HTMLElement,
  options: BrowserFeaturesPreviewOptions = {},
): () => void {
  const uk = getContentLocale() === 'uk'
  const copy = getCopy(uk)
  const support = detectBrowserFeatures(options.env)
  const cleanups: (() => void)[] = []

  const root = el('div', { className: 'showcase bf-grid' })

  // ── Summary matrix ────────────────────────────────────────────────────────
  const summaryCards = browserFeatureCatalog.map(item =>
    el('div', { className: 'bf-summary-item', 'data-feature-summary': item.id },
      el('span', { className: 'bf-summary-name' }, item.name, el('small', null, item.support)),
      statusPill(support[item.id], copy),
    ),
  )
  root.append(
    el('section', { className: 'showcase__section', id: 'bf-summary' },
      el('h3', { className: 'showcase__label' }, copy.summaryTitle),
      el('div', { className: 'bf-stack' },
        el('p', { className: 'bf-feature-note' }, copy.summaryIntro),
        el('div', { className: 'bf-summary' }, ...summaryCards),
      ),
    ),
  )

  // ── 685: CSS @scope ───────────────────────────────────────────────────────
  const outerCard = el('div', { className: 'card', 'data-radius': 'none', 'data-shadow': 'sm' },
    el('div', { className: 'card-header' }, uk ? 'Зовнішня картка (radius="none")' : 'Outer Card (radius="none")'),
    el('div', { className: 'card-body' },
      el('div', { className: 'card', 'data-radius': 'lg', 'data-shadow': 'md' },
        el('div', { className: 'card-header' }, uk ? 'Вкладена картка (radius="lg")' : 'Nested Card (radius="lg")'),
        el('div', { className: 'card-body' },
          uk
            ? 'Вкладена картка зберігає власний радіус, хоч який радіус має зовнішня.'
            : 'The nested card keeps its own radius, whatever the outer card uses.',
        ),
        el('div', { className: 'card-footer' },
          el('div', { className: 'bf-scope-stop-zone', 'data-um-scope-stop': '' },
            uk ? 'Вміст застосунку з data-um-scope-stop: правила вкладеної картки сюди не діють' : 'Application content with data-um-scope-stop: the rules for nested cards stop here',
          ),
        ),
      ),
    ),
  )
  const radiusSelect = el('select', {
    className: 'bf-native-select',
    'aria-label': uk ? 'Радіус зовнішньої картки' : 'Outer card radius',
    onChange: (event: Event) => {
      outerCard.setAttribute('data-radius', (event.target as HTMLSelectElement).value)
    },
  },
    el('option', { value: 'none' }, 'none'),
    el('option', { value: 'sm' }, 'sm'),
    el('option', { value: 'md' }, 'md'),
    el('option', { value: 'lg' }, 'lg'),
  ) as HTMLSelectElement
  radiusSelect.value = 'none'

  root.append(
    demoSection('685', uk ? 'Ізоляція стилів через @scope' : 'Component isolation with @scope', support['css-scope'], '@scope', copy,
      el('div', { className: 'bf-controls' },
        el('label', { className: 'bf-select-label' }, uk ? 'Радіус зовнішньої картки:' : 'Outer card radius:', radiusSelect),
      ),
      outerCard,
    ),
  )

  // ── 686: Container style queries ──────────────────────────────────────────
  const sqZone = el('div', { className: 'bf-style-query-zone', 'data-um-variant': 'flat', 'data-um-color': 'primary' })
  sqZone.style.setProperty('--um-variant', 'flat')
  sqZone.style.setProperty('--um-color', 'primary')
  const sqModeOut = el('output', { className: 'bf-output', id: 'bf-sq-mode' })

  const sqChildren = el('div', { className: 'bf-row' },
    el('span', { className: 'chip' }, el('span', { className: 'chip-content' }, uk ? 'Від контейнера' : 'From the container')),
    el('span', { className: 'chip', 'data-color': 'danger', 'data-variant': 'solid' },
      el('span', { className: 'chip-content' }, uk ? 'Власний колір' : 'Own color'),
    ),
  )
  const sqBadge = el('div', { className: 'badge-wrapper' },
    el('span', { className: 'bf-badge-anchor' }, uk ? 'Повідомлення' : 'Messages'),
    el('span', { className: 'badge', 'data-size': 'md', 'data-placement': 'top-right' }, '12'),
  )
  sqChildren.append(sqBadge)
  sqZone.append(sqChildren, el('p', { className: 'bf-feature-note' }, uk
    ? 'Перший чип і лічильник беруть варіант і колір від контейнера. Другий чип має власні.'
    : 'The first chip and the badge take their variant and color from the container. The second chip has its own.'))

  let sqHandle = syncContainerStyleFallback(sqZone, { env: options.env })
  const updateSqStatus = () => {
    sqModeOut.textContent = sqHandle.mode === 'native'
      ? (uk ? 'Режим: нативний @container style(--um-*)' : 'Mode: native @container style(--um-*)')
      : (uk ? 'Режим: запасний data-um-style-* через syncContainerStyleFallback' : 'Mode: fallback data-um-style-* via syncContainerStyleFallback')
  }
  updateSqStatus()

  const sqVariantSel = el('select', {
    className: 'bf-native-select',
    'aria-label': uk ? 'Варіант контейнера' : 'Parent variant',
    onChange: (event: Event) => {
      const value = (event.target as HTMLSelectElement).value
      sqZone.dataset.umVariant = value
      sqZone.style.setProperty('--um-variant', value)
      sqHandle.sync()
    },
  }, ...['flat', 'bordered', 'faded', 'light', 'solid'].map(v => el('option', { value: v }, v))) as HTMLSelectElement

  const sqColorSel = el('select', {
    className: 'bf-native-select',
    'aria-label': uk ? 'Колір контейнера' : 'Parent color',
    onChange: (event: Event) => {
      const value = (event.target as HTMLSelectElement).value
      sqZone.dataset.umColor = value
      sqZone.style.setProperty('--um-color', value)
      sqHandle.sync()
    },
  }, ...['primary', 'secondary', 'success', 'warning', 'danger', 'default'].map(v => el('option', { value: v }, v))) as HTMLSelectElement

  const sqForceCb = el('input', {
    type: 'checkbox',
    onChange: (event: Event) => {
      sqHandle.dispose()
      sqHandle = syncContainerStyleFallback(sqZone, {
        forceFallback: (event.target as HTMLInputElement).checked,
        env: options.env,
      })
      updateSqStatus()
    },
  }) as HTMLInputElement

  cleanups.push(() => sqHandle.dispose())

  root.append(
    demoSection('686', uk ? 'Варіанти від батька (Container Style Queries)' : 'Parent variants via container style queries', support['container-style-queries'], 'container style queries', copy,
      el('div', { className: 'bf-controls' },
        el('label', { className: 'bf-select-label' }, '--um-variant:', sqVariantSel),
        el('label', { className: 'bf-select-label' }, '--um-color:', sqColorSel),
        el('label', { className: 'bf-checkbox-label' }, sqForceCb, copy.forceFallbackLabel),
      ),
      sqZone,
      sqModeOut,
    ),
  )

  // ── 687: CSS Custom Highlight API ─────────────────────────────────────────
  const hlPassage = el('div', { className: 'bf-highlight-passage', id: 'bf-hl-passage' },
    el('p', null, 'Design systems work best when native HTML controls stay accessible and fast across browsers.'),
    el('p', null, 'Обʼєкт курсу «Проєктування інтерфейсів» містить ганок для швидкого пошуку без зайвих елементів DOM.'),
  )
  const hlInput = el('input', {
    id: 'bf-hl-input',
    type: 'search',
    className: 'bf-native-select',
    value: uk ? 'обєкт ганок' : 'native browsers',
    'aria-label': uk ? 'Пошукові слова для підсвічування' : 'Search words to highlight',
  }) as HTMLInputElement
  const hlForceCb = el('input', { type: 'checkbox', id: 'bf-hl-force' }) as HTMLInputElement
  const hlStatus = el('output', { className: 'bf-output', id: 'bf-hl-status', 'aria-live': 'polite' })

  let hlController = new SearchHighlightController(hlPassage, { env: options.env })
  const runHighlight = () => {
    const res = hlController.update(hlInput.value)
    const marks = hlPassage.querySelectorAll('mark.um-search-mark').length
    hlStatus.textContent = uk
      ? `Збігів: ${res.count} · Режим: ${res.mode === 'native' ? 'CSS.highlights (0 тегів <mark>)' : `запасний (<mark>: ${marks})`}`
      : `Matches: ${res.count} · Mode: ${res.mode === 'native' ? 'CSS.highlights (0 <mark> elements)' : `fallback (<mark> elements: ${marks})`}`
  }
  hlInput.addEventListener('input', runHighlight)
  hlForceCb.addEventListener('change', () => {
    hlController.dispose()
    hlController = new SearchHighlightController(hlPassage, {
      forceFallback: hlForceCb.checked,
      env: options.env,
    })
    runHighlight()
  })
  runHighlight()
  cleanups.push(() => hlController.dispose())

  root.append(
    demoSection('687', uk ? 'Підсвічування пошуку через CSS.highlights' : 'Search highlights with CSS.highlights', support['custom-highlights'], 'CSS.highlights', copy,
      el('div', { className: 'bf-controls' },
        hlInput,
        el('label', { className: 'bf-checkbox-label' }, hlForceCb, copy.forceFallbackLabel),
      ),
      hlPassage,
      hlStatus,
    ),
  )

  // ── 688: Invoker Commands (commandfor / command) ──────────────────────────
  const cmdZone = el('div', { className: 'bf-stack' })
  const cmdDialogId = 'bf-command-modal-dialog'
  const cmdOpenBtn = el('button', {
    type: 'button',
    id: 'bf-cmd-open',
    className: 'btn',
    'data-variant': 'solid',
    'data-color': 'primary',
    'data-size': 'sm',
    commandfor: cmdDialogId,
    command: 'show-modal',
  }, uk ? 'Відкрити діалог' : 'Open dialog')
  const cmdModal = el('um-modal', { 'dialog-id': cmdDialogId, size: 'sm' },
    el('um-modal-header', null, uk ? 'Діалог без власного скрипту' : 'Dialog without a script of its own'),
    el('um-modal-body', null,
      el('p', null, uk
        ? 'Кнопка відкрила його через commandfor і command="show-modal". «Готово» закриває його через command="close".'
        : 'A button opened it with commandfor and command="show-modal". Done closes it with command="close".'),
    ),
    el('um-modal-footer', null,
      el('button', {
        type: 'button',
        className: 'btn',
        'data-variant': 'flat',
        'data-size': 'sm',
        commandfor: cmdDialogId,
        command: 'close',
        value: 'done',
      }, uk ? 'Готово' : 'Done'),
    ),
  )
  const cmdStatus = el('output', { className: 'bf-output', id: 'bf-cmd-status', 'aria-live': 'polite' })
  const cmdFallback = connectCommandInvokerFallback(cmdZone, { env: options.env })
  cmdStatus.textContent = cmdFallback.mode === 'native'
    ? (uk ? 'Команди виконує сам браузер.' : 'The browser runs the commands itself.')
    : (uk ? 'Команди виконує connectCommandInvokerFallback().' : 'connectCommandInvokerFallback() runs the commands.')
  cmdModal.addEventListener('um-open-change', event => {
    const detail = (event as CustomEvent<{ open: boolean; source?: Element | null }>).detail
    const sourceId = detail.source?.id || detail.source?.tagName.toLowerCase() || '—'
    cmdStatus.textContent = uk
      ? `Стан діалогу: ${detail.open ? 'відкрито' : 'закрито'} · Джерело: ${sourceId} · Режим: ${cmdFallback.mode}`
      : `Dialog state: ${detail.open ? 'open' : 'closed'} · Source: ${sourceId} · Mode: ${cmdFallback.mode}`
  })
  cmdZone.append(el('div', { className: 'bf-row' }, cmdOpenBtn), cmdModal, cmdStatus)
  cleanups.push(() => cmdFallback.dispose())

  root.append(
    demoSection('688', uk ? 'Відкриття діалогу кнопкою без скрипту' : 'Open a dialog from a button without a script', support['command-invoker'], 'commandfor / command', copy,
      cmdZone,
    ),
  )

  // ── 689: CSS :open pseudo-class ───────────────────────────────────────────
  const openDetails = el('details', { className: 'accordion-item', id: 'bf-open-details' },
    el('summary', { className: 'accordion-trigger' },
      el('span', { className: 'accordion-title-wrapper' },
        el('span', { className: 'accordion-title' }, uk ? 'Докладніше' : 'Details'),
      ),
      el('span', { className: 'accordion-trigger-icon', 'aria-hidden': 'true' }, '‹'),
    ),
    el('div', { className: 'accordion-content' },
      uk
        ? 'Стрілку повертає селектор :is(:open, [open]). Старіший браузер пропускає :open і використовує [open].'
        : 'The selector :is(:open, [open]) turns the arrow. An older browser skips :open and uses [open].',
    ),
  )
  root.append(
    demoSection('689', uk ? 'Стан :open' : 'The :open state', support['open-pseudo'], ':open', copy,
      el('div', { className: 'accordion', 'data-variant': 'bordered' }, openDetails),
    ),
  )

  // ── 690: ToggleEvent.source ───────────────────────────────────────────────
  const popId = 'bf-shared-popover'
  const popStatus = el('output', { className: 'bf-output', id: 'bf-popover-source-status', 'aria-live': 'polite' },
    uk ? 'Натисніть будь-яку з трьох кнопок, щоб відкрити спільний поповер.' : 'Click any of the three buttons to open the shared popover.',
  )
  const popTitle = el('strong', { id: 'bf-shared-popover-title' }, uk ? 'Спільний поповер' : 'Shared popover')
  const sharedPop = el('div', { id: popId, className: 'popover', popover: 'auto', role: 'dialog' },
    popTitle,
    el('p', { className: 'bf-feature-note' }, uk
      ? 'Один елемент popover обслуговує кілька кнопок і знає, яка саме його відкрила.'
      : 'One popover element serves multiple triggers and knows which button opened it.'),
  )
  const popButtons = [
    { id: 'bf-pop-btn-syllabus', en: 'Syllabus', uk: 'Силабус' },
    { id: 'bf-pop-btn-grading', en: 'Grading', uk: 'Оцінювання' },
    { id: 'bf-pop-btn-hours', en: 'Office hours', uk: 'Консультації' },
  ].map(item => el('button', {
    type: 'button',
    id: item.id,
    className: 'btn',
    'data-variant': 'bordered',
    'data-size': 'sm',
    popovertarget: popId,
  }, uk ? item.uk : item.en))

  const popWrap = el('div', { className: 'bf-stack' },
    el('div', { className: 'bf-row' }, ...popButtons),
    sharedPop,
    popStatus,
  )
  const sourceTracker = new PopoverSourceTracker(sharedPop, {
    restoreFocus: true,
    env: options.env,
    onToggle: ({ open, source, mode }) => {
      const label = source?.textContent?.trim() || '—'
      if (open) popTitle.textContent = uk ? `Відкрито з кнопки: ${label}` : `Opened by: ${label}`
      popStatus.textContent = uk
        ? `${open ? 'Відкрито' : 'Закрито'} · Кнопка: ${label} · Режим: ${mode === 'native' ? 'ToggleEvent.source' : 'запасний трекер'}`
        : `${open ? 'Opened' : 'Closed'} · Trigger: ${label} · Mode: ${mode === 'native' ? 'ToggleEvent.source' : 'fallback tracker'}`
    },
  })
  cleanups.push(sourceTracker.connect(popWrap))

  root.append(
    demoSection('690', uk ? 'Визначення кнопки відкриття через ToggleEvent.source' : 'Identifying popover trigger via ToggleEvent.source', support['toggle-event-source'], 'ToggleEvent.source', copy,
      popWrap,
    ),
  )

  // ── 691: Strict CSP & Trusted Types ───────────────────────────────────────
  const cspSvg = createSvgIcon({
    className: 'bf-csp-icon',
    viewBox: '0 0 24 24',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    children: [
      { tag: 'path', attrs: { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' } },
      { tag: 'path', attrs: { d: 'm9 12 2 2 4-4' } },
    ],
  })
  const ttPolicy = createTrustedHtmlPolicy('umstack-playground-demo', undefined, options.env)
  const cspInput = el('input', {
    id: 'bf-csp-input',
    type: 'text',
    className: 'bf-native-select',
    value: '<img src=x onerror="alert(1)">',
    'aria-label': uk ? 'Небезпечний рядок для перевірки Trusted Types' : 'Untrusted string for Trusted Types check',
  }) as HTMLInputElement
  const cspOutput = el('code', { className: 'bf-trial-error', id: 'bf-csp-output' })
  const updateCsp = () => {
    cspOutput.textContent = `${ttPolicy.mode === 'native' ? '[TrustedHTML]' : '[escaped fallback]'} ${String(ttPolicy.createHTML(cspInput.value))}`
  }
  cspInput.addEventListener('input', updateCsp)
  updateCsp()

  const adoptedManager = new AdoptedStyleManager(document)
  const adoptedRes = adoptedManager.setRules('.bf-csp-adopted-badge{font-weight:600;color:var(--um-primary-700)}')
  cleanups.push(() => adoptedManager.dispose())

  root.append(
    demoSection('691', uk ? 'Сувора CSP і Trusted Types' : 'Strict CSP and Trusted Types', support['trusted-types'], 'Trusted Types', copy,
      el('div', { className: 'bf-csp-preview' },
        cspSvg,
        el('span', { className: 'bf-csp-adopted-badge' },
          uk
            ? `createSvgIcon (0 innerHTML, 0 style="") · AdoptedStyleSheets: ${adoptedRes.mode} · pnpm check:csp: жодного HTML з рядка`
            : `createSvgIcon (0 innerHTML, 0 style="") · AdoptedStyleSheets: ${adoptedRes.mode} · pnpm check:csp: no HTML from strings`,
        ),
      ),
      el('div', { className: 'bf-controls' }, cspInput),
      cspOutput,
    ),
  )

  // ── 692: Scoped Element Registries (trial) ────────────────────────────────
  const trialMount = el('div', { id: 'bf-scoped-registry-trial' })
  const trialRes = runScopedRegistryTrial(trialMount, { locale: uk ? 'uk' : 'en', env: options.env })
  root.append(
    demoSection('692', uk ? 'Дві версії одного елемента на сторінці (експеримент)' : 'Two versions of one element on a page (trial)', trialRes.mode === 'native', 'new CustomElementRegistry()', copy,
      trialMount,
    ),
  )

  // ── 693: Native styled select (appearance: base-select) ───────────────────
  const selectOptions = JSON.stringify([
    { value: 'cs101', label: uk ? 'CS101 · Основи алгоритмів' : 'CS101 · Algorithms Foundations' },
    { value: 'ui204', label: uk ? 'UI204 · Системи дизайну' : 'UI204 · Design Systems' },
    { value: 'a11y301', label: uk ? 'A11Y301 · Вебдоступність' : 'A11Y301 · Web Accessibility' },
  ])
  const standardSelect = el('um-select', {
    id: 'bf-select-standard',
    label: uk ? 'Поточний Select (системний список)' : 'Current Select (OS picker)',
    variant: 'bordered',
    value: 'ui204',
    options: selectOptions,
  })
  const baseSelect = el('um-select', {
    id: 'bf-select-base',
    label: uk ? 'Select з appearance: base-select' : 'Select with appearance: base-select',
    variant: 'bordered',
    'styled-picker': '',
    value: 'ui204',
    options: selectOptions,
  })

  root.append(
    demoSection('693', uk ? 'Нативний стилізований Select (appearance: base-select)' : 'Native styled Select (appearance: base-select)', support['base-select'], 'appearance: base-select', copy,
      el('div', { className: 'bf-select-compare' }, standardSelect, baseSelect),
    ),
  )

  // ── 694: View Transition Types (forward vs back) ──────────────────────────
  const vtSteps = uk
    ? [
        { key: 'overview', title: '1. Огляд курсу', body: 'Натисніть «Далі», щоб запустити перехід типу um-nav-forward.' },
        { key: 'modules', title: '2. Модулі та теми', body: 'Натисніть «Назад» для зворотного руху um-nav-back або «Далі» вперед.' },
        { key: 'schedule', title: '3. Розклад занять', body: 'У режимі зменшеного руху оновлення відбувається миттєво без анімації.' },
      ]
    : [
        { key: 'overview', title: '1. Course overview', body: 'Click Next to trigger a forward transition with type um-nav-forward.' },
        { key: 'modules', title: '2. Modules & topics', body: 'Click Back for the reverse um-nav-back motion or Next to move forward.' },
        { key: 'schedule', title: '3. Class schedule', body: 'When prefers-reduced-motion: reduce is active, updates run immediately.' },
      ]
  let vtIndex = 0
  const vtTracker = new HistoryDirectionTracker(vtSteps[0]!.key)
  const vtPanel = el('div', { className: 'bf-vt-panel um-view-transition-stage', id: 'bf-vt-panel' })
  const vtStatus = el('output', { className: 'bf-output', id: 'bf-vt-status', 'aria-live': 'polite' })

  const renderVtPanel = () => {
    const step = vtSteps[vtIndex]!
    vtPanel.replaceChildren(
      el('span', { className: 'bf-vt-step' }, `${vtIndex + 1} / ${vtSteps.length}`),
      el('strong', null, step.title),
      el('p', { className: 'bf-feature-note' }, step.body),
    )
  }
  renderVtPanel()

  const prevBtn = el('button', {
    type: 'button',
    id: 'bf-vt-prev',
    className: 'btn',
    'data-variant': 'bordered',
    'data-size': 'sm',
  }, uk ? 'Назад (back)' : 'Back') as HTMLButtonElement
  const nextBtn = el('button', {
    type: 'button',
    id: 'bf-vt-next',
    className: 'btn',
    'data-variant': 'solid',
    'data-color': 'primary',
    'data-size': 'sm',
  }, uk ? 'Далі (forward)' : 'Next') as HTMLButtonElement

  const syncVtButtons = () => {
    prevBtn.disabled = vtIndex <= 0
    nextBtn.disabled = vtIndex >= vtSteps.length - 1
  }
  syncVtButtons()

  const goStep = async (delta: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(vtSteps.length - 1, vtIndex + delta))
    if (nextIdx === vtIndex) return
    const direction = vtTracker.stepTo(nextIdx, vtSteps[nextIdx]!.key)
    const result = await runViewTransition(() => {
      vtIndex = nextIdx
      renderVtPanel()
      syncVtButtons()
    }, { direction, env: options.env })
    vtStatus.textContent = uk
      ? `Напрямок: ${result.direction} · Типи: ${result.types.join(', ')} · Режим: ${result.mode}`
      : `Direction: ${result.direction} · Types: ${result.types.join(', ')} · Mode: ${result.mode}`
  }
  prevBtn.addEventListener('click', () => { void goStep(-1) })
  nextBtn.addEventListener('click', () => { void goStep(1) })
  vtStatus.textContent = uk
    ? `Початковий крок · Підтримка View Transition Types: ${support['view-transition-types'] ? 'нативна' : 'запасний варіант'}`
    : `Initial step · View Transition Types support: ${support['view-transition-types'] ? 'native' : 'fallback'}`

  root.append(
    demoSection('694', uk ? 'Різні переходи вперед і назад (View Transition Types)' : 'Forward and back transitions with View Transition Types', support['view-transition-types'], 'View Transition Types', copy,
      el('div', { className: 'bf-row' }, prevBtn, nextBtn),
      vtPanel,
      vtStatus,
    ),
  )

  container.replaceChildren(root)

  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
