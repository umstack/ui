import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCrossTabState } from '../src/cross-tab-state.js'

export interface StateHooksHarness {
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export interface StateHooksContractEnv {
  runAsyncAction: (signal?: AbortSignal) => Promise<string>
  navigate: () => void
}

/** Global events the hooks listen to; frameworks register none of them on `window` or `document`. */
const HOOK_EVENTS = new Set([
  'afterprint', 'beforeunload', 'pagehide', 'popstate', 'storage', 'online', 'offline', 'visibilitychange',
  'fullscreenchange', 'fullscreenerror', 'scroll', 'mousemove', 'pointermove', 'pointerdown', 'mousedown', 'wheel',
  'touchstart', 'keydown',
])

/**
 * Shared cross-adapter contract covering all 20 state & browser capability hooks
 * (items 619-624, 628-630, 638-648).
 */
export function stateHooksContract(
  name: string,
  mount: (host: HTMLElement, env: StateHooksContractEnv) => StateHooksHarness | Promise<StateHooksHarness>,
) {
  describe(`${name} state hooks`, () => {
    let host: HTMLElement
    let app: StateHooksHarness | undefined
    let intersectionRecords: { callback: IntersectionObserverCallback; elements: Set<Element>; disconnected: boolean }[]
    let resolveAction: ((value: string) => void) | undefined
    let rejectAction: ((reason: Error) => void) | undefined
    let actionSignal: AbortSignal | undefined
    let navigations: number
    let globalListeners: string[]
    let actionCalls: number
    let originalCreateObjectUrl: typeof URL.createObjectURL
    let originalRevokeObjectUrl: typeof URL.revokeObjectURL
    let createdUrls: string[]
    let revokedUrls: string[]
    let recognitions: FakeRecognition[]
    let fakeHidden: boolean

    const find = <T extends HTMLElement = HTMLElement>(key: string) => host.querySelector<T>(`[data-sh="${key}"]`)!
    const text = (key: string) => find(key).textContent?.trim()
    const click = async (key: string) => {
      find(key).click()
      await app!.flush()
    }
    const advance = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms)
      await app!.flush()
    }

    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
      vi.setSystemTime(new Date('2026-12-25T12:00:00Z'))

      localStorage.clear()
      localStorage.setItem(
        'sh-contract-draft',
        JSON.stringify({ version: 1, savedAt: Date.now() - 1000, data: { title: 'Алгебра' } }),
      )
      window.history.replaceState(null, '', '/?sort=name&dir=asc&page=2&pageSize=999')

      intersectionRecords = []
      vi.stubGlobal('IntersectionObserver', class {
        private record
        constructor(callback: IntersectionObserverCallback) {
          this.record = { callback, elements: new Set<Element>(), disconnected: false }
          intersectionRecords.push(this.record)
        }
        observe(element: Element) { this.record.elements.add(element) }
        unobserve(element: Element) { this.record.elements.delete(element) }
        disconnect() { this.record.disconnected = true; this.record.elements.clear() }
      })

      vi.stubGlobal('navigator', {
        onLine: true,
        clipboard: { writeText: vi.fn(async () => {}) },
      })

      fakeHidden = false
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => fakeHidden })
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (fakeHidden ? 'hidden' : 'visible'),
      })

      originalCreateObjectUrl = URL.createObjectURL
      originalRevokeObjectUrl = URL.revokeObjectURL
      createdUrls = []
      revokedUrls = []
      URL.createObjectURL = vi.fn(() => {
        const url = `blob:contract-${createdUrls.length + 1}`
        createdUrls.push(url)
        return url
      })
      URL.revokeObjectURL = vi.fn((url: string) => {
        revokedUrls.push(url)
      })

      vi.stubGlobal('speechSynthesis', undefined)
      vi.stubGlobal('SpeechSynthesisUtterance', undefined)

      recognitions = []
      vi.stubGlobal('SpeechRecognition', class extends FakeRecognition {
        constructor() {
          super()
          recognitions.push(this)
        }
      })

      actionCalls = 0
      resolveAction = undefined
      rejectAction = undefined
      actionSignal = undefined
      navigations = 0
      globalListeners = []
      for (const target of [window, document]) {
        const add = target.addEventListener.bind(target)
        const remove = target.removeEventListener.bind(target)
        const name = target === window ? 'window' : 'document'
        vi.spyOn(target, 'addEventListener').mockImplementation((type: string, ...rest: unknown[]) => {
          if (HOOK_EVENTS.has(type)) globalListeners.push(`${name}:${type}`)
          add(type, ...(rest as [EventListener]))
        })
        vi.spyOn(target, 'removeEventListener').mockImplementation((type: string, ...rest: unknown[]) => {
          const index = globalListeners.indexOf(`${name}:${type}`)
          if (index >= 0) globalListeners.splice(index, 1)
          remove(type, ...(rest as [EventListener]))
        })
      }
      await start()
    })

    const start = async () => {
      host = document.createElement('div')
      document.body.append(host)
      app = await mount(host, {
        runAsyncAction: (signal) => {
          actionCalls += 1
          actionSignal = signal
          return new Promise<string>((resolve, reject) => {
            resolveAction = resolve
            rejectAction = reject
          })
        },
        navigate: () => { navigations += 1 },
      })
      await app.flush()
    }

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      URL.createObjectURL = originalCreateObjectUrl
      URL.revokeObjectURL = originalRevokeObjectUrl
      document.body.replaceChildren()
      document.head.querySelectorAll('[data-um-print-style]').forEach(el => el.remove())
      localStorage.clear()
      window.history.replaceState(null, '', '/')
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    it('619: blocks beforeunload while dirty and cleans up on unmount', async () => {
      const dispatchUnload = () => {
        const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent
        Object.defineProperty(event, 'returnValue', { value: undefined, writable: true })
        window.dispatchEvent(event)
        return event.defaultPrevented
      }
      expect(text('dirty')).toBe('false')
      expect(dispatchUnload()).toBe(false)
      await click('dirty-toggle')
      expect(text('dirty')).toBe('true')
      expect(dispatchUnload()).toBe(true)
      await app!.destroy()
      app = undefined
      expect(dispatchUnload()).toBe(false)
    })

    it('619: asks before a router change only while there is unsaved text', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
      await click('leave')
      expect(navigations).toBe(1)
      expect(confirm).not.toHaveBeenCalled()

      await click('dirty-toggle')
      await click('leave')
      expect(navigations).toBe(1)
      expect(text('dirty')).toBe('true')

      confirm.mockReturnValue(true)
      await click('leave')
      expect(confirm).toHaveBeenCalledTimes(2)
      expect(navigations).toBe(2)
    })

    it('620: offers stored draft, restores it, and never persists password fields', async () => {
      expect(text('draft-has')).toBe('true')
      await click('draft-restore')
      expect(text('draft-has')).toBe('false')
      expect(text('draft-title')).toBe('Алгебра')

      await click('draft-save')
      const stored = localStorage.getItem('sh-contract-draft') ?? ''
      expect(stored).toContain('Геометрія')
      expect(stored).not.toContain('secret')
    })

    it('620: forgets the draft after submit, also when the form unmounts', async () => {
      await click('draft-restore')
      await click('draft-save')
      await click('draft-clear')
      await app!.destroy()
      app = undefined
      expect(localStorage.getItem('sh-contract-draft')).toBeNull()
    })

    it('621: ignores double clicks while busy and updates on completion', async () => {
      expect(text('action-status')).toBe('idle')
      await click('action-run')
      await click('action-run')
      expect(actionCalls).toBe(1)
      expect(text('action-status')).toBe('busy')
      expect(text('action-count')).toBe('1')

      resolveAction?.('ok')
      await Promise.resolve()
      await app!.flush()
      expect(text('action-status')).toBe('success')
    })

    it('621: reports an error, cancels, and stops the request on unmount', async () => {
      await click('action-run')
      rejectAction?.(new Error('no connection'))
      await Promise.resolve()
      await app!.flush()
      expect(text('action-status')).toBe('error')

      await click('action-run')
      const cancelled = actionSignal
      const lateAnswer = resolveAction
      await click('action-cancel')
      expect(cancelled?.aborted).toBe(true)
      expect(text('action-status')).toBe('idle')
      lateAnswer?.('late')
      await Promise.resolve()
      await app!.flush()
      expect(text('action-status')).toBe('idle')

      await click('action-run')
      expect(actionSignal?.aborted).toBe(false)
      await app!.destroy()
      app = undefined
      expect(actionSignal?.aborted).toBe(true)
    })

    it('622: delays spinner display and keeps it visible for minimum duration', async () => {
      expect(text('spinner-visible')).toBe('false')
      await click('loading-on')
      await advance(150)
      expect(text('spinner-visible')).toBe('false')
      await advance(50)
      expect(text('spinner-visible')).toBe('true')

      await advance(50)
      await click('loading-off')
      expect(text('spinner-visible')).toBe('true')
      await advance(349)
      expect(text('spinner-visible')).toBe('true')
      await advance(1)
      expect(text('spinner-visible')).toBe('false')
    })

    it('623: supports undo and redo transitions', async () => {
      expect(text('undo-value')).toBe('v0')
      await click('undo-push')
      expect(text('undo-value')).toBe('v1')
      await click('undo-push')
      expect(text('undo-value')).toBe('v2')
      await click('undo-btn')
      expect(text('undo-value')).toBe('v1')
      await click('redo-btn')
      expect(text('undo-value')).toBe('v2')
    })

    it('624: parses valid URL table state, ignores invalid pageSize, and toggles sort resetting page', async () => {
      expect(text('table-state')).toBe('name:asc:2:20')
      await click('table-sort')
      expect(text('table-state')).toBe('name:desc:1:20')
    })

    it('624: keeps other parameters and follows the back button and a client router', async () => {
      window.history.replaceState({ router: 7 }, '', '/courses?tab=all#list')
      await click('table-sync')
      expect(text('table-state')).toBe('none:none:1:20')
      await click('table-sort')
      expect(window.location.search).toBe('?tab=all&sort=name&dir=asc')
      expect(window.location.hash).toBe('#list')
      expect(window.history.state).toEqual({ router: 7 })

      window.history.replaceState(null, '', '/courses?sort=credits&dir=desc&page=3')
      window.dispatchEvent(new PopStateEvent('popstate'))
      await app!.flush()
      expect(text('table-state')).toBe('credits:desc:3:20')
    })

    it('628 & 639: tracks honest network quality and page visibility', async () => {
      expect(text('net-quality')).toBe('unknown')
      vi.stubGlobal('navigator', { onLine: false })
      window.dispatchEvent(new Event('offline'))
      await app!.flush()
      expect(text('net-quality')).toBe('offline')

      expect(text('visibility')).toBe('visible')
      fakeHidden = true
      document.dispatchEvent(new Event('visibilitychange'))
      await app!.flush()
      expect(text('visibility')).toBe('hidden')
    })

    it('629 & 630: tracks viewport intersection and scroll direction with unmount cleanup', async () => {
      const box = find('viewport-box')
      const record = intersectionRecords.find(entry => entry.elements.has(box))!
      expect(text('in-view')).toBe('false')
      record.callback(
        [{ target: box, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      )
      await app!.flush()
      expect(text('in-view')).toBe('true')

      const scroller = find('scroller')
      scroller.scrollTop = 120
      scroller.dispatchEvent(new Event('scroll'))
      await app!.flush()
      expect(text('scroll-info')).toBe('120:down')

      await app!.destroy()
      app = undefined
      expect(intersectionRecords.every(entry => entry.disconnected)).toBe(true)
    })

    it('630: follows the page by default, but not while its own target is not on the page yet', async () => {
      vi.stubGlobal('scrollY', 80)
      window.dispatchEvent(new Event('scroll'))
      await app!.flush()
      expect(text('page-scroll')).toBe('80:down')
      expect(text('missing-scroll')).toBe('0:none')
    })

    it('638, 643, 644: handles fullscreen toggle, share copy fallback, and print section', async () => {
      const fsBox = find('fs-box')
      let activeFs: Element | null = null
      Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true })
      Object.defineProperty(document, 'fullscreenElement', { get: () => activeFs, configurable: true })
      fsBox.requestFullscreen = vi.fn(async () => {
        activeFs = fsBox
        document.dispatchEvent(new Event('fullscreenchange'))
      })
      document.exitFullscreen = vi.fn(async () => {
        activeFs = null
        document.dispatchEvent(new Event('fullscreenchange'))
      })

      expect(text('fs-state')).toBe('false')
      await click('fs-toggle')
      expect(text('fs-state')).toBe('true')
      await click('fs-toggle')
      expect(text('fs-state')).toBe('false')

      await click('share-btn')
      await Promise.resolve()
      await app!.flush()
      expect(text('share-status')).toBe('copied')

      const printSpy = vi.fn()
      vi.stubGlobal('print', printSpy)
      await click('print-btn')
      expect(printSpy).toHaveBeenCalledTimes(1)
      expect(document.querySelector('[data-um-print-style]')).not.toBeNull()
      window.dispatchEvent(new Event('afterprint'))
      await app!.flush()
      expect(document.querySelector('[data-um-print-style]')).toBeNull()
    })

    it('640 & 641: tracks idle timeout and wall-clock countdown accurately', async () => {
      expect(text('idle')).toBe('false')
      await advance(5000)
      expect(text('idle')).toBe('true')
      window.dispatchEvent(new Event('keydown'))
      await app!.flush()
      expect(text('idle')).toBe('false')

      expect(text('countdown-ms')).toBe('10000')
      await click('countdown-start')
      await advance(3000)
      expect(text('countdown-ms')).toBe('7000')
    })

    it('642: synchronizes cross-tab state in both directions', async () => {
      const peer = createCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
      try {
        expect(text('tab-value')).toBe('alpha')
        await click('tab-set')
        expect(text('tab-value')).toBe('beta')
        expect(peer.getSnapshot().value).toBe('beta')

        peer.set('gamma')
        await app!.flush()
        expect(text('tab-value')).toBe('gamma')
      } finally {
        peer.dispose()
      }
    })

    it('645 & 646: throttles rapid calls (leading + trailing) and revokes object URLs on clear and unmount', async () => {
      expect(text('throttle-count')).toBe('0')
      await click('throttle-btn')
      await click('throttle-btn')
      await click('throttle-btn')
      expect(text('throttle-count')).toBe('1')
      await advance(100)
      expect(text('throttle-count')).toBe('2')

      expect(text('blob-url')).toBe('none')
      await click('blob-set')
      expect(text('blob-url')).toBe('blob:contract-1')
      await click('blob-clear')
      expect(text('blob-url')).toBe('none')
      expect(revokedUrls).toEqual(['blob:contract-1'])

      await click('blob-set')
      expect(text('blob-url')).toBe('blob:contract-2')
      await app!.destroy()
      app = undefined
      expect(revokedUrls).toEqual(['blob:contract-1', 'blob:contract-2'])
    })

    it('647: reads text aloud with a matching voice and stops on unmount', async () => {
      expect(text('speech-status')).toBe('unavailable')
      await app!.destroy()
      host.remove()

      const spoken: { text: string; lang: string; voice: { name: string } | null; onstart?: (event: Event) => void }[] = []
      const cancel = vi.fn()
      vi.stubGlobal('SpeechSynthesisUtterance', class {
        lang = ''
        voice = null
        constructor(public text: string) {}
      })
      vi.stubGlobal('speechSynthesis', Object.assign(new EventTarget(), {
        speaking: false,
        paused: false,
        pending: false,
        getVoices: () => [
          { name: 'English', lang: 'en-US', voiceURI: 'en', localService: true, default: true },
          { name: 'Леся', lang: 'uk-UA', voiceURI: 'uk', localService: true, default: false },
        ],
        speak: (utterance: (typeof spoken)[number]) => {
          spoken.push(utterance)
          utterance.onstart?.(new Event('start'))
        },
        cancel,
        pause() {},
        resume() {},
      }))
      await start()
      expect(text('speech-status')).toBe('idle')
      await click('speech-speak')
      expect(text('speech-status')).toBe('speaking')
      expect(spoken).toHaveLength(1)
      expect(spoken[0]).toMatchObject({ text: 'Привіт', lang: 'uk-UA', voice: { name: 'Леся' } })

      cancel.mockClear()
      await app!.destroy()
      app = undefined
      expect(cancel).toHaveBeenCalledTimes(1)
    })

    it('648: records only after the person agreed to send sound to a server, and stops on unmount', async () => {
      expect(text('dictation-status')).toBe('idle:false')
      await click('dictation-start')
      expect(recognitions.some(item => item.started)).toBe(false)
      expect(text('dictation-status')).toBe('consent-required:false')

      await click('dictation-allow')
      await click('dictation-start')
      const recognition = recognitions.find(item => item.started)!
      expect(text('dictation-status')).toBe('listening:false')

      await click('dictation-stop')
      recognition.say('Доброго дня')
      recognition.onend?.(new Event('end'))
      await app!.flush()
      expect(text('dictation-text')).toBe('Доброго дня')
      expect(text('dictation-status')).toBe('idle:false')

      await click('dictation-start')
      await app!.destroy()
      app = undefined
      expect(recognitions.filter(item => item.started)).toHaveLength(2)
      expect(recognitions.at(-1)!.aborted).toBe(true)
    })

    it('leaves no timers or global listeners behind on unmount', async () => {
      expect(globalListeners).toEqual(expect.arrayContaining(['window:popstate', 'window:online', 'document:visibilitychange']))
      // Angular runs one start-up check of its own after 200 ms.
      await advance(250)
      await click('dirty-toggle')
      await click('loading-on')
      await click('countdown-start')
      await click('throttle-btn')
      await click('throttle-btn')
      await click('draft-save')
      expect(vi.getTimerCount()).toBeGreaterThan(0)
      const closeChannel = vi.spyOn(BroadcastChannel.prototype, 'close')
      await app!.destroy()
      app = undefined
      expect(globalListeners).toEqual([])
      expect(closeChannel).toHaveBeenCalledTimes(1)
      // Remix keeps one zero-delay timer of its own.
      await vi.advanceTimersByTimeAsync(0)
      expect(vi.getTimerCount()).toBe(0)
    })
  })
}

class FakeRecognition extends EventTarget {
  lang = ''
  continuous = false
  interimResults = true
  started = false
  aborted = false
  onstart: ((event: Event) => void) | null = null
  onend: ((event: Event) => void) | null = null
  onresult: ((event: Event) => void) | null = null
  onerror: ((event: Event) => void) | null = null

  start() {
    this.started = true
    this.onstart?.(new Event('start'))
  }

  /** Browsers send the last words and `end` some time after `stop()`. */
  stop() {}

  abort() {
    this.aborted = true
  }

  say(transcript: string) {
    const result = Object.assign([{ transcript, confidence: 1 }], { isFinal: true })
    this.onresult?.(Object.assign(new Event('result'), { resultIndex: 0, results: [result] }))
  }
}
