import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createDictation,
  createFullscreen,
  createIdle,
  createInViewport,
  createNetworkStatus,
  createPageVisibility,
  createPrintSection,
  createScrollPosition,
  createShare,
  createSpeechSynthesis,
  selectVoiceForLanguage,
} from '../index.js'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  document.head.querySelectorAll('[data-um-print-style]').forEach(el => el.remove())
})

describe('NetworkStatusController (628)', () => {
  it('honestly reports unknown quality when navigator.connection is absent, and offline when disconnected', () => {
    vi.stubGlobal('navigator', { onLine: true })
    const controller = createNetworkStatus()
    expect(controller.getSnapshot()).toEqual({
      online: true,
      quality: 'unknown',
      effectiveType: 'unknown',
      saveData: null,
      downlink: null,
      rtt: null,
      connectionSupported: false,
    })

    vi.stubGlobal('navigator', { onLine: false })
    window.dispatchEvent(new Event('offline'))
    expect(controller.getSnapshot()).toMatchObject({ online: false, quality: 'offline' })

    controller.dispose()
  })

  it('tracks navigator.connection slow/good quality changes and removes listeners on dispose', () => {
    const connection = new EventTarget() as EventTarget & {
      effectiveType: string
      saveData: boolean
      downlink: number
      rtt: number
    }
    connection.effectiveType = '4g'
    connection.saveData = false
    connection.downlink = 10
    connection.rtt = 40
    vi.stubGlobal('navigator', { onLine: true, connection })

    const controller = createNetworkStatus()
    expect(controller.getSnapshot()).toMatchObject({
      online: true,
      quality: 'good',
      effectiveType: '4g',
      connectionSupported: true,
    })

    connection.effectiveType = '2g'
    connection.rtt = 650
    connection.dispatchEvent(new Event('change'))
    expect(controller.getSnapshot()).toMatchObject({
      quality: 'slow',
      effectiveType: '2g',
      rtt: 650,
    })

    controller.dispose()
    connection.effectiveType = '4g'
    connection.rtt = 20
    connection.dispatchEvent(new Event('change'))
    expect(controller.getSnapshot().quality).toBe('slow')
  })
})

describe('InViewportController (629)', () => {
  it('tracks IntersectionObserver entries, supports once mode, and handles missing IntersectionObserver', () => {
    const records: { cb: IntersectionObserverCallback; elements: Set<Element>; disconnected: boolean }[] = []
    vi.stubGlobal('IntersectionObserver', class {
      private record
      constructor(cb: IntersectionObserverCallback) {
        this.record = { cb, elements: new Set<Element>(), disconnected: false }
        records.push(this.record)
      }
      observe(el: Element) { this.record.elements.add(el) }
      disconnect() { this.record.disconnected = true; this.record.elements.clear() }
    })

    const box = document.createElement('div')
    document.body.append(box)

    const ctrl = createInViewport({ once: true })
    ctrl.observe(box)
    expect(ctrl.getSnapshot()).toEqual({ inView: false, intersectionRatio: 0, supported: true })

    records[0]!.cb([{ target: box, isIntersecting: true, intersectionRatio: 0.75 } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(ctrl.getSnapshot()).toEqual({ inView: true, intersectionRatio: 0.75, supported: true })
    expect(records[0]!.disconnected).toBe(true)
    ctrl.dispose()

    vi.stubGlobal('IntersectionObserver', undefined)
    const fallbackCtrl = createInViewport({ fallback: true })
    fallbackCtrl.observe(box)
    expect(fallbackCtrl.getSnapshot()).toEqual({ inView: true, intersectionRatio: 1, supported: false })
    fallbackCtrl.dispose()
  })
})

describe('ScrollPositionController (630)', () => {
  it('tracks scroll coordinates, direction, and threshold on a scrollable element', () => {
    const scroller = document.createElement('div')
    Object.defineProperty(scroller, 'scrollHeight', { value: 500, configurable: true })
    Object.defineProperty(scroller, 'clientHeight', { value: 200, configurable: true })
    scroller.scrollTop = 0
    scroller.scrollLeft = 0
    document.body.append(scroller)

    const ctrl = createScrollPosition({ threshold: 10 })
    ctrl.observe(scroller)
    expect(ctrl.getSnapshot()).toEqual({
      x: 0,
      y: 0,
      directionX: 'none',
      directionY: 'none',
      atTop: true,
      atBottom: false,
    })

    // Small movement below threshold does not flip direction
    scroller.scrollTop = 8
    scroller.dispatchEvent(new Event('scroll'))
    expect(ctrl.getSnapshot().directionY).toBe('none')

    // Scroll down past threshold
    scroller.scrollTop = 120
    scroller.dispatchEvent(new Event('scroll'))
    expect(ctrl.getSnapshot()).toMatchObject({ y: 120, directionY: 'down', atTop: false, atBottom: false })

    // Scroll to bottom
    scroller.scrollTop = 300
    scroller.dispatchEvent(new Event('scroll'))
    expect(ctrl.getSnapshot()).toMatchObject({ y: 300, directionY: 'down', atBottom: true })

    // Scroll up
    scroller.scrollTop = 100
    scroller.dispatchEvent(new Event('scroll'))
    expect(ctrl.getSnapshot()).toMatchObject({ y: 100, directionY: 'up', atBottom: false })

    ctrl.dispose()
    scroller.scrollTop = 250
    scroller.dispatchEvent(new Event('scroll'))
    expect(ctrl.getSnapshot().y).toBe(100)
  })
})

describe('FullscreenController (638)', () => {
  it('enters, exits, tracks fullscreenchange, and reports unsupported browsers honestly', async () => {
    const panel = document.createElement('div')
    document.body.append(panel)

    let activeFs: Element | null = null
    Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true })
    Object.defineProperty(document, 'fullscreenElement', { get: () => activeFs, configurable: true })
    panel.requestFullscreen = vi.fn(async () => {
      activeFs = panel
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    document.exitFullscreen = vi.fn(async () => {
      activeFs = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })

    const onChange = vi.fn()
    const ctrl = createFullscreen({ target: () => panel, onChange })
    expect(ctrl.getSnapshot()).toMatchObject({ isFullscreen: false, supported: true })

    expect(await ctrl.enter()).toBe(true)
    expect(ctrl.getSnapshot().isFullscreen).toBe(true)
    expect(onChange).toHaveBeenCalledWith(true)

    expect(await ctrl.toggle()).toBe(true)
    expect(ctrl.getSnapshot().isFullscreen).toBe(false)
    expect(onChange).toHaveBeenCalledWith(false)
    ctrl.dispose()

    // Unsupported browser (e.g. iOS Safari)
    Object.defineProperty(document, 'fullscreenEnabled', { value: false, configurable: true })
    const unsupported = createFullscreen({ target: () => panel })
    expect(unsupported.getSnapshot().supported).toBe(false)
    expect(await unsupported.enter()).toBe(false)
    expect(unsupported.getSnapshot().error).toBeInstanceOf(Error)
    unsupported.dispose()
  })
})

describe('PageVisibilityController (639)', () => {
  it('tracks document hidden/visible changes and cleans up on dispose', () => {
    let hidden = false
    Object.defineProperty(document, 'hidden', { get: () => hidden, configurable: true })
    Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible'), configurable: true })

    const ctrl = createPageVisibility()
    expect(ctrl.getSnapshot()).toEqual({ visible: true, hidden: false, state: 'visible' })

    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    expect(ctrl.getSnapshot()).toEqual({ visible: false, hidden: true, state: 'hidden' })

    ctrl.dispose()
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    expect(ctrl.getSnapshot().hidden).toBe(true)
  })
})

describe('IdleController (640)', () => {
  it('transitions to idle after inactivity timeout and returns active on user events', () => {
    vi.useFakeTimers()
    let clock = 1000
    const onIdle = vi.fn()
    const onActive = vi.fn()

    const ctrl = createIdle({
      timeoutMs: 5000,
      now: () => clock,
      onIdle,
      onActive,
    })

    expect(ctrl.getSnapshot().idle).toBe(false)

    // Activity at 3s resets timer
    clock += 3000
    vi.advanceTimersByTime(3000)
    window.dispatchEvent(new Event('keydown'))
    expect(ctrl.getSnapshot().idle).toBe(false)

    // 4s later still active
    clock += 4000
    vi.advanceTimersByTime(4000)
    expect(ctrl.getSnapshot().idle).toBe(false)

    // 1s more -> 5s since last activity -> idle
    clock += 1000
    vi.advanceTimersByTime(1000)
    expect(ctrl.getSnapshot().idle).toBe(true)
    expect(onIdle).toHaveBeenCalledTimes(1)

    // Pointer activity wakes user up
    clock += 500
    window.dispatchEvent(new Event('pointerdown'))
    expect(ctrl.getSnapshot().idle).toBe(false)
    expect(onActive).toHaveBeenCalledTimes(1)

    ctrl.dispose()
  })
})

describe('ShareController (643)', () => {
  it('uses native navigator.share when supported and handles user cancellation', async () => {
    vi.useFakeTimers()
    const shareFn = vi.fn(async () => {})
    vi.stubGlobal('navigator', { share: shareFn })

    const ctrl = createShare({ resetDelayMs: 1000 })
    expect(ctrl.getSnapshot().nativeSupported).toBe(true)
    expect(await ctrl.share({ title: 'Курс', url: 'https://umstack.dev' })).toBe('shared')
    expect(ctrl.getSnapshot().status).toBe('shared')

    vi.advanceTimersByTime(1000)
    expect(ctrl.getSnapshot().status).toBe('idle')

    shareFn.mockRejectedValueOnce(Object.assign(new Error('Aborted'), { name: 'AbortError' }))
    expect(await ctrl.share({ title: 'Курс' })).toBe('cancelled')
    expect(ctrl.getSnapshot().status).toBe('cancelled')
    ctrl.dispose()
  })

  it('falls back to clipboard copy when navigator.share is absent', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const onShare = vi.fn()
    const ctrl = createShare({ onShare, resetDelayMs: 0 })
    expect(ctrl.getSnapshot().nativeSupported).toBe(false)
    expect(ctrl.getSnapshot().canCopyFallback).toBe(true)

    expect(await ctrl.share({ title: 'Алгебра', url: 'https://example.ua/algebra' })).toBe('copied')
    expect(writeText).toHaveBeenCalledWith('Алгебра\nhttps://example.ua/algebra')
    expect(ctrl.getSnapshot().status).toBe('copied')
    expect(onShare).toHaveBeenCalledWith('copy', { title: 'Алгебра', url: 'https://example.ua/algebra' })
    ctrl.dispose()
  })
})

describe('PrintSectionController (644)', () => {
  it('isolates only the chosen subtree for print and restores DOM attributes and title afterward', () => {
    const header = document.createElement('header')
    const main = document.createElement('main')
    const sidebar = document.createElement('aside')
    const invoice = document.createElement('section')
    main.append(sidebar, invoice)
    document.body.append(header, main)
    document.title = 'Dashboard'

    let sawHiddenDuringPrint = false
    let sawStyleDuringPrint = false
    let sawTitleDuringPrint = ''
    vi.stubGlobal('print', vi.fn(() => {
      sawHiddenDuringPrint =
        header.hasAttribute('data-um-print-hidden') &&
        sidebar.hasAttribute('data-um-print-hidden') &&
        !main.hasAttribute('data-um-print-hidden') &&
        !invoice.hasAttribute('data-um-print-hidden')
      sawStyleDuringPrint = document.head.querySelector('[data-um-print-style]') !== null
      sawTitleDuringPrint = document.title
      window.dispatchEvent(new Event('afterprint'))
    }))

    const ctrl = createPrintSection({ target: () => invoice, documentTitle: 'Invoice #42' })
    expect(ctrl.print()).toBe(true)
    expect(sawHiddenDuringPrint).toBe(true)
    expect(sawStyleDuringPrint).toBe(true)
    expect(sawTitleDuringPrint).toBe('Invoice #42')

    expect(header.hasAttribute('data-um-print-hidden')).toBe(false)
    expect(sidebar.hasAttribute('data-um-print-hidden')).toBe(false)
    expect(document.head.querySelector('[data-um-print-style]')).toBeNull()
    expect(document.title).toBe('Dashboard')
    expect(ctrl.getSnapshot().printing).toBe(false)
    ctrl.dispose()
  })
})

describe('SpeechSynthesisController (647)', () => {
  it('reports unavailable cleanly when speechSynthesis is missing', () => {
    vi.stubGlobal('speechSynthesis', undefined)
    vi.stubGlobal('SpeechSynthesisUtterance', undefined)

    const ctrl = createSpeechSynthesis({ lang: 'uk-UA' })
    expect(ctrl.getSnapshot()).toMatchObject({ available: false, status: 'unavailable' })
    expect(ctrl.speak('Привіт')).toBe(false)
    ctrl.dispose()
  })

  it('selects matching language voices, responds to voiceschanged, and speaks with the right voice', () => {
    const voices: SpeechSynthesisVoice[] = [
      { name: 'Samantha', lang: 'en-US', voiceURI: 'en-1', localService: true, default: true },
      { name: 'Lesya', lang: 'uk-UA', voiceURI: 'uk-1', localService: true, default: false },
    ] as SpeechSynthesisVoice[]

    const spoken: { text: string; lang: string; voice: SpeechSynthesisVoice | null }[] = []
    const synth = Object.assign(new EventTarget(), {
      getVoices: vi.fn(() => voices),
      speak: vi.fn((utterance: SpeechSynthesisUtterance) => {
        spoken.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice })
        utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
      }),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    })

    class FakeUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      rate = 1
      pitch = 1
      volume = 1
      onstart: ((e: Event) => void) | null = null
      onend: ((e: Event) => void) | null = null
      onpause: ((e: Event) => void) | null = null
      onresume: ((e: Event) => void) | null = null
      onerror: ((e: Event) => void) | null = null
      constructor(readonly text: string) {}
    }

    vi.stubGlobal('speechSynthesis', synth)
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)

    const ctrl = createSpeechSynthesis({ lang: 'uk-UA' })
    expect(ctrl.getSnapshot().available).toBe(true)
    expect(ctrl.getSnapshot().selectedVoice?.voiceURI).toBe('uk-1')
    expect(selectVoiceForLanguage(ctrl.getSnapshot().voices, 'fr-FR')).toBeNull()

    expect(ctrl.speak('Добрий день')).toBe(true)
    expect(spoken[0]?.voice?.voiceURI).toBe('uk-1')
    expect(ctrl.getSnapshot().status).toBe('speaking')

    ctrl.dispose()
    expect(synth.cancel).toHaveBeenCalled()
  })
})

describe('DictationController (648)', () => {
  it('never starts cloud recognition before disclosure is acknowledged and exposes processing location', () => {
    const started = vi.fn()
    let emitResult: ((event: unknown) => void) | undefined

    class CloudSpeechRecognition extends EventTarget {
      lang = ''
      continuous = false
      interimResults = true
      onstart: ((e: Event) => void) | null = null
      onend: ((e: Event) => void) | null = null
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      start() {
        started()
        emitResult = (event) => this.onresult?.(event)
        this.onstart?.(new Event('start'))
      }
      stop() { this.onend?.(new Event('end')) }
      abort() { this.onend?.(new Event('end')) }
    }

    vi.stubGlobal('SpeechRecognition', CloudSpeechRecognition)

    const onDisclosureRequired = vi.fn()
    const ctrl = createDictation({ lang: 'uk-UA', onDisclosureRequired })
    expect(ctrl.getSnapshot()).toMatchObject({
      supported: true,
      onDevice: false,
      processingLocation: 'cloud',
      requiresDisclosure: true,
      disclosureAcknowledged: false,
    })

    // Refuses to send audio without telling the user
    expect(ctrl.start()).toBe(false)
    expect(started).not.toHaveBeenCalled()
    expect(ctrl.getSnapshot().status).toBe('consent-required')
    expect(onDisclosureRequired).toHaveBeenCalledWith('cloud')

    // After user acknowledges disclosure, recognition starts and captures transcript
    ctrl.acknowledgeDisclosure()
    expect(ctrl.start()).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)
    expect(ctrl.getSnapshot().listening).toBe(true)

    emitResult?.({
      resultIndex: 0,
      results: [{ isFinal: true, length: 1, 0: { transcript: 'Привіт світ' } }],
    })
    expect(ctrl.getSnapshot().transcript).toBe('Привіт світ')

    ctrl.dispose()
  })

  it('starts immediately without disclosure when on-device recognition is confirmed, and refuses cloud in onDeviceOnly mode', async () => {
    const started = vi.fn()
    class LocalSpeechRecognition extends EventTarget {
      lang = ''
      continuous = false
      interimResults = true
      processLocally = true
      onstart: ((e: Event) => void) | null = null
      onend: ((e: Event) => void) | null = null
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      start() { started() }
      stop() {}
      abort() {}
      static async available() { return 'available' }
    }

    vi.stubGlobal('SpeechRecognition', LocalSpeechRecognition)
    const localCtrl = createDictation({ lang: 'en-US', onDeviceOnly: true })
    expect(localCtrl.getSnapshot()).toMatchObject({
      onDevice: true,
      processingLocation: 'on-device',
      requiresDisclosure: false,
    })
    expect(localCtrl.start()).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)
    localCtrl.dispose()

    // Now simulate cloud-only browser with onDeviceOnly: true
    class CloudOnly extends EventTarget {
      lang = ''
      continuous = false
      interimResults = true
      onstart = null
      onend = null
      onresult = null
      onerror = null
      start() { started() }
      stop() {}
      abort() {}
    }
    vi.stubGlobal('SpeechRecognition', CloudOnly)
    const strictCtrl = createDictation({ onDeviceOnly: true })
    expect(strictCtrl.start()).toBe(false)
    expect(strictCtrl.getSnapshot()).toMatchObject({ status: 'unavailable', error: 'on-device-unavailable' })
    expect(started).toHaveBeenCalledTimes(1)
    strictCtrl.dispose()
  })
})
