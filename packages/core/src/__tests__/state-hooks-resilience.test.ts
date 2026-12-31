import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAsyncAction,
  createCountdownTimer,
  createCrossTabState,
  createDictation,
  createFormDraft,
  createFullscreen,
  createIdle,
  createInViewport,
  createNetworkStatus,
  createPrintSection,
  createScrollPosition,
  createShare,
  createSpeechSynthesis,
  createTableUrlState,
  createThrottle,
  createUnsavedChanges,
  extractSafeFormValues,
  parseTableUrlState,
  sanitizeFormDraft,
  serializeTableUrlState,
} from '../index.js'

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  document.body.replaceChildren()
  document.title = ''
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function form(html: string): HTMLFormElement {
  const element = document.createElement('form')
  element.innerHTML = html
  document.body.append(element)
  return element
}

function leavePage(): boolean {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('unsaved changes (619)', () => {
  function link(href: string, attributes = ''): HTMLAnchorElement {
    document.body.insertAdjacentHTML('beforeend', `<a href="${href}" ${attributes}><b>Go</b></a>`)
    return document.body.lastElementChild as HTMLAnchorElement
  }
  /** Stands in for a client-side router: handles plain link clicks and never loads a page. */
  function router() {
    const visited: string[] = []
    const onClick = (event: Event) => {
      if (event.defaultPrevented) return
      event.preventDefault()
      visited.push((event.target as Element).closest('a')!.getAttribute('href')!)
    }
    document.body.addEventListener('click', onClick)
    return { visited, stop: () => document.body.removeEventListener('click', onClick) }
  }

  it('gives a confirmed link click back to the router instead of loading the page', async () => {
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValue(true)
    const guard = createUnsavedChanges({ dirty: true, interceptLinks: true, confirm })
    const app = router()
    const anchor = link('/courses')

    anchor.querySelector('b')!.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(app.visited).toEqual([])

    anchor.querySelector('b')!.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(app.visited).toEqual(['/courses'])
    expect(confirm).toHaveBeenCalledTimes(2)

    guard.dispose()
    app.stop()
  })

  it.each(['mailto:a@example.ua', 'tel:+380441234567', 'https://other.example/', '#notes', '/#notes'])(
    'does not ask about %s',
    async (href) => {
      const confirm = vi.fn(() => false)
      const guard = createUnsavedChanges({ dirty: true, interceptLinks: true, confirm })
      const app = router()
      link(href).click()
      await vi.advanceTimersByTimeAsync(0)
      expect(confirm).not.toHaveBeenCalled()
      expect(app.visited).toEqual([href])
      guard.dispose()
      app.stop()
    },
  )

  it('asks once when a confirmed navigation unloads the page a moment later, then guards again', async () => {
    const guard = createUnsavedChanges({ dirty: true, confirm: () => true })
    expect(await guard.guardNavigation(() => {})).toBe(true)
    // Browsers fire beforeunload in a later task, after the navigation call has returned.
    await vi.advanceTimersByTimeAsync(10)
    expect(leavePage()).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(leavePage()).toBe(true)
    guard.dispose()
  })
})

describe('form drafts (620)', () => {
  it('never stores card data, hidden tokens or sensitive names in any spelling', () => {
    const element = form(`
      <input name="title" value="Алгебра">
      <input type="hidden" name="authenticity" value="hidden-value">
      <input name="holder" autocomplete="section-pay cc-name" value="OLENA K">
      <input name="n1" autocomplete="cc-number" value="4111111111111111">
      <input name="n2" autocomplete="billing cc-exp" value="12/29">
      <input name="cardNumber" value="4111">
      <input name="card_number" value="4111">
      <input name="cvv2" value="123">
      <input name="csrf_token" value="t1">
      <input name="accessToken" value="t2">
      <input name="user[pwd]" value="p1">
      <input name="shopping" value="kept"><input name="discard" value="kept">
    `)
    expect(extractSafeFormValues(element)).toEqual({ title: 'Алгебра', shopping: 'kept', discard: 'kept' })
    expect(sanitizeFormDraft({ title: 'A', payment: { cardNumber: '4111', csrfToken: 'x', city: 'Львів' } }))
      .toEqual({ title: 'A', payment: { city: 'Львів' } })
  })

  it('keeps the built-in protection when an application adds its own patterns', () => {
    const pattern = /note/g
    const values = { password: 'p', note1: 'x', note2: 'x', title: 'A' }
    expect(sanitizeFormDraft(values, { excludePatterns: [pattern] })).toEqual({ title: 'A' })
    expect(sanitizeFormDraft(values, { excludePatterns: [] })).toEqual({ note1: 'x', note2: 'x', title: 'A' })
  })

  it('stores a named hidden or falsely matched field only when it is listed, but never a password input', () => {
    const element = form(`
      <input type="hidden" name="country" value="UA">
      <input name="pin" value="map-pin">
      <input type="password" name="code" value="p">
    `)
    expect(extractSafeFormValues(element, { includeFields: ['country', 'pin', 'code'] }))
      .toEqual({ country: 'UA', pin: 'map-pin' })
  })

  it('filters class instances the same way as plain objects', () => {
    class Account { constructor(readonly name: string, readonly password: string) {} }
    const draft = createFormDraft({ key: 'd' })
    draft.save({ account: new Account('Olena', 'secret'), due: new Date(0) })
    expect(localStorage.getItem('d')).toContain('Olena')
    expect(localStorage.getItem('d')).toContain('1970-01-01')
    expect(localStorage.getItem('d')).not.toContain('secret')
    draft.dispose()
  })

  it('still offers the earlier draft when the person starts typing before answering', () => {
    const earlier = createFormDraft({ key: 'd' })
    earlier.save({ text: 'long earlier text' })
    earlier.dispose()

    const draft = createFormDraft<{ text: string }>({ key: 'd' })
    draft.save({ text: 'n' })
    expect(draft.getSnapshot()).toMatchObject({ hasDraft: true, draft: { text: 'long earlier text' } })
    expect(draft.restore()).toEqual({ text: 'long earlier text' })
    draft.dispose()
  })

  it('discards only the offered draft, not what was typed after the offer', () => {
    localStorage.setItem('d', JSON.stringify({ version: 1, savedAt: Date.now(), data: { text: 'old' } }))
    const draft = createFormDraft<{ text: string }>({ key: 'd' })
    draft.save({ text: 'new' })
    draft.discard()
    expect(draft.getSnapshot()).toMatchObject({ status: 'discarded', hasDraft: false })
    expect(localStorage.getItem('d')).toContain('new')
    draft.clear()
    expect(localStorage.getItem('d')).toBeNull()
    draft.dispose()
  })

  it('writes waiting text when the form unmounts or the page is hidden, but not after submit', () => {
    const draft = createFormDraft<{ text: string }>({ key: 'd', debounceMs: 500 })
    draft.save({ text: 'one' })
    window.dispatchEvent(new Event('pagehide'))
    expect(localStorage.getItem('d')).toContain('one')

    draft.save({ text: 'two' })
    draft.clear()
    draft.dispose()
    expect(localStorage.getItem('d')).toBeNull()

    const next = createFormDraft<{ text: string }>({ key: 'd', debounceMs: 500 })
    next.save({ text: 'three' })
    next.dispose()
    expect(localStorage.getItem('d')).toContain('three')
  })

  it('separates two people and two forms on one computer', () => {
    const olena = createFormDraft({ key: 'grade', scope: 'olena' })
    olena.save({ text: 'private' })
    const taras = createFormDraft({ key: 'grade', scope: 'taras' })
    expect(taras.getSnapshot().hasDraft).toBe(false)
    taras.save({ text: 'other' })
    olena.clear()
    expect(createFormDraft({ key: 'grade', scope: 'taras' }).getSnapshot().draft).toEqual({ text: 'other' })
    olena.dispose()
    taras.dispose()
  })

  it('forgets a draft after a week unless told otherwise', () => {
    const week = 7 * 24 * 60 * 60 * 1000
    const write = () => localStorage.setItem('d', JSON.stringify({ version: 1, savedAt: 0, data: { a: 1 } }))
    write()
    expect(createFormDraft({ key: 'd', now: () => week }).getSnapshot().status).toBe('available')
    expect(createFormDraft({ key: 'd', now: () => week + 1 }).getSnapshot().status).toBe('expired')
    write()
    expect(createFormDraft({ key: 'd', maxAgeMs: Infinity, now: () => week * 99 }).getSnapshot().status).toBe('available')
  })
})

describe('single action (621)', () => {
  it('keeps a finished action successful when the success callback throws', async () => {
    const onError = vi.fn()
    const action = createAsyncAction(async () => 'saved', {
      onSuccess: () => { throw new Error('callback') },
      onError,
    })
    await expect(action.run()).rejects.toThrow('callback')
    expect(action.getSnapshot()).toMatchObject({ status: 'success', busy: false, data: 'saved' })
    expect(onError).not.toHaveBeenCalled()
  })

  it('aborts the request signal on cancel and on unmount', async () => {
    const signals: AbortSignal[] = []
    const action = createAsyncAction(() => {
      signals.push(action.signal!)
      return new Promise<void>(() => {})
    })
    void action.run()
    action.cancel()
    void action.run()
    expect(signals.map(signal => signal.aborted)).toEqual([true, false])
    action.dispose()
    expect(signals[1]!.aborted).toBe(true)
  })
})

describe('table state in the address (624)', () => {
  const schema = {
    sortableColumns: ['name', 'date'],
    defaults: { sort: { column: 'date', direction: 'desc' as const }, filters: { status: 'active' } },
  }

  it('remembers that a default sort or filter was switched off', () => {
    const cleared = { sort: null, filters: {}, page: 1, pageSize: 20 }
    const address = serializeTableUrlState(cleared, schema, '?tab=grades')
    expect(new URLSearchParams(address).get('tab')).toBe('grades')
    expect(parseTableUrlState(address, schema)).toEqual(cleared)
  })

  it('keeps the history entry data that a router stores', () => {
    window.history.replaceState({ key: 'router-key', idx: 3 }, '', '/?q=x')
    const table = createTableUrlState({ sortableColumns: ['name'] })
    table.toggleSort('name')
    expect(window.location.search).toBe('?q=x&sort=name&dir=asc')
    expect(window.history.state).toEqual({ key: 'router-key', idx: 3 })
    table.dispose()
  })
})

describe('connection (628)', () => {
  it('does not call a fast connection slow because data saving is on', () => {
    vi.stubGlobal('navigator', {
      onLine: true,
      connection: Object.assign(new EventTarget(), { effectiveType: '4g', saveData: true, rtt: 50, downlink: 10 }),
    })
    const network = createNetworkStatus()
    expect(network.getSnapshot()).toMatchObject({ quality: 'good', saveData: true })
    network.dispose()
  })
})

describe('element on screen (629)', () => {
  it('stays seen in once mode when the element is replaced', () => {
    let callback!: IntersectionObserverCallback
    vi.stubGlobal('IntersectionObserver', class {
      constructor(next: IntersectionObserverCallback) { callback = next }
      observe() {}
      disconnect() {}
    })
    const viewport = createInViewport({ once: true })
    const placeholder = document.createElement('div')
    viewport.observe(placeholder)
    callback([{ target: placeholder, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
    viewport.observe(null)
    viewport.observe(document.createElement('section'))
    expect(viewport.getSnapshot().inView).toBe(true)
    viewport.dispose()
  })
})

describe('scroll direction (630)', () => {
  it('does not report scrolling down when the page bounces back from the top', () => {
    const box = document.createElement('div')
    const scroll = createScrollPosition()
    box.scrollTop = 40
    scroll.observe(box)
    const move = (y: number) => {
      Object.defineProperty(box, 'scrollTop', { configurable: true, value: y })
      box.dispatchEvent(new Event('scroll'))
    }
    move(0)
    move(-60)
    move(-10)
    move(0)
    expect(scroll.getSnapshot()).toMatchObject({ directionY: 'up', y: 0, atTop: true })
    scroll.dispose()
  })
})

it('reads the scroll position of a window from another frame (630)', () => {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  const inner = frame.contentWindow!
  Object.defineProperty(inner, 'scrollY', { value: 40, configurable: true })
  const scroll = createScrollPosition()
  scroll.observe(inner)
  expect(scroll.getSnapshot()).toMatchObject({ y: 40, atTop: false })
  scroll.dispose()
})

describe('full screen (638)', () => {
  it('reports one failed request once', async () => {
    const box = document.createElement('div')
    Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true })
    document.exitFullscreen = async () => {}
    box.requestFullscreen = async () => {
      document.dispatchEvent(new Event('fullscreenerror'))
      throw new TypeError('denied')
    }
    const onError = vi.fn()
    const fullscreen = createFullscreen({ target: () => box, onError })
    expect(await fullscreen.enter()).toBe(false)
    expect(onError).toHaveBeenCalledTimes(1)
    fullscreen.dispose()
  })
})

describe('idle person (640)', () => {
  it('reports idle after sleep even when the first thing that happens is a mouse move', () => {
    let clock = 0
    const events: string[] = []
    const idle = createIdle({
      timeoutMs: 60_000,
      now: () => clock,
      onIdle: () => events.push('idle'),
      onActive: () => events.push('active'),
    })
    clock = 8 * 60 * 60 * 1000
    window.dispatchEvent(new Event('pointermove'))
    expect(events).toEqual(['idle', 'active'])
    idle.dispose()
  })

  it('sees activity inside a scrolling panel and in widgets that stop events', () => {
    const idle = createIdle({ timeoutMs: 1000 })
    const panel = document.createElement('div')
    panel.addEventListener('keydown', event => event.stopPropagation())
    document.body.append(panel)
    vi.advanceTimersByTime(900)
    panel.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(900)
    panel.dispatchEvent(new Event('keydown', { bubbles: true }))
    vi.advanceTimersByTime(900)
    expect(idle.getSnapshot().idle).toBe(false)
    idle.dispose()
  })

  it('starts counting again after a pause and accepts a very long timeout', () => {
    const idle = createIdle({ timeoutMs: 1000 })
    idle.pause()
    vi.advanceTimersByTime(60_000)
    idle.resume()
    vi.advanceTimersByTime(999)
    expect(idle.getSnapshot().idle).toBe(false)
    vi.advanceTimersByTime(1)
    expect(idle.getSnapshot().idle).toBe(true)
    idle.dispose()

    const timer = vi.spyOn(globalThis, 'setTimeout')
    createIdle({ timeoutMs: 60 * 24 * 60 * 60 * 1000 }).dispose()
    expect(timer.mock.calls.at(-1)![1]).toBeLessThanOrEqual(2 ** 31 - 1)
  })
})

describe('countdown (641)', () => {
  it('ends on time, not at the next tick', () => {
    const onComplete = vi.fn()
    const countdown = createCountdownTimer({ durationMs: 2500, intervalMs: 1000, onComplete })
    countdown.start()
    vi.advanceTimersByTime(2499)
    expect(onComplete).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onComplete).toHaveBeenCalledTimes(1)
    countdown.dispose()
  })

  it('completes when paused after the time already ran out during sleep', () => {
    let clock = 0
    const onComplete = vi.fn()
    const countdown = createCountdownTimer({ durationMs: 1000, now: () => clock, onComplete })
    countdown.start()
    clock = 999_999
    countdown.pause()
    expect(countdown.getSnapshot()).toMatchObject({ completed: true, running: false, remainingMs: 0 })
    expect(onComplete).toHaveBeenCalledTimes(1)
    countdown.dispose()
  })
})

describe('several tabs (642)', () => {
  /** Real browsers deliver messages later, so two tabs can write before either hears the other. */
  class DelayedChannel extends EventTarget {
    static all = new Set<DelayedChannel>()
    static sent = 0
    static queue: (() => void)[] = []
    constructor(readonly name: string) {
      super()
      DelayedChannel.all.add(this)
    }
    postMessage(data: unknown) {
      DelayedChannel.sent += 1
      for (const other of DelayedChannel.all) {
        if (other === this || other.name !== this.name) continue
        DelayedChannel.queue.push(() => other.dispatchEvent(new MessageEvent('message', { data })))
      }
    }
    close() { DelayedChannel.all.delete(this) }
    static deliver(limit = 50) {
      let count = 0
      while (DelayedChannel.queue.length > 0 && count < limit) {
        count += 1
        DelayedChannel.queue.shift()!()
      }
      return count
    }
  }

  /** A separate copy of the module, so the in-page bus is not shared: a second tab. */
  async function openTab() {
    vi.resetModules()
    return (await import('../cross-tab-state.js')).createCrossTabState
  }

  beforeEach(() => {
    DelayedChannel.all.clear()
    DelayedChannel.queue = []
    DelayedChannel.sent = 0
    vi.stubGlobal('BroadcastChannel', DelayedChannel)
  })

  it('ends with one value when two tabs write at the same time', async () => {
    const a = (await openTab())('k', { defaultValue: 0 })
    const b = (await openTab())('k', { defaultValue: 0 })
    DelayedChannel.deliver()
    a.set(1)
    b.set(2)
    DelayedChannel.deliver()
    expect(a.getSnapshot().value).toBe(b.getSnapshot().value)
    a.dispose()
    b.dispose()
  })

  it('keeps a value written before the answer of an older tab arrives', async () => {
    const old = (await openTab())('k', { defaultValue: 'default' })
    old.set('old')
    DelayedChannel.deliver()
    vi.advanceTimersByTime(1000)
    const fresh = (await openTab())('k', { defaultValue: 'default' })
    fresh.set('new')
    DelayedChannel.deliver()
    expect([old.getSnapshot().value, fresh.getSnapshot().value]).toEqual(['new', 'new'])
    old.dispose()
    fresh.dispose()
  })

  it('does not loop when each tab writes the object it has just received', async () => {
    const a = (await openTab())('k', { defaultValue: { n: 0 } })
    const b = (await openTab())('k', { defaultValue: { n: 0 } })
    a.subscribe(() => a.set({ ...a.getSnapshot().value }))
    b.subscribe(() => b.set({ ...b.getSnapshot().value }))
    DelayedChannel.deliver()
    a.set({ n: 1 })
    expect(DelayedChannel.deliver()).toBeLessThan(5)
    expect(b.getSnapshot().value).toEqual({ n: 1 })
    a.dispose()
    b.dispose()
  })

  it('shares the value inside one page when storage and channels are blocked', () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    const first = createCrossTabState('k', { defaultValue: 'a', storage: null })
    first.set('b')
    const second = createCrossTabState('k', { defaultValue: 'a', storage: null })
    expect(second.getSnapshot()).toEqual({ value: 'b', transport: 'memory' })
    second.set('c')
    expect(first.getSnapshot().value).toBe('c')
    first.dispose()
    second.dispose()
  })
})

describe('share (643)', () => {
  it('does not copy the text when the button is pressed twice while the menu is open', async () => {
    let close!: () => void
    const share = vi.fn(() => new Promise<void>((resolve) => { close = resolve }))
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { share, clipboard: { writeText } })
    const controller = createShare()
    const first = controller.share({ url: 'https://example.ua' })
    const second = controller.share({ url: 'https://example.ua' })
    close()
    expect(await Promise.all([first, second])).toEqual(['shared', 'shared'])
    expect(share).toHaveBeenCalledTimes(1)
    expect(writeText).not.toHaveBeenCalled()
    controller.dispose()
  })
})

describe('print one part (644)', () => {
  function receipt(): HTMLElement {
    document.body.innerHTML = '<header>Menu</header><main><section>Receipt</section></main>'
    return document.querySelector('section')!
  }
  const menuHidden = () => document.querySelector('header')!.hasAttribute('data-um-print-hidden')

  it('keeps the rest hidden until printing ends in browsers where print() returns at once', async () => {
    vi.stubGlobal('print', vi.fn())
    const section = receipt()
    const controller = createPrintSection({ target: () => section, documentTitle: 'Receipt' })
    controller.print()
    await vi.advanceTimersByTimeAsync(2000)
    expect(menuHidden()).toBe(true)
    expect(controller.getSnapshot().printing).toBe(true)

    window.dispatchEvent(new Event('afterprint'))
    expect(menuHidden()).toBe(false)
    expect(document.title).toBe('')
    expect(controller.getSnapshot().printing).toBe(false)
    controller.dispose()
  })

  it('restores the page when it is used again without an afterprint event, on failure and on unmount', () => {
    vi.stubGlobal('print', vi.fn())
    const section = receipt()
    const controller = createPrintSection({ target: () => section })
    controller.print()
    window.dispatchEvent(new Event('pointerdown'))
    expect(menuHidden()).toBe(false)

    vi.stubGlobal('print', () => { throw new Error('blocked') })
    expect(() => controller.print()).toThrow('blocked')
    expect(menuHidden()).toBe(false)
    expect(controller.getSnapshot().printing).toBe(false)

    vi.stubGlobal('print', vi.fn())
    controller.print()
    controller.dispose()
    expect(menuHidden()).toBe(false)
  })

  const adoptedRules = () => document.adoptedStyleSheets.flatMap(sheet => Array.from(sheet.cssRules, rule => rule.cssText)).join()

  it('adds no <style> element, which a strict Content Security Policy would block', () => {
    vi.stubGlobal('print', vi.fn())
    const own = new CSSStyleSheet()
    document.adoptedStyleSheets = [own]
    const section = receipt()
    const controller = createPrintSection({ target: () => section, pageStyle: 'section { color: black; }' })
    controller.print()
    expect(document.querySelector('style')).toBeNull()
    expect(adoptedRules()).toMatch(/^@media print.*\[data-um-print-hidden\][^}]*display: none.*section[^}]*color: black/s)

    controller.dispose()
    expect(document.adoptedStyleSheets).toEqual([own])
    document.adoptedStyleSheets = []
  })

  it('uses a <style> element in browsers without shared style sheets', () => {
    vi.stubGlobal('print', vi.fn())
    vi.stubGlobal('CSSStyleSheet', undefined)
    const section = receipt()
    const controller = createPrintSection({ target: () => section })
    controller.print()
    expect(document.querySelector('style')!.textContent).toContain('[data-um-print-hidden] { display: none !important; }')
    controller.dispose()
    expect(document.querySelector('style')).toBeNull()
  })

  it('does not stay in the printing state for an element that is not on the page', () => {
    vi.stubGlobal('print', vi.fn())
    const controller = createPrintSection({ target: () => document.createElement('p') })
    expect(controller.print()).toBe(false)
    expect(controller.getSnapshot().printing).toBe(false)
  })
})

describe('throttle (645)', () => {
  it('is not stuck when the computer clock moves back', () => {
    let clock = 3_600_000
    const fn = vi.fn()
    const throttle = createThrottle(fn, { intervalMs: 100, now: () => clock })
    throttle.call()
    clock = 0
    throttle.call()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('speech (647)', () => {
  function stubSpeech() {
    const synth = Object.assign(new EventTarget(), {
      paused: false,
      getVoices: () => [
        { name: 'Lesya', lang: 'uk-UA', voiceURI: 'uk', localService: true, default: false },
        { name: 'Samantha', lang: 'en-US', voiceURI: 'en', localService: true, default: true },
      ],
      speak: vi.fn(),
      cancel: vi.fn(),
      pause: vi.fn(() => { synth.paused = true }),
      resume: vi.fn(() => { synth.paused = false }),
    })
    vi.stubGlobal('speechSynthesis', synth)
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} })
    return synth
  }

  it('does not stop another component when a silent one unmounts', () => {
    const synth = stubSpeech()
    const speaking = createSpeechSynthesis({ lang: 'uk' })
    const silent = createSpeechSynthesis({ lang: 'uk' })
    speaking.speak('Привіт')
    synth.cancel.mockClear()
    silent.dispose()
    expect(synth.cancel).not.toHaveBeenCalled()
    speaking.dispose()
    expect(synth.cancel).toHaveBeenCalledTimes(1)
  })

  it('speaks again after a paused text was replaced', () => {
    const synth = stubSpeech()
    const speech = createSpeechSynthesis()
    speech.speak('one')
    speech.pause()
    speech.speak('two')
    expect(synth.paused).toBe(false)
    speech.dispose()
  })

  it('keeps a language chosen by the person when unchanged options are applied again', () => {
    stubSpeech()
    const speech = createSpeechSynthesis({ lang: 'en-US' })
    speech.setLang('uk-UA')
    speech.setOptions({ lang: 'en-US' })
    expect(speech.getSnapshot().selectedVoice?.voiceURI).toBe('uk')
    speech.setOptions({ lang: 'en' })
    expect(speech.getSnapshot().selectedVoice?.voiceURI).toBe('en')
    speech.dispose()
  })
})

describe('dictation (648)', () => {
  const recorders: Recorder[] = []
  let availability: (lang: string) => Promise<string>
  class Recorder extends EventTarget {
    lang = ''
    continuous = false
    interimResults = false
    processLocally = false
    started = false
    aborted = false
    onstart: (() => void) | null = null
    onend: (() => void) | null = null
    onresult: ((event: unknown) => void) | null = null
    onerror: ((event: unknown) => void) | null = null
    start() {
      this.started = true
      recorders.push(this)
    }
    stop() {}
    abort() { this.aborted = true }
    say(text: string, isFinal = true) {
      this.onresult?.({ resultIndex: 0, results: [{ isFinal, length: 1, 0: { transcript: text } }] })
    }
    static available({ langs }: { langs: string[] }) { return availability(langs[0]!) }
  }

  beforeEach(() => {
    recorders.length = 0
    availability = async () => 'unavailable'
    vi.stubGlobal('SpeechRecognition', Recorder)
  })

  it('keeps the last words that the browser sends after the person presses stop', () => {
    const onTranscript = vi.fn()
    const dictation = createDictation({ disclosureAcknowledged: true, onTranscript })
    dictation.start()
    recorders[0]!.say('перше', false)
    dictation.stop()
    expect(dictation.getSnapshot().listening).toBe(false)
    recorders[0]!.say('перше речення')
    recorders[0]!.onend!()
    expect(dictation.getSnapshot()).toMatchObject({ transcript: 'перше речення', interimTranscript: '', status: 'idle' })
    expect(onTranscript).toHaveBeenLastCalledWith('перше речення', true)
    dictation.dispose()
  })

  it('can start again right after stop without mixing the two recordings', () => {
    const dictation = createDictation({ disclosureAcknowledged: true })
    dictation.start()
    dictation.stop()
    expect(dictation.start()).toBe(true)
    expect(recorders[0]!.aborted).toBe(true)
    recorders[0]!.onend?.()
    expect(dictation.getSnapshot().listening).toBe(true)
    dictation.dispose()
    expect(recorders[1]!.aborted).toBe(true)
  })

  it('asks again when the new language is not available on the device', async () => {
    availability = async lang => (lang === 'en-US' ? 'available' : 'downloadable')
    const dictation = createDictation({ lang: 'en-US' })
    await vi.advanceTimersByTimeAsync(0)
    expect(dictation.getSnapshot().onDevice).toBe(true)

    dictation.setLang('uk-UA')
    expect(dictation.getSnapshot()).toMatchObject({ onDevice: false, requiresDisclosure: true })
    expect(dictation.start()).toBe(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(dictation.getSnapshot().onDevice).toBe(false)
    expect(recorders).toHaveLength(0)
    dictation.dispose()
  })

  it('ignores a late answer about the previous language', async () => {
    const answers: ((value: string) => void)[] = []
    availability = () => new Promise((resolve) => { answers.push(resolve) })
    const dictation = createDictation({ lang: 'en-US' })
    dictation.setLang('uk-UA')
    answers[1]!('unavailable')
    answers[0]!('available')
    await vi.advanceTimersByTimeAsync(0)
    expect(dictation.getSnapshot().onDevice).toBe(false)
    dictation.dispose()
  })

  it('forces local recognition when it said that sound stays on the device', async () => {
    availability = async () => 'available'
    const dictation = createDictation({ lang: 'uk-UA', onDeviceOnly: true })
    expect(dictation.start()).toBe(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(dictation.getSnapshot().status).toBe('idle')
    expect(dictation.start()).toBe(true)
    expect(recorders[0]!).toMatchObject({ processLocally: true, lang: 'uk-UA' })
    dictation.dispose()
  })

  it('does not open the microphone without a click or key press', () => {
    const activation = { isActive: false, hasBeenActive: false }
    vi.stubGlobal('navigator', { language: 'uk-UA', userActivation: activation })
    const onError = vi.fn()
    const dictation = createDictation({ disclosureAcknowledged: true, onError })
    expect(dictation.start()).toBe(false)
    expect(dictation.getSnapshot()).toMatchObject({ status: 'error', error: 'user-action-required' })
    expect(onError).toHaveBeenCalledWith('user-action-required')
    expect(recorders).toHaveLength(0)
    activation.isActive = true
    expect(dictation.start()).toBe(true)
    dictation.dispose()
  })

  it('describes the running recording, not a later device check, and stops it when consent is withdrawn', async () => {
    let answer: (value: string) => void = () => {}
    availability = () => new Promise((resolve) => { answer = resolve })
    const dictation = createDictation({ lang: 'uk-UA', disclosureAcknowledged: true })
    dictation.start()
    answer('available')
    await vi.advanceTimersByTimeAsync(0)
    expect(dictation.getSnapshot()).toMatchObject({ listening: true, onDevice: false, processingLocation: 'cloud' })

    dictation.revokeDisclosure()
    expect(recorders[0]!.aborted).toBe(true)
    expect(dictation.getSnapshot()).toMatchObject({ listening: false, onDevice: true })

    dictation.start()
    dictation.setLang('en-US')
    dictation.setOptions({ disclosureAcknowledged: false })
    expect(dictation.getSnapshot()).toMatchObject({ listening: true, onDevice: true })
    expect(dictation.start()).toBe(true)
    expect(dictation.getSnapshot().listening).toBe(true)
    dictation.revokeDisclosure()
    expect(recorders[1]!.aborted).toBe(false)
    dictation.dispose()
  })

  it('stops a cloud recording that is still finishing or that the application no longer allows', () => {
    const dictation = createDictation({ disclosureAcknowledged: true })
    dictation.start()
    dictation.stop()
    dictation.revokeDisclosure()
    expect(recorders[0]!.aborted).toBe(true)

    dictation.acknowledgeDisclosure()
    dictation.start()
    dictation.setOptions({ disclosureAcknowledged: true, onDeviceOnly: true })
    expect(recorders[1]!.aborted).toBe(true)
    dictation.dispose()
  })

  it('keeps the given consent when unchanged options are applied again', () => {
    const dictation = createDictation({ disclosureAcknowledged: false })
    dictation.acknowledgeDisclosure()
    dictation.setOptions({ disclosureAcknowledged: false })
    expect(dictation.getSnapshot().disclosureAcknowledged).toBe(true)
    dictation.setOptions({ disclosureAcknowledged: true })
    dictation.setOptions({ disclosureAcknowledged: false })
    expect(dictation.getSnapshot().disclosureAcknowledged).toBe(false)
    dictation.dispose()
  })
})
