import { copyTextToClipboard } from '../clipboard'
import { COMPARE_CODE } from '../compare-code'
import { docsPageTitle } from '../docs-pages'
import {
  FRAMEWORK_IDS,
  FRAMEWORK_LABELS,
  getPreferredFramework,
  nextTabIndex,
  setPreferredFramework,
  type FrameworkId,
} from '../framework-preference'
import { frameworkPackages } from '../framework-support'
import { getContentLocale, type Locale } from '../i18n'
import { clear, el } from '../ui'
import './frameworks-compare.css'

type ScreenMounter = (container: HTMLElement, locale: Locale) => (() => void) | Promise<() => void>

/** Each framework and its form load when the reader opens them. */
const SCREEN_LOADERS: Record<FrameworkId, () => Promise<ScreenMounter>> = {
  web: async () => (await import('../compare-web')).mountCompareWeb,
  remix: async () => (await import('../remix-compare')).mountCompareRemix,
  react: async () => (await import('../react-compare')).mountCompareReact,
  vue: async () => (await import('../vue-compare')).mountCompareVue,
  svelte: async () => {
    const [{ mount, unmount }, { default: Screen }] = await Promise.all([
      import('svelte'),
      import('../SvelteCompareScreen.svelte'),
    ])
    return (container, locale) => {
      const app = mount(Screen, { target: container, props: { locale } })
      return () => {
        void unmount(app)
      }
    }
  },
  solid: async () => (await import('../solid-compare')).mountCompareSolid,
  angular: async () => (await import('../angular-compare')).mountCompareAngular,
}

const en = {
  intro: 'The same course form, made with each umstack package. Fill it in, send it, reset it, and compare the code.',
  backHome: 'Back to catalog',
  viewLabel: 'How many frameworks to show',
  singleMode: 'One framework',
  compareMode: 'Two side by side',
  tabsLabel: 'Framework',
  leftFramework: 'First framework',
  rightFramework: 'Second framework',
  rtlToggle: 'Right-to-left layout',
  loading: 'Loading the {framework} form…',
  loadError: 'The {framework} form did not load. Try again.',
  retry: 'Try again',
  liveLabel: 'Working {framework} form',
  codeHeading: 'Code',
  codeLabel: '{framework} code',
  codeNote: 'A shorter version of the form above. It leaves out the page layout, the translations, and the custom error texts.',
  installHeading: 'Install',
  copy: 'Copy',
  copyLabel: 'Copy {framework} code',
  copied: 'Copied',
  copyFailed: 'Could not copy. Select the text and copy it yourself.',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Та сама форма запису на курс, створена з кожним пакетом umstack. Заповніть її, надішліть, скиньте й порівняйте код.',
  backHome: 'До каталогу',
  viewLabel: 'Скільки фреймворків показати',
  singleMode: 'Один фреймворк',
  compareMode: 'Два поруч',
  tabsLabel: 'Фреймворк',
  leftFramework: 'Перший фреймворк',
  rightFramework: 'Другий фреймворк',
  rtlToggle: 'Напрямок справа наліво',
  loading: 'Завантажуємо форму на {framework}…',
  loadError: 'Не вдалося завантажити форму на {framework}. Спробуйте ще раз.',
  retry: 'Спробувати ще раз',
  liveLabel: 'Робоча форма на {framework}',
  codeHeading: 'Код',
  codeLabel: 'Код на {framework}',
  codeNote: 'Коротша версія форми вище. У ній немає розмітки сторінки, перекладів і власних текстів помилок.',
  installHeading: 'Встановлення',
  copy: 'Копіювати',
  copyLabel: 'Копіювати код на {framework}',
  copied: 'Скопійовано',
  copyFailed: 'Не вдалося скопіювати. Виділіть текст і скопіюйте його самостійно.',
}

function msg(key: keyof typeof en, params: Record<string, string> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) => params[name] ?? token)
}

interface FrameworkPane {
  readonly element: HTMLElement
  setDirection: (dir: 'ltr' | 'rtl') => void
  dispose: () => void
}

function createFrameworkPane(fw: FrameworkId, dir: 'ltr' | 'rtl'): FrameworkPane {
  const framework = FRAMEWORK_LABELS[fw]
  const { language, code } = COMPARE_CODE[fw]
  const mountHost = el('div', {
    className: 'compare-pane__mount',
    role: 'group',
    'aria-label': msg('liveLabel', { framework }),
    dir,
  })
  let disposed = false
  let unmountScreen: (() => void) | undefined

  async function loadScreen() {
    clear(mountHost)
    mountHost.append(el('p', { className: 'compare-pane__loading', role: 'status' }, msg('loading', { framework })))
    try {
      const mountScreen = await SCREEN_LOADERS[fw]()
      if (disposed) return
      clear(mountHost)
      const unmount = await mountScreen(mountHost, getContentLocale())
      if (disposed) unmount()
      else unmountScreen = unmount
    } catch {
      if (disposed) return
      clear(mountHost)
      mountHost.append(
        el(
          'div',
          { className: 'compare-pane__error', role: 'alert' },
          el('p', null, msg('loadError', { framework })),
          el(
            'button',
            {
              type: 'button',
              className: 'compare-pane__button',
              onClick() {
                void loadScreen()
              },
            },
            msg('retry'),
          ),
        ),
      )
    }
  }

  const copyStatus = el('span', { className: 'compare-pane__copy-status', role: 'status' })
  const element = el(
    'section',
    { className: 'compare-pane', 'data-framework': fw },
    el('h2', { className: 'compare-pane__title' }, framework),
    el('div', { className: 'compare-pane__live' }, mountHost),
    el(
      'div',
      { className: 'compare-pane__install' },
      el('h3', { className: 'compare-pane__label' }, msg('installHeading')),
      el('code', { className: 'compare-pane__install-code' }, frameworkPackages[fw].installCommand),
    ),
    el('p', { className: 'compare-pane__note' }, msg('codeNote')),
    el(
      'div',
      { className: 'compare-pane__code-card' },
      el(
        'div',
        { className: 'compare-pane__code-head' },
        el('h3', { className: 'compare-pane__label' }, `${msg('codeHeading')} · ${language}`),
        copyStatus,
        el(
          'button',
          {
            type: 'button',
            className: 'compare-pane__button',
            'aria-label': msg('copyLabel', { framework }),
            async onClick() {
              const ok = await copyTextToClipboard(code)
              copyStatus.textContent = msg(ok ? 'copied' : 'copyFailed')
            },
          },
          msg('copy'),
        ),
      ),
      el(
        'pre',
        { className: 'compare-pane__pre', dir: 'ltr', tabindex: '0', role: 'region', 'aria-label': msg('codeLabel', { framework }) },
        el('code', null, code),
      ),
    ),
  )

  void loadScreen()
  return {
    element,
    setDirection(next) {
      mountHost.setAttribute('dir', next)
    },
    dispose() {
      disposed = true
      unmountScreen?.()
      element.remove()
    },
  }
}

export function renderFrameworksCompare(container: HTMLElement): () => void {
  clear(container)
  const preferred = getPreferredFramework()
  let mode: 'single' | 'compare' = 'single'
  let dir: 'ltr' | 'rtl' = 'ltr'
  const shown: [FrameworkId, FrameworkId] = [preferred, preferred === 'react' ? 'vue' : 'react']
  const panes: [FrameworkPane?, FrameworkPane?] = []

  const slots = [el('div', { id: 'compare-pane-1' }), el('div', { id: 'compare-pane-2' })] as const
  const stage = el('div', null, ...slots)

  function closePane(index: 0 | 1) {
    panes[index]?.dispose()
    panes[index] = undefined
  }

  function showPane(index: 0 | 1, fw: FrameworkId) {
    closePane(index)
    shown[index] = fw
    const pane = createFrameworkPane(fw, dir)
    panes[index] = pane
    slots[index].append(pane.element)
  }

  const tabList = el('div', { className: 'compare__tabs', role: 'tablist', 'aria-label': msg('tabsLabel') })
  const tabs = FRAMEWORK_IDS.map((fw, index) => el(
    'button',
    {
      type: 'button',
      role: 'tab',
      id: `compare-tab-${fw}`,
      className: 'compare__tab',
      'aria-controls': slots[0].id,
      onClick() {
        openTab(fw)
      },
      onKeyDown(event: KeyboardEvent) {
        const next = nextTabIndex(index, FRAMEWORK_IDS.length, event.key, getComputedStyle(tabList).direction === 'rtl')
        if (next === null) return
        event.preventDefault()
        openTab(FRAMEWORK_IDS[next]!)
        tabs[next]!.focus()
      },
    },
    FRAMEWORK_LABELS[fw],
  ))
  tabList.append(...tabs)

  function openTab(fw: FrameworkId) {
    if (fw === shown[0]) return
    setPreferredFramework(fw)
    showPane(0, fw)
    showSelection()
  }

  const pickers = ([0, 1] as const).map(index => {
    const select = el(
      'select',
      {
        className: 'compare__select',
        onChange() {
          showPane(index, select.value as FrameworkId)
        },
      },
      ...FRAMEWORK_IDS.map(fw => el('option', { value: fw }, FRAMEWORK_LABELS[fw])),
    ) as HTMLSelectElement
    return select
  })
  const pickerBox = el(
    'div',
    { className: 'compare__pair-pickers' },
    el('label', { className: 'compare__picker-label' }, msg('leftFramework'), pickers[0]!),
    el('label', { className: 'compare__picker-label' }, msg('rightFramework'), pickers[1]!),
  )

  const modeButton = (value: typeof mode, label: string) => el(
    'button',
    {
      type: 'button',
      className: 'compare__mode-btn',
      onClick() {
        if (mode === value) return
        mode = value
        if (mode === 'compare') showPane(1, shown[1])
        else closePane(1)
        showSelection()
      },
    },
    label,
  )
  const singleButton = modeButton('single', msg('singleMode'))
  const compareButton = modeButton('compare', msg('compareMode'))

  /** Marks what is open. The controls stay in the page, so the keyboard focus stays on them. */
  function showSelection() {
    const single = mode === 'single'
    singleButton.setAttribute('aria-pressed', String(single))
    compareButton.setAttribute('aria-pressed', String(!single))
    tabList.hidden = !single
    pickerBox.hidden = single
    stage.className = single ? 'compare__stage' : 'compare__stage compare__stage--split'
    slots[1].hidden = single
    FRAMEWORK_IDS.forEach((fw, index) => {
      const selected = fw === shown[0]
      tabs[index]!.setAttribute('aria-selected', String(selected))
      tabs[index]!.setAttribute('tabindex', selected ? '0' : '-1')
    })
    pickers.forEach((select, index) => {
      select.value = shown[index]!
    })
    if (single) {
      slots[0].setAttribute('role', 'tabpanel')
      slots[0].setAttribute('aria-labelledby', `compare-tab-${shown[0]}`)
    } else {
      slots[0].removeAttribute('role')
      slots[0].removeAttribute('aria-labelledby')
    }
  }

  const rtlButton = el(
    'button',
    {
      type: 'button',
      className: 'compare__mode-btn',
      'aria-pressed': 'false',
      onClick() {
        dir = dir === 'rtl' ? 'ltr' : 'rtl'
        rtlButton.setAttribute('aria-pressed', String(dir === 'rtl'))
        for (const pane of panes) pane?.setDirection(dir)
      },
    },
    msg('rtlToggle'),
  )

  container.append(
    el(
      'article',
      { className: 'compare-page' },
      el(
        'header',
        { className: 'compare__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'compare__title' }, docsPageTitle('frameworks-compare')),
        el('p', { className: 'compare__intro' }, msg('intro')),
      ),
      el(
        'div',
        { className: 'compare__toolbar' },
        el('div', { className: 'compare__modes', role: 'group', 'aria-label': msg('viewLabel') }, singleButton, compareButton),
        rtlButton,
      ),
      el('div', { className: 'compare__selector' }, tabList, pickerBox),
      stage,
    ),
  )

  showPane(0, shown[0])
  showSelection()

  return () => {
    closePane(0)
    closePane(1)
  }
}
