import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AdoptedStyleManager,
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

const cssDirectory = resolve(import.meta.dirname, '../css')
const readCss = (name: string) => readFileSync(resolve(cssDirectory, name), 'utf8')

const commandEvent = (command: string, source: Element | null = null) =>
  Object.assign(new Event('command', { cancelable: true }), { command, source })
const toggleEvent = (newState: 'open' | 'closed', source?: Element | null) =>
  Object.assign(new Event('toggle'), { newState }, source === undefined ? {} : { source })
const button = (attributes: Record<string, string> = {}) => {
  const node = document.createElement('button')
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  return node
}
function nativeDialog(id = 'dialog') {
  const dialog = document.createElement('dialog')
  dialog.id = id
  dialog.showModal = () => { dialog.open = true }
  dialog.close = (value) => {
    if (value !== undefined) dialog.returnValue = value
    dialog.open = false
    dialog.dispatchEvent(new Event('close'))
  }
  document.body.append(dialog)
  return dialog
}

afterEach(() => {
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-um-transition')
  vi.useRealTimers()
})

describe('browser feature detection', () => {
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
    expect(Object.keys(allTrue)).toHaveLength(10)
    expect(new Set(Object.values(allTrue))).toEqual(new Set([true]))
    expect(new Set(Object.values(allFalse))).toEqual(new Set([false]))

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
  it('never lets a scope limit match its own root, which would leave the scope empty (685)', () => {
    const limits = readdirSync(cssDirectory).filter(name => name.endsWith('.css')).flatMap(name =>
      [...readCss(name).matchAll(/@scope\s*\([^)]*\)\s*to\s*\(([^{]*)\)\s*\{/g)].map(match => ({ name, limit: match[1]! })))
    // density.css and text-size.css repeat the scopes of the component stylesheets.
    expect(limits.map(item => item.name)).toEqual(expect.arrayContaining(['accordion.css', 'card.css']))
    for (const { name, limit } of limits) {
      for (const part of limit.split(',')) expect(part.trim(), name).toMatch(/^:scope\s+\S/)
    }
  })

  it('changes nothing for a card or an accordion that is not nested (685)', () => {
    for (const [name, outer] of [['card.css', ':where(.card'], ['accordion.css', ':where(.accordion']] as const) {
      const css = readCss(name)
      const scoped = css.slice(css.indexOf('@scope'))
      const inner = scoped.slice(scoped.indexOf('{') + 1)
      const selectors = [...inner.matchAll(/([^{};]*:scope[^{}]*)\{/g)].flatMap(match => match[1]!.trim().split(/,\s*(?=:where)/))
      expect(selectors.length).toBeGreaterThan(1)
      for (const selector of selectors) expect(selector.startsWith(outer), `${name}: ${selector}`).toBe(true)
    }
  })

  // jsdom has no style queries, so compare the declarations of the three ways to choose a color or variant.
  it.each([['chip.css', '.chip'], ['badge.css', '.badge']])('gives %s from a parent the look of its own attributes (686)', (name, component) => {
    const css = readCss(name).replaceAll(/\/\*[\s\S]*?\*\//g, '')
    const declarations = (body: string) => body.split(';').map(item => item.trim().replaceAll(/\s+/g, ' ')).filter(Boolean).sort()
    const queried = [...css.matchAll(/@container style\(--um-(color|variant): (\w+)\)\s*\{\s*([^{]+?)\s*\{([^{}]*)\}/g)]
    expect(queried.length).toBeGreaterThanOrEqual(6)
    for (const [, axis, value, selector, body] of queried) {
      expect(selector).toBe(`${component}:not([data-${axis}])`)
      const fallback = css.split(`[data-um-style-${axis}="${value}"] ${component}:not([data-${axis}])`)[1]
      expect(fallback, `${axis} ${value}`).toBeDefined()
      expect(declarations(fallback!.slice(fallback!.indexOf('{') + 1, fallback!.indexOf('}')))).toEqual(declarations(body!))
      // A nested rule may follow the declarations. A badge has one border for all variants, set by its outline rule.
      const own = css.match(new RegExp(`\\[data-${axis}="${value}"\\]\\s*\\{((?:[^{};]*;)*)`))?.[1]
      expect(own, `own ${axis} ${value}`).toBeDefined()
      const expected = declarations(own!).filter(item => name !== 'badge.css' || !item.startsWith('border:'))
      expect(declarations(body!), `own ${axis} ${value}`).toEqual(expected)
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

  it('uses :open only inside a forgiving :is() with [open] next to it (689)', () => {
    for (const name of readdirSync(cssDirectory).filter(file => file.endsWith('.css'))) {
      const css = readCss(name).replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(':is(:open, [open])', '')
        .replace(/@supports \(appearance: base-select\)[\s\S]*/, '')
      expect(css, name).not.toMatch(/:open\b/)
    }
    expect(readCss('modal.css')).toContain('&:is(:open, [open])')
    expect(readCss('accordion.css')).toContain('.accordion-item:is(:open, [open])')
  })

  it('leaves the transitions of the application alone when motion is reduced (694)', () => {
    const css = readCss('view-transition.css')
    expect(css.slice(css.indexOf('@media (prefers-reduced-motion'))).not.toContain('(*)')
  })

  it('gates appearance: base-select behind @supports and an opt-in data attribute (693)', () => {
    const selectCss = readCss('select.css')
    expect(selectCss).toContain('@supports (appearance: base-select)')
    expect(selectCss).toContain('.select-wrapper[data-styled-picker="true"] .select-native::picker(select)')
    expect(selectCss).toContain('appearance: base-select;')
    const picker = selectCss.slice(selectCss.indexOf('@supports (appearance: base-select)'))
    expect(picker).toContain('@media (forced-colors: active)')
    // `display` on every option would show options with the hidden attribute.
    expect(picker).toContain('.select-native option:not([hidden]) {')
    expect(picker).not.toContain('.select-native option {\n      display')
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

describe('687: <mark> fallback next to a framework', () => {
  it('keeps every text node that a framework may still hold', () => {
    const p = document.createElement('p')
    const before = document.createTextNode('Course ')
    const middle = document.createTextNode('credits for this course and that')
    const anchor = document.createTextNode('')
    p.append(before, middle, anchor)
    document.body.append(p)
    const highlight = new SearchHighlightController(p, { forceFallback: true })

    expect(highlight.update('course').count).toBe(2)
    expect(highlight.update('credits').count).toBe(1)
    expect(p.textContent).toBe('Course credits for this course and that')
    highlight.clear()
    expect([...p.childNodes]).toEqual([before, middle, anchor])
    expect(middle.data).toBe('credits for this course and that')

    // The framework writes new text into its own node while matches are marked.
    highlight.update('course')
    middle.data = 'hours'
    highlight.dispose()
    expect([...p.childNodes]).toEqual([before, middle, anchor])
    expect(p.textContent).toBe('Course hours')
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

  it('asks the owner before a command button opens the dialog, and opens only when it agrees', () => {
    const opener = button()
    const dialog = nativeDialog()
    document.body.append(opener)
    const abort = new AbortController()
    const controller = new DialogController(dialog, 'ctrl')
    controller.connect(abort.signal)
    const onRequestOpen = vi.fn()
    controller.update({ open: false, onRequestOpen })

    const refused = commandEvent('show-modal', opener)
    dialog.dispatchEvent(refused)
    expect(onRequestOpen).toHaveBeenCalledExactlyOnceWith(opener)
    // Otherwise the browser would open it against the owner's will.
    expect(refused.defaultPrevented).toBe(true)
    expect(dialog.open).toBe(false)

    onRequestOpen.mockImplementation(() => controller.update({ open: true, onRequestOpen }))
    dialog.dispatchEvent(commandEvent('show-modal', opener))
    expect(dialog.open).toBe(true)
    dialog.dispatchEvent(commandEvent('show-modal', opener))
    expect(onRequestOpen).toHaveBeenCalledTimes(2)

    // Safari leaves focus on the body when a button is clicked.
    controller.update({ open: false, onRequestOpen })
    expect(document.activeElement).toBe(opener)
    abort.abort()
  })

  it('leaves an owner without onRequestOpen to the browser', () => {
    const dialog = nativeDialog()
    const abort = new AbortController()
    const controller = new DialogController(dialog, 'ctrl')
    controller.connect(abort.signal)
    controller.update({ open: false })
    const event = commandEvent('show-modal')
    dialog.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    abort.abort()
  })

  it('sends one close request, and the owner can refuse it', () => {
    const dialog = nativeDialog()
    const abort = new AbortController()
    const controller = new DialogController(dialog, 'ctrl')
    controller.connect(abort.signal)
    const onRequestClose = vi.fn()
    controller.update({ open: true, onRequestClose })

    for (const command of ['close', 'request-close']) {
      const event = commandEvent(command, button({ value: 'saved' }))
      dialog.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    }
    expect(onRequestClose.mock.calls).toEqual([['action', 'saved'], ['action', 'saved']])
    expect(dialog.open).toBe(true)
    abort.abort()
  })

  it('closes from a button that has both data-dialog-close and a command the browser may not know', () => {
    const dialog = nativeDialog()
    const abort = new AbortController()
    const controller = new DialogController(dialog, 'ctrl')
    controller.connect(abort.signal)
    const close = button({ 'type': 'button', 'data-dialog-close': 'done', 'commandfor': 'dialog', 'command': 'request-close' })
    dialog.append(close)
    const onRequestClose = vi.fn()
    controller.update({ open: true, onRequestClose })
    const fallback = connectCommandInvokerFallback(document, { forceFallback: true })

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    close.dispatchEvent(click)
    expect(onRequestClose).toHaveBeenCalledExactlyOnceWith('action', 'done')
    // The prevented click also stops the command of the browser, so the request is not sent twice.
    expect(click.defaultPrevented).toBe(true)
    fallback.dispose()
    abort.abort()
  })

  it('tells the owner about a dialog that a command button opened before the scripts ran', () => {
    const dialog = nativeDialog()
    dialog.showModal()
    const abort = new AbortController()
    const controller = new DialogController(dialog, 'ctrl')
    controller.connect(abort.signal)
    const onRequestOpen = vi.fn()
    const onRequestClose = vi.fn()
    controller.update({ open: false, onRequestOpen, onRequestClose })
    expect(onRequestOpen).toHaveBeenCalledExactlyOnceWith(null)
    expect(dialog.open).toBe(true)

    // An owner that never accepted has no state to change, so its dialog still closes.
    controller.requestClose('action', 'x')
    expect(onRequestClose).toHaveBeenCalledExactlyOnceWith('action', 'x')
    expect(dialog.open).toBe(false)
    abort.abort()
  })

  it('ignores commands and buttons that browsers with commands ignore', () => {
    const dialog = nativeDialog()
    dialog.returnValue = 'before'
    dialog.showModal()
    const onCommand = vi.fn()
    dialog.addEventListener('command', onCommand)
    const fallback = connectCommandInvokerFallback(document, { forceFallback: true })
    const press = (attributes: Record<string, string>, parent: Element = document.body) => {
      const node = button({ commandfor: 'dialog', ...attributes })
      parent.append(node)
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      node.dispatchEvent(event)
      return event
    }
    const form = document.createElement('form')
    form.addEventListener('submit', event => event.preventDefault())
    document.body.append(form)

    press({ command: 'explode' })
    press({ command: 'toggle-popover' })
    press({ command: 'close', type: 'submit' }, form)
    expect(press({ command: 'close' }, form).defaultPrevented).toBe(true)
    expect(onCommand).not.toHaveBeenCalled()

    press({ command: '--custom' })
    expect(onCommand).toHaveBeenCalledOnce()
    press({ command: 'CLOSE', type: 'button' }, form)
    expect(onCommand).toHaveBeenCalledTimes(2)
    expect(dialog.open).toBe(false)
    // No value attribute: the return value stays.
    expect(dialog.returnValue).toBe('before')
    fallback.dispose()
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

describe('690: closing a shared popover', () => {
  const setup = (options: ConstructorParameters<typeof PopoverSourceTracker>[1] = {}) => {
    const popup = document.createElement('div')
    popup.id = 'pop'
    const opener = button({ popovertarget: 'pop' })
    const inside = button({ popovertarget: 'pop', popovertargetaction: 'hide' })
    popup.append(inside)
    document.body.append(opener, popup)
    const onToggle = vi.fn()
    const tracker = new PopoverSourceTracker(popup, { restoreFocus: true, onToggle, ...options })
    tracker.connect(document)
    return { popup, opener, inside, onToggle, tracker }
  }

  it.each([['fallback', undefined], ['native', true]] as const)('returns to the opener when a button inside closes it (%s)', (mode, native) => {
    const { popup, opener, inside, onToggle } = setup()
    opener.click()
    popup.dispatchEvent(toggleEvent('open', native && opener))
    inside.focus()
    inside.click()
    popup.dispatchEvent(toggleEvent('closed', native && inside))
    expect(document.activeElement).toBe(opener)
    expect(inside.hasAttribute('aria-expanded')).toBe(false)
    expect(opener.getAttribute('aria-expanded')).toBe('false')
    expect(onToggle.mock.calls).toEqual([[{ open: true, source: opener, mode }], [{ open: false, source: opener, mode }]])
  })

  it('leaves focus where the user moved it', () => {
    const { popup, opener } = setup()
    const elsewhere = document.createElement('input')
    document.body.append(elsewhere)
    opener.click()
    popup.dispatchEvent(toggleEvent('open'))
    elsewhere.focus()
    popup.dispatchEvent(toggleEvent('closed'))
    expect(document.activeElement).toBe(elsewhere)
  })

  it('does not name a button when the browser says that code opened the popover', () => {
    const { popup, opener, tracker } = setup()
    popup.dispatchEvent(toggleEvent('open', null))
    expect(tracker.source).toBeNull()
    expect(resolveToggleEventSource(toggleEvent('open', null), opener)).toEqual({ source: null, mode: 'native' })
  })
})

describe('691: Strict CSP utilities, and Trusted Types', () => {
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

  it('recognizes a jump over several history entries', () => {
    const tracker = new HistoryDirectionTracker('a')
    for (const key of ['b', 'c', 'd']) tracker.navigate(key)
    expect(tracker.navigate('a')).toBe('back')
    expect(tracker.depth).toBe(4)
    expect(tracker.navigate('d')).toBe('forward')
    expect(tracker.position).toBe(3)
  })

  const transitionDocument = (start: (update: () => unknown) => object) => ({
    documentElement: document.documentElement,
    startViewTransition: (arg: (() => unknown) | { update: () => unknown }) => start(typeof arg === 'function' ? arg : arg.update),
  }) as unknown as Document
  const env = (doc: Document, types: boolean) => ({ document: doc, cssSupports: () => types, matchMedia: () => ({ matches: false }) })

  it.each([['native', true], ['fallback-basic', false]])('reports a failed update to the caller and leaves no attribute (%s)', async (_mode, types) => {
    const doc = transitionDocument(update => {
      const done = Promise.resolve().then(update)
      const failed = done.then(() => {})
      return { updateCallbackDone: done, ready: failed, finished: failed }
    })
    await expect(runViewTransition(() => { throw new Error('load failed') }, { env: env(doc, types) })).rejects.toThrow('load failed')
    expect(document.documentElement.hasAttribute('data-um-transition')).toBe(false)
  })

  it('keeps the direction of the newer navigation when an older one ends', async () => {
    const finish: Array<() => void> = []
    const doc = transitionDocument(update => {
      update()
      // A newer transition skips this one, which rejects `ready`.
      return {
        updateCallbackDone: Promise.resolve(),
        ready: Promise.reject(new DOMException('Skipped', 'AbortError')),
        finished: new Promise<void>(resolve => { finish.push(resolve) }),
      }
    })
    const first = runViewTransition(() => {}, { direction: 'forward', env: env(doc, false) })
    const second = runViewTransition(() => {}, { direction: 'back', env: env(doc, false) })
    finish[0]!()
    await first
    expect(document.documentElement.getAttribute('data-um-transition')).toBe('back')
    finish[1]!()
    await second
    expect(document.documentElement.hasAttribute('data-um-transition')).toBe(false)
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
