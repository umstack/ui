import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCrossTabState } from '../src/cross-tab-state.js'

export interface StateHooksHarness {
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export interface StateHooksContractEnv {
  runAsyncAction: () => Promise<string>
}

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
    let actionCalls: number
    let originalCreateObjectUrl: typeof URL.createObjectURL
    let originalRevokeObjectUrl: typeof URL.revokeObjectURL
    let createdUrls: string[]
    let revokedUrls: string[]
    let speechRecognitionsStarted: number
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

      speechRecognitionsStarted = 0
      vi.stubGlobal('SpeechRecognition', class extends EventTarget {
        lang = ''
        continuous = false
        interimResults = true
        onstart: ((event: Event) => void) | null = null
        onend: ((event: Event) => void) | null = null
        onresult: ((event: Event) => void) | null = null
        onerror: ((event: Event) => void) | null = null
        start() {
          speechRecognitionsStarted += 1
          this.onstart?.(new Event('start'))
        }
        stop() { this.onend?.(new Event('end')) }
        abort() { this.onend?.(new Event('end')) }
      })

      actionCalls = 0
      resolveAction = undefined

      host = document.createElement('div')
      document.body.append(host)
      app = await mount(host, {
        runAsyncAction: () => {
          actionCalls += 1
          return new Promise<string>((resolve) => {
            resolveAction = resolve
          })
        },
      })
      await app.flush()
    })

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      URL.createObjectURL = originalCreateObjectUrl
      URL.revokeObjectURL = originalRevokeObjectUrl
      document.body.replaceChildren()
      document.head.querySelectorAll('[data-um-print-style]').forEach(el => el.remove())
      localStorage.clear()
      window.history.replaceState(null, '', '/')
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

    it('647 & 648: reports unavailable speech synthesis and blocks cloud dictation until disclosure is acknowledged', async () => {
      expect(text('speech-status')).toBe('unavailable')

      expect(text('dictation-status')).toBe('idle:false')
      await click('dictation-start')
      expect(speechRecognitionsStarted).toBe(0)
      expect(text('dictation-status')).toBe('consent-required:false')

      await click('dictation-allow')
      await click('dictation-start')
      expect(speechRecognitionsStarted).toBe(1)
      expect(text('dictation-status')).toBe('listening:false')
    })
  })
}
