import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AdoptedStyleManager,
  Announcer,
  BROWSER_FEATURE_CATALOG,
  DialogController,
  HistoryDirectionTracker,
  PopoverSourceTracker,
  SearchHighlightController,
  connectCommandInvokerFallback,
  createSvgIcon,
  createTrustedHtmlPolicy,
  detectBrowserFeatures,
  dialogCommandAttributes,
  escapeTrustedHtmlText,
  findSearchMatchOffsets,
  findSearchRanges,
  popoverCommandAttributes,
  resolveToggleEventSource,
  runViewTransition,
  supportsBaseSelect,
  supportsCommandInvoker,
  supportsCssScope,
  supportsCustomHighlights,
  supportsOpenPseudo,
  supportsScopedElementRegistries,
  supportsStyleQueries,
  supportsToggleEventSource,
  supportsTrustedTypes,
  supportsViewTransitionTypes,
  syncContainerStyleFallback,
  transitionTypesForDirection,
} from '../index.js'

const readCss = (name: string) => readFileSync(resolve(import.meta.dirname, '../css', name), 'utf8')

afterEach(() => {
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-um-transition')
  vi.useRealTimers()
})

describe('browser feature detection and catalog (685-694)', () => {
  it('documents all 10 items (685-694) with fallback strategies', () => {
    expect(BROWSER_FEATURE_CATALOG.map(item => item.itemNumber)).toEqual([
      685, 686, 687, 688, 689, 690, 691, 692, 693, 694,
    ])
    for (const item of BROWSER_FEATURE_CATALOG) {
      expect(item.supportSummary.length).toBeGreaterThan(10)
      expect(item.fallbackStrategy.length).toBeGreaterThan(10)
    }
  })

  it('detects every feature cleanly in both supported and unsupported environments', () => {
    class FakeRegistry {
      define() {}
    }
    class FakeHighlight {}
    const supportedEnv = {
      CSSScopeRule: function CSSScopeRule() {},
      styleQueriesSupported: true,
      cssHighlights: new Map(),
      Highlight: FakeHighlight,
      htmlButtonPrototype: { commandForElement: null, command: '' },
      toggleEventPrototype: { source: null },
      trustedTypes: { createPolicy: () => ({ createHTML: (s: string) => s }) },
      CustomElementRegistry: FakeRegistry,
      document: { startViewTransition: () => ({}) } as unknown as Document,
      cssSupports: () => true,
    }

    const unsupportedEnv = {
      CSSScopeRule: undefined,
      styleQueriesSupported: false,
      cssHighlights: undefined,
      Highlight: undefined,
      htmlButtonPrototype: {},
      toggleEventPrototype: {},
      trustedTypes: null,
      CustomElementRegistry: function IllegalRegistry() {
        throw new TypeError('Illegal constructor')
      },
      document: null,
      cssSupports: () => false,
    }

    const allTrue = detectBrowserFeatures(supportedEnv)
    const allFalse = detectBrowserFeatures(unsupportedEnv)
    for (const item of BROWSER_FEATURE_CATALOG) {
      expect(allTrue[item.id], `${item.id} supported`).toBe(true)
      expect(allFalse[item.id], `${item.id} unsupported`).toBe(false)
    }

    expect(supportsCssScope(supportedEnv)).toBe(true)
    expect(supportsStyleQueries(supportedEnv)).toBe(true)
    expect(supportsCustomHighlights(supportedEnv)).toBe(true)
    expect(supportsCommandInvoker(supportedEnv)).toBe(true)
    expect(supportsOpenPseudo(supportedEnv)).toBe(true)
    expect(supportsToggleEventSource(supportedEnv)).toBe(true)
    expect(supportsTrustedTypes(supportedEnv)).toBe(true)
    expect(supportsScopedElementRegistries(supportedEnv)).toBe(true)
    expect(supportsBaseSelect(supportedEnv)).toBe(true)
    expect(supportsViewTransitionTypes(supportedEnv)).toBe(true)
    expect(supportsScopedElementRegistries(unsupportedEnv)).toBe(false)
  })
})

describe('685 (@scope), 686 (style queries), 689 (:open), and 693 (base-select) CSS & fallbacks', () => {
  it('keeps fallback selectors intact while adding donut @scope in card, alert, and badge CSS', () => {
    for (const [file, root] of [['card.css', '.card'], ['alert.css', '.alert'], ['badge.css', '.badge-wrapper']] as const) {
      const css = readCss(file)
      expect(css).toContain(`@scope (${root}) to (${root}, [data-um-scope-stop])`)
    }
  })

  it('provides both @container style(--um-*) rules and data-um-style-* fallback in chip, alert, and badge CSS', () => {
    for (const file of ['chip.css', 'alert.css', 'badge.css']) {
      const css = readCss(file)
      expect(css).toContain('@container style(--um-color: primary)')
      expect(css).toContain('@container style(--um-variant: flat)')
      expect(css).toContain('[data-um-style-color="primary"]')
      expect(css).toContain('[data-um-style-variant="flat"]')
    }
  })

  it('mirrors parent style tokens in fallback mode and stays passive in native mode (686)', async () => {
    const container = document.createElement('div')
    container.dataset.umVariant = 'bordered'
    container.dataset.umColor = 'primary'
    document.body.append(container)

    const nativeHandle = syncContainerStyleFallback(container, { env: { styleQueriesSupported: true } })
    expect(nativeHandle.mode).toBe('native')
    expect(container.dataset.umStyleVariant).toBeUndefined()
    expect(container.dataset.umStyleColor).toBeUndefined()
    nativeHandle.dispose()

    const fallbackHandle = syncContainerStyleFallback(container, { env: { styleQueriesSupported: false } })
    expect(fallbackHandle.mode).toBe('fallback')
    expect(container.dataset.umStyleVariant).toBe('bordered')
    expect(container.dataset.umStyleColor).toBe('primary')

    container.dataset.umColor = 'danger'
    container.dataset.umVariant = 'invalid-value'
    await Promise.resolve()
    expect(container.dataset.umStyleColor).toBe('danger')
    expect(container.dataset.umStyleVariant).toBeUndefined()

    fallbackHandle.dispose()
    expect(container.dataset.umStyleColor).toBeUndefined()
  })

  it('uses forgiving :is(:open, [open]) and @supports selector(:open) without breaking older browsers (689)', () => {
    expect(readCss('accordion.css')).toContain('.accordion-item:is(:open, [open])')
    expect(readCss('modal.css')).toContain('&:is(:open, [open])')
    expect(readCss('modal.css')).toContain('.modal:not([open])')
    expect(readCss('select.css')).toContain('@supports selector(:open)')
    expect(readCss('select.css')).toContain('.select-wrapper:has(.select-native:open)')
  })

  it('gates appearance: base-select behind @supports and an opt-in data attribute (693)', () => {
    const selectCss = readCss('select.css')
    expect(selectCss).toContain('@supports (appearance: base-select)')
    expect(selectCss).toContain('.select-wrapper[data-styled-picker="true"] .select-native::picker(select)')
    expect(selectCss).toContain('appearance: base-select;')
    expect(selectCss).toContain('@media (forced-colors: active)')
  })
})

describe('687: CSS Custom Highlight API and <mark> fallback', () => {
  it('matches case-insensitively, merges overlaps, and handles Ukrainian apostrophes and ґ/г', () => {
    expect(findSearchMatchOffsets('Hello world', '')).toEqual([])
    expect(findSearchMatchOffsets('Hello world', '   ')).toEqual([])
    expect(findSearchMatchOffsets('Hello world hello', 'hello')).toEqual([
      { start: 0, end: 5 },
      { start: 12, end: 17 },
    ])
    // Ukrainian apostrophe variants and ґ/г folding.
    const ua = 'Обʼєкт ґанок та об\'єкт ганок'
    const offsets = findSearchMatchOffsets(ua, 'обєкт ганок')
    expect(offsets.map(o => ua.slice(o.start, o.end))).toEqual(['Обʼєкт', 'ґанок', "об'єкт", 'ганок'])

    // Exact phrase vs multi-word and case-sensitive modes.
    expect(findSearchMatchOffsets('Alpha Beta Alpha', 'Alpha Beta', { matchWords: false })).toEqual([{ start: 0, end: 10 }])
    expect(findSearchMatchOffsets('Alpha alpha', 'Alpha', { caseSensitive: true })).toEqual([{ start: 0, end: 5 }])
    expect(findSearchMatchOffsets('a a a a a', 'a', { maxMatches: 2 })).toHaveLength(2)

    // RTL text matching.
    const rtl = 'שלום עולם שלום'
    expect(findSearchMatchOffsets(rtl, 'שלום')).toHaveLength(2)
  })

  it('uses CSS.highlights with zero DOM mutations and isolates multiple controllers on the same highlight name', () => {
    const highlights = new Map<string, { ranges: Range[] }>()
    class FakeHighlight {
      readonly ranges: Range[]
      constructor(...ranges: Range[]) {
        this.ranges = ranges
      }
    }
    const env = { cssHighlights: highlights, Highlight: FakeHighlight }

    const first = document.createElement('div')
    first.textContent = 'Course schedule and course credits'
    const second = document.createElement('div')
    second.textContent = 'Course roster'
    document.body.append(first, second)

    const ctrlA = new SearchHighlightController(first, { env })
    const ctrlB = new SearchHighlightController(second, { env })

    const resA = ctrlA.update('course')
    expect(resA).toEqual({ mode: 'native', count: 2, query: 'course' })
    expect(first.querySelectorAll('mark')).toHaveLength(0)
    expect(highlights.get('um-search')?.ranges).toHaveLength(2)

    const resB = ctrlB.update('course')
    expect(resB.count).toBe(1)
    expect(highlights.get('um-search')?.ranges).toHaveLength(3)

    ctrlA.dispose()
    expect(highlights.get('um-search')?.ranges).toHaveLength(1)

    ctrlB.dispose()
    expect(highlights.has('um-search')).toBe(false)
  })

  it('wraps matches in <mark> in fallback mode, skips hidden/ignored nodes, and restores clean text nodes on clear', () => {
    const host = document.createElement('section')
    const p = document.createElement('p')
    p.textContent = 'Зустріч у Києві та зустріч онлайн'
    const hidden = document.createElement('span')
    hidden.hidden = true
    hidden.textContent = 'зустріч прихована'
    const ignored = document.createElement('code')
    ignored.className = 'no-hl'
    ignored.textContent = 'зустріч код'
    host.append(p, hidden, ignored)
    document.body.append(host)

    const ctrl = new SearchHighlightController(host, {
      forceFallback: true,
      ignoreSelector: '.no-hl',
    })
    const result = ctrl.update('зустріч')
    expect(result).toEqual({ mode: 'fallback', count: 2, query: 'зустріч' })
    const marks = [...host.querySelectorAll('mark.um-search-mark')]
    expect(marks.map(m => m.textContent)).toEqual(['Зустріч', 'зустріч'])
    expect(hidden.querySelector('mark')).toBeNull()
    expect(ignored.querySelector('mark')).toBeNull()

    ctrl.clear()
    expect(host.querySelectorAll('mark')).toHaveLength(0)
    expect(p.childNodes).toHaveLength(1)
    expect(p.textContent).toBe('Зустріч у Києві та зустріч онлайн')
    expect(findSearchRanges(host, 'Києві')).toHaveLength(1)
    ctrl.dispose()
  })
})

describe('688: Invoker Commands (commandfor / command) and DialogController', () => {
  it('produces declarative command attributes', () => {
    expect(dialogCommandAttributes('course-modal')).toEqual({ commandfor: 'course-modal', command: 'show-modal' })
    expect(dialogCommandAttributes('course-modal', 'request-close')).toEqual({ commandfor: 'course-modal', command: 'request-close' })
    expect(popoverCommandAttributes('help-pop')).toEqual({ commandfor: 'help-pop', command: 'toggle-popover' })
  })

  it('attaches no fallback listener when native commandfor is supported', () => {
    const addSpy = vi.spyOn(document, 'addEventListener')
    const handle = connectCommandInvokerFallback(document, {
      env: { htmlButtonPrototype: { commandForElement: null, command: '' } },
    })
    expect(handle.mode).toBe('native')
    expect(addSpy).not.toHaveBeenCalled()
    handle.dispose()
    addSpy.mockRestore()
  })

  it('delegates show-modal, request-close, close, and custom commands in fallback mode', () => {
    const openBtn = document.createElement('button')
    openBtn.setAttribute('commandfor', 'cmd-dialog')
    openBtn.setAttribute('command', 'show-modal')
    const dialog = document.createElement('dialog')
    dialog.id = 'cmd-dialog'
    const closeBtn = document.createElement('button')
    closeBtn.setAttribute('commandfor', 'cmd-dialog')
    closeBtn.setAttribute('command', 'request-close')
    closeBtn.value = 'confirmed'
    dialog.append(closeBtn)
    document.body.append(openBtn, dialog)

    // Minimal jsdom dialog polyfill for showModal/close.
    dialog.showModal = () => { dialog.open = true }
    dialog.close = (val = '') => { dialog.returnValue = val; dialog.open = false }

    const handle = connectCommandInvokerFallback(document, { forceFallback: true })
    expect(handle.mode).toBe('fallback')

    const seenCommands: string[] = []
    dialog.addEventListener('command', event => {
      seenCommands.push((event as Event & { command: string }).command)
    })

    openBtn.click()
    expect(dialog.open).toBe(true)
    expect(seenCommands).toEqual(['show-modal'])

    closeBtn.click()
    expect(dialog.open).toBe(false)
    expect(dialog.returnValue).toBe('confirmed')
    expect(seenCommands).toEqual(['show-modal', 'request-close'])

    // Disabled button is ignored even if a synthetic bubbling click reaches the delegated listener.
    openBtn.disabled = true
    openBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(dialog.open).toBe(false)

    handle.dispose()
    openBtn.disabled = false
    openBtn.click()
    expect(dialog.open).toBe(false)
  })

  it('routes native command events through DialogController open/close callbacks and focus restoration', () => {
    const trigger = document.createElement('button')
    const dialog = document.createElement('dialog')
    dialog.id = 'ctrl-dialog'
    dialog.showModal = () => { dialog.open = true }
    dialog.close = (val = '') => { dialog.returnValue = val; dialog.open = false }
    document.body.append(trigger, dialog)

    const onRequestOpen = vi.fn()
    const onRequestClose = vi.fn()
    const ctrl = new DialogController(dialog, 'ctrl-dialog')
    const abort = new AbortController()
    ctrl.connect(abort.signal)
    ctrl.update({ open: false, onRequestOpen, onRequestClose })

    const openEvent = new Event('command', { cancelable: true })
    Object.defineProperty(openEvent, 'command', { value: 'show-modal' })
    Object.defineProperty(openEvent, 'source', { value: trigger })
    dialog.dispatchEvent(openEvent)
    expect(onRequestOpen).toHaveBeenCalledWith(trigger)

    dialog.open = true
    const closeEvent = new Event('command', { cancelable: true })
    Object.defineProperty(closeEvent, 'command', { value: 'request-close' })
    Object.defineProperty(closeEvent, 'source', { value: trigger })
    dialog.dispatchEvent(closeEvent)
    expect(closeEvent.defaultPrevented).toBe(true)
    expect(onRequestClose).toHaveBeenCalledWith('action', '')
    abort.abort()
  })
})

describe('690: ToggleEvent.source resolution and multi-trigger PopoverSourceTracker', () => {
  it('uses native ToggleEvent.source when present and falls back cleanly when omitted', () => {
    const btnA = document.createElement('button')
    btnA.id = 'btn-a'
    btnA.setAttribute('popovertarget', 'shared-pop')
    const btnB = document.createElement('button')
    btnB.id = 'btn-b'
    btnB.setAttribute('popovertarget', 'shared-pop')
    const popup = document.createElement('div')
    popup.id = 'shared-pop'
    document.body.append(btnA, btnB, popup)

    const nativeEvent = new Event('toggle')
    Object.defineProperty(nativeEvent, 'newState', { value: 'open' })
    Object.defineProperty(nativeEvent, 'source', { value: btnB })
    expect(resolveToggleEventSource(nativeEvent, btnA)).toEqual({ source: btnB, mode: 'native' })

    // Force fallback when ToggleEvent.source is unavailable.
    expect(resolveToggleEventSource(nativeEvent, btnA, { forceFallback: true })).toEqual({ source: btnA, mode: 'fallback' })

    // Active element fallback when no tracked trigger was supplied.
    btnB.focus()
    const bareEvent = new Event('toggle')
    Object.defineProperty(bareEvent, 'target', { value: popup })
    expect(resolveToggleEventSource(bareEvent, null)).toEqual({ source: btnB, mode: 'fallback' })
  })

  it('tracks multiple buttons opening one shared popover and restores focus to the invoking trigger', () => {
    const btnA = document.createElement('button')
    btnA.setAttribute('popovertarget', 'info-pop')
    const btnB = document.createElement('button')
    btnB.setAttribute('popovertarget', 'info-pop')
    const popup = document.createElement('div')
    popup.id = 'info-pop'
    document.body.append(btnA, btnB, popup)

    const events: Array<{ open: boolean; source: Element | null; mode: string }> = []
    const tracker = new PopoverSourceTracker(popup, {
      forceFallback: true,
      restoreFocus: true,
      onToggle: details => events.push(details),
    })
    const disconnect = tracker.connect(document)

    btnB.click()
    const openEvt = new Event('toggle')
    Object.defineProperty(openEvt, 'newState', { value: 'open' })
    popup.dispatchEvent(openEvt)

    expect(tracker.source).toBe(btnB)
    expect(btnB.getAttribute('aria-expanded')).toBe('true')
    expect(btnB.dataset.open).toBe('true')
    expect(btnA.getAttribute('aria-expanded')).toBeNull()

    const closeEvt = new Event('toggle')
    Object.defineProperty(closeEvt, 'newState', { value: 'closed' })
    popup.dispatchEvent(closeEvt)

    expect(tracker.source).toBeNull()
    expect(btnB.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(btnB)
    expect(events).toHaveLength(2)
    disconnect()
  })
})

describe('691: Strict CSP utilities, Trusted Types, and inline-style-free Announcer', () => {
  it('builds SVG icons via DOM APIs with no inline style attribute', () => {
    const svg = createSvgIcon({
      className: 'test-icon',
      viewBox: '0 0 24 24',
      children: [{ tag: 'path', attrs: { d: 'M5 12h14' } }],
    })
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(svg.getAttribute('class')).toBe('test-icon')
    expect(svg.getAttribute('style')).toBeNull()
    expect(svg.querySelector('path')?.getAttribute('d')).toBe('M5 12h14')
  })

  it('wraps Trusted Types policies natively and escapes HTML in fallback mode', () => {
    expect(escapeTrustedHtmlText('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;')

    const fallback = createTrustedHtmlPolicy('test-fallback', undefined, { trustedTypes: null })
    expect(fallback.mode).toBe('fallback')
    expect(fallback.createHTML('<b>hi</b>')).toBe('&lt;b&gt;hi&lt;/b&gt;')

    const createPolicy = vi.fn((_name: string, rules: { createHTML: (v: string) => string }) => ({
      createHTML: (v: string) => ({ trusted: rules.createHTML(v) }),
    }))
    const native = createTrustedHtmlPolicy('test-native', undefined, { trustedTypes: { createPolicy } })
    expect(native.mode).toBe('native')
    expect(native.createHTML('<a>')).toEqual({ trusted: '&lt;a&gt;' })
    expect(createPolicy).toHaveBeenCalledOnce()
  })

  it('adopts and disposes constructable stylesheets safely', () => {
    const adopted: CSSStyleSheet[] = []
    class FakeSheet {
      text = ''
      replaceSync(css: string) { this.text = css }
    }
    vi.stubGlobal('CSSStyleSheet', FakeSheet)
    const fakeRoot = {
      get adoptedStyleSheets() { return adopted },
      set adoptedStyleSheets(next: CSSStyleSheet[]) {
        adopted.length = 0
        adopted.push(...next)
      },
    } as unknown as Document

    const manager = new AdoptedStyleManager(fakeRoot)
    expect(manager.supported).toBe(true)
    expect(manager.setRules('.a { color: red; }')).toEqual({ mode: 'adopted', active: true })
    expect(adopted).toHaveLength(1)
    expect((adopted[0] as unknown as FakeSheet).text).toBe('.a { color: red; }')

    manager.dispose()
    expect(adopted).toHaveLength(0)
    vi.unstubAllGlobals()
  })

  it('renders Announcer regions without inline style attributes', () => {
    vi.useFakeTimers()
    const announcer = new Announcer()
    announcer.announce('CSP safe status')
    const region = document.querySelector<HTMLElement>('[data-um-announcer]')!
    expect(region.getAttribute('style')).toBeNull()
    expect(region.classList.contains('um-sr-only')).toBe(true)
    vi.runAllTimers()
    expect(region.textContent).toBe('CSP safe status')
    announcer.dispose()
  })
})

describe('694: View Transition Types and HistoryDirectionTracker', () => {
  it('classifies forward, back, branch truncation, and replace navigations', () => {
    const tracker = new HistoryDirectionTracker('step-1')
    expect(tracker.navigate('step-2')).toBe('forward')
    expect(tracker.navigate('step-3')).toBe('forward')
    expect(tracker.navigate('step-2')).toBe('back')
    expect(tracker.navigate('step-3')).toBe('forward')
    expect(tracker.navigate('step-2')).toBe('back')
    expect(tracker.navigate('step-4')).toBe('forward')
    expect(tracker.depth).toBe(3)
    expect(tracker.navigate('step-4')).toBe('replace')
    expect(tracker.navigate('step-5', { replace: true })).toBe('replace')
    expect(tracker.stepTo(0, 'step-1')).toBe('back')
    expect(tracker.stepTo(2, 'step-5')).toBe('forward')
  })

  it('runs native startViewTransition with types, basic fallback, instant fallback, and reduced-motion skip', async () => {
    expect(transitionTypesForDirection('forward')).toEqual(['um-nav-forward'])
    expect(transitionTypesForDirection('back', ['um-custom'])).toEqual(['um-nav-back', 'um-custom'])

    // 1. Native mode with types.
    const calls: unknown[] = []
    const fakeDoc = {
      documentElement: document.documentElement,
      startViewTransition(arg: { update: () => void; types?: string[] } | (() => void)) {
        calls.push(arg)
        const fn = typeof arg === 'function' ? arg : arg.update
        fn()
        return { updateCallbackDone: Promise.resolve(), finished: Promise.resolve() }
      },
    } as unknown as Document

    let ran = 0
    const nativeRes = await runViewTransition(() => { ran++ }, {
      direction: 'back',
      env: {
        document: fakeDoc,
        cssSupports: () => true,
        matchMedia: () => ({ matches: false }),
      },
    })
    expect(nativeRes).toEqual({ mode: 'native', direction: 'back', types: ['um-nav-back'] })
    expect(ran).toBe(1)
    expect((calls[0] as { types: string[] }).types).toEqual(['um-nav-back'])

    // 2. Fallback basic mode (Level 1 startViewTransition without types).
    let attrDuringUpdate: string | null = null
    const basicRes = await runViewTransition(() => {
      attrDuringUpdate = document.documentElement.getAttribute('data-um-transition')
    }, {
      direction: 'forward',
      env: {
        document: fakeDoc,
        cssSupports: () => false,
        matchMedia: () => ({ matches: false }),
      },
    })
    expect(basicRes.mode).toBe('fallback-basic')
    expect(attrDuringUpdate).toBe('forward')
    expect(document.documentElement.hasAttribute('data-um-transition')).toBe(false)

    // 3. Fallback instant mode (no startViewTransition at all).
    const instantRes = await runViewTransition(() => {
      attrDuringUpdate = document.documentElement.getAttribute('data-um-transition')
    }, {
      direction: 'back',
      env: {
        document: { documentElement: document.documentElement } as unknown as Document,
        cssSupports: () => false,
        matchMedia: () => ({ matches: false }),
      },
    })
    expect(instantRes.mode).toBe('fallback-instant')
    expect(attrDuringUpdate).toBe('back')
    expect(document.documentElement.hasAttribute('data-um-transition')).toBe(false)

    // 4. Reduced motion skips startViewTransition.
    const startSpy = vi.fn()
    const reducedRes = await runViewTransition(() => { ran++ }, {
      direction: 'forward',
      env: {
        document: { documentElement: document.documentElement, startViewTransition: startSpy } as unknown as Document,
        cssSupports: () => true,
        matchMedia: () => ({ matches: true }),
      },
    })
    expect(reducedRes.mode).toBe('reduced-motion')
    expect(startSpy).not.toHaveBeenCalled()
    expect(ran).toBe(2)
  })
})
