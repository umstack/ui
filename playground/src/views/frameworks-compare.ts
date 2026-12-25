import { copyTextToClipboard } from '../clipboard'
import { COMPARE_SNIPPETS } from '../compare-screen-data'
import {
  FRAMEWORK_IDS,
  FRAMEWORK_LABELS,
  getPreferredFramework,
  nextTabIndex,
  setPreferredFramework,
  type FrameworkId,
} from '../framework-preference'
import { frameworkPackages } from '../framework-support'
import { getLocale, type Locale } from '../i18n'
import { clear, el } from '../ui'
import './frameworks-compare.css'

type ScreenMounter = (container: HTMLElement, locale: Locale) => (() => void) | Promise<() => void>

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
  title: 'Same screen in 7 frameworks',
  intro: 'One real interactive course-enrollment screen built with all seven umstack adapters. Try submitting, validating, and resetting in each framework and compare the code side by side.',
  backHome: 'Back to catalog',
  singleMode: 'Single framework',
  compareMode: 'Compare two side by side',
  tabsLabel: 'Choose framework',
  leftFramework: 'First framework',
  rightFramework: 'Second framework',
  rtlToggle: 'RTL preview',
  loading: 'Loading live {framework} screen…',
  loadError: 'Could not load the {framework} screen.',
  retry: 'Retry',
  liveBadge: 'Live {framework} mount',
  sourceHeading: 'Source code',
  installHeading: 'Install',
  copy: 'Copy',
  copied: 'Copied',
} as const

const uk: Record<keyof typeof en, string> = {
  title: 'Один екран у 7 фреймворках',
  intro: 'Той самий інтерактивний екран запису на курс, зібраний на всіх семи адаптерах umstack. Перевірте валідацію, надсилання та скидання в кожному фреймворку й порівняйте код поруч.',
  backHome: 'До каталогу',
  singleMode: 'Один фреймворк',
  compareMode: 'Порівняти два поруч',
  tabsLabel: 'Виберіть фреймворк',
  leftFramework: 'Перший фреймворк',
  rightFramework: 'Другий фреймворк',
  rtlToggle: 'RTL-перегляд',
  loading: 'Завантаження живого екрана {framework}…',
  loadError: 'Не вдалося завантажити екран {framework}.',
  retry: 'Повторити',
  liveBadge: 'Живий монтаж: {framework}',
  sourceHeading: 'Вихідний код',
  installHeading: 'Встановлення',
  copy: 'Копіювати',
  copied: 'Скопійовано',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function frameworksCompareLabel(): string {
  return msg('title')
}

export function renderFrameworksCompare(container: HTMLElement): () => void {
  clear(container)
  const locale = getLocale()
  let disposed = false
  let mode: 'single' | 'compare' = 'single'
  let activeFramework: FrameworkId = getPreferredFramework()
  let leftFramework: FrameworkId = activeFramework
  let rightFramework: FrameworkId = activeFramework === 'react' ? 'vue' : 'react'
  let isRtl = false

  const activeCleanups = new Set<() => void>()
  let mountGeneration = 0

  function cleanupMounts() {
    mountGeneration++
    for (const fn of activeCleanups) {
      try {
        fn()
      } catch {
        // Ignore teardown noise from unmounted third-party roots.
      }
    }
    activeCleanups.clear()
  }

  function createFrameworkPane(fw: FrameworkId, gen: number): HTMLElement {
    const label = FRAMEWORK_LABELS[fw]
    const pkg = frameworkPackages[fw]
    const snippet = COMPARE_SNIPPETS[fw]
    const mountHost = el('div', { className: 'compare-pane__mount', dir: isRtl ? 'rtl' : 'ltr' })
    const statusBox = el('p', { className: 'compare-pane__loading', role: 'status' }, msg('loading', { framework: label }))
    mountHost.append(statusBox)

    const loadScreen = async () => {
      clear(mountHost)
      mountHost.append(el('p', { className: 'compare-pane__loading', role: 'status' }, msg('loading', { framework: label })))
      try {
        const mountFn = await SCREEN_LOADERS[fw]()
        if (disposed || gen !== mountGeneration) return
        clear(mountHost)
        const teardown = await mountFn(mountHost, locale)
        if (disposed || gen !== mountGeneration) {
          teardown()
          return
        }
        activeCleanups.add(teardown)
      } catch {
        if (disposed || gen !== mountGeneration) return
        clear(mountHost)
        mountHost.append(
          el(
            'div',
            { className: 'compare-pane__error', role: 'alert' },
            el('p', null, msg('loadError', { framework: label })),
            el(
              'button',
              {
                type: 'button',
                className: 'compare-pane__retry',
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

    const copyBtn = el(
      'button',
      {
        type: 'button',
        className: 'compare-pane__copy',
        async onClick() {
          const ok = await copyTextToClipboard(snippet.code)
          if (ok && copyBtn.isConnected) copyBtn.textContent = msg('copied')
        },
      },
      msg('copy'),
    ) as HTMLButtonElement

    const pane = el(
      'section',
      { className: 'compare-pane', 'data-framework': fw },
      el(
        'header',
        { className: 'compare-pane__header' },
        el('h2', { className: 'compare-pane__title' }, label),
        el('span', { className: 'compare-pane__badge' }, msg('liveBadge', { framework: label })),
      ),
      el('div', { className: 'compare-pane__live' }, mountHost),
      el(
        'div',
        { className: 'compare-pane__install' },
        el('span', { className: 'compare-pane__install-label' }, msg('installHeading')),
        el('code', { className: 'compare-pane__install-code' }, pkg.installCommand),
      ),
      el(
        'div',
        { className: 'compare-pane__code-card' },
        el(
          'div',
          { className: 'compare-pane__code-head' },
          el('span', null, `${msg('sourceHeading')} · ${snippet.language}`),
          copyBtn,
        ),
        el('pre', { className: 'compare-pane__pre', tabindex: '0' }, el('code', null, snippet.code)),
      ),
    )

    void loadScreen()
    return pane
  }

  const singleBtn = el(
    'button',
    {
      type: 'button',
      className: 'compare__mode-btn is-active',
      'aria-pressed': 'true',
      onClick() {
        mode = 'single'
        renderWorkspace()
      },
    },
    msg('singleMode'),
  ) as HTMLButtonElement

  const compareBtn = el(
    'button',
    {
      type: 'button',
      className: 'compare__mode-btn',
      'aria-pressed': 'false',
      onClick() {
        mode = 'compare'
        renderWorkspace()
      },
    },
    msg('compareMode'),
  ) as HTMLButtonElement

  const rtlBtn = el(
    'button',
    {
      type: 'button',
      className: 'compare__mode-btn',
      'aria-pressed': 'false',
      onClick() {
        isRtl = !isRtl
        rtlBtn.setAttribute('aria-pressed', String(isRtl))
        rtlBtn.classList.toggle('is-active', isRtl)
        for (const host of stageBox.querySelectorAll<HTMLElement>('.compare-pane__mount')) {
          host.dir = isRtl ? 'rtl' : 'ltr'
        }
      },
    },
    msg('rtlToggle'),
  ) as HTMLButtonElement

  const selectorBox = el('div', { className: 'compare__selector' })
  const stageBox = el('div', { className: 'compare__stage' })

  function renderWorkspace() {
    cleanupMounts()
    const gen = mountGeneration
    clear(selectorBox)
    clear(stageBox)

    singleBtn.classList.toggle('is-active', mode === 'single')
    singleBtn.setAttribute('aria-pressed', String(mode === 'single'))
    compareBtn.classList.toggle('is-active', mode === 'compare')
    compareBtn.setAttribute('aria-pressed', String(mode === 'compare'))

    if (mode === 'single') {
      const tabList = el('div', { className: 'compare__tabs', role: 'tablist', 'aria-label': msg('tabsLabel') })
      const tabButtons = new Map<FrameworkId, HTMLButtonElement>()

      const selectFw = (next: FrameworkId, focusTab = false) => {
        activeFramework = next
        leftFramework = next
        setPreferredFramework(next)
        for (const [fw, btn] of tabButtons) {
          const selected = fw === next
          btn.setAttribute('aria-selected', String(selected))
          btn.setAttribute('tabindex', selected ? '0' : '-1')
        }
        if (focusTab) tabButtons.get(next)?.focus()
        cleanupMounts()
        clear(stageBox)
        stageBox.className = 'compare__stage compare__stage--single'
        stageBox.append(createFrameworkPane(next, mountGeneration))
      }

      FRAMEWORK_IDS.forEach((fw, index) => {
        const selected = fw === activeFramework
        const tab = el(
          'button',
          {
            type: 'button',
            role: 'tab',
            className: 'compare__tab',
            'aria-selected': String(selected),
            tabindex: selected ? '0' : '-1',
            onClick() {
              selectFw(fw)
            },
            onKeyDown(event: KeyboardEvent) {
              const isRtlTabs = typeof getComputedStyle === 'function' && getComputedStyle(tabList).direction === 'rtl'
              const nextIdx = nextTabIndex(index, FRAMEWORK_IDS.length, event.key, isRtlTabs)
              if (nextIdx === null) return
              event.preventDefault()
              const target = FRAMEWORK_IDS[nextIdx]
              if (target) selectFw(target, true)
            },
          },
          FRAMEWORK_LABELS[fw],
        ) as HTMLButtonElement
        tabButtons.set(fw, tab)
        tabList.append(tab)
      })

      selectorBox.append(tabList)
      stageBox.className = 'compare__stage compare__stage--single'
      stageBox.append(createFrameworkPane(activeFramework, gen))
      return
    }

    // Side-by-side comparison mode
    const makeSelect = (id: string, current: FrameworkId, onPick: (fw: FrameworkId) => void) => {
      const sel = el(
        'select',
        {
          id,
          className: 'compare__select',
          onChange() {
            onPick(sel.value as FrameworkId)
          },
        },
        ...FRAMEWORK_IDS.map(fw => el('option', { value: fw }, FRAMEWORK_LABELS[fw])),
      ) as HTMLSelectElement
      sel.value = current
      return sel
    }

    const leftSel = makeSelect('compare-fw-left', leftFramework, (fw) => {
      leftFramework = fw
      renderWorkspace()
    })
    const rightSel = makeSelect('compare-fw-right', rightFramework, (fw) => {
      rightFramework = fw
      renderWorkspace()
    })

    selectorBox.append(
      el(
        'div',
        { className: 'compare__pair-pickers' },
        el('label', { className: 'compare__picker-label', for: leftSel.id }, msg('leftFramework'), leftSel),
        el('label', { className: 'compare__picker-label', for: rightSel.id }, msg('rightFramework'), rightSel),
      ),
    )

    stageBox.className = 'compare__stage compare__stage--split'
    stageBox.append(createFrameworkPane(leftFramework, gen), createFrameworkPane(rightFramework, gen))
  }

  container.append(
    el(
      'article',
      { className: 'compare-page' },
      el(
        'header',
        { className: 'compare__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'compare__title' }, msg('title')),
        el('p', { className: 'compare__intro' }, msg('intro')),
      ),
      el(
        'div',
        { className: 'compare__toolbar' },
        el('div', { className: 'compare__modes', role: 'group' }, singleBtn, compareBtn),
        rtlBtn,
      ),
      selectorBox,
      stageBox,
    ),
  )

  renderWorkspace()

  return () => {
    disposed = true
    cleanupMounts()
  }
}
