import { vi } from 'vitest'

/** What one element reports in place of a real decoder. */
interface FakeMediaState {
  playing?: boolean
  duration?: number
  readyState?: number
  error?: MediaError | null
}

/** Lets media elements "play" in jsdom, which has no playback. Call `restore` after the test. */
export function stubMediaPlayback() {
  const states = new WeakMap<HTMLMediaElement, FakeMediaState>()
  const stateOf = (media: HTMLMediaElement) => {
    let state = states.get(media)
    if (!state) states.set(media, state = {})
    return state
  }
  let refusal: string | undefined
  const prototype = HTMLMediaElement.prototype
  const getters = [
    vi.spyOn(prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) { return !stateOf(this).playing }),
    vi.spyOn(prototype, 'duration', 'get').mockImplementation(function (this: HTMLMediaElement) { return stateOf(this).duration ?? Number.NaN }),
    vi.spyOn(prototype, 'readyState', 'get').mockImplementation(function (this: HTMLMediaElement) { return stateOf(this).readyState ?? 0 }),
  ]
  // Missing in jsdom, so there is nothing to spy on.
  Object.defineProperty(prototype, 'error', { configurable: true, get(this: HTMLMediaElement) { return stateOf(this).error ?? null } })
  const play = vi.spyOn(prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    if (refusal) throw new DOMException('Refused by the test.', refusal)
    if (stateOf(this).playing) return
    stateOf(this).playing = true
    this.dispatchEvent(new Event('play'))
  })
  const pause = vi.spyOn(prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    if (!stateOf(this).playing) return
    stateOf(this).playing = false
    this.dispatchEvent(new Event('pause'))
  })
  const load = vi.spyOn(prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
    Object.assign(stateOf(this), { playing: false, error: null })
    this.dispatchEvent(new Event('emptied'))
  })
  return {
    play,
    pause,
    load,
    /** The next `play()` calls fail with this `DOMException` name, or succeed again. */
    refuse(name: string | undefined) { refusal = name },
    /** Changes what an element reports and fires an event about it. */
    report(media: HTMLMediaElement, type: string, state: FakeMediaState = {}) {
      Object.assign(stateOf(media), state)
      media.dispatchEvent(new Event(type))
    },
    restore() {
      for (const mock of [...getters, play, pause, load]) mock.mockRestore()
      Reflect.deleteProperty(prototype, 'error')
    },
  }
}

/** Adds the modal methods jsdom lacks. Returns the function that removes them. */
export function stubModalDialog(): () => void {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
  return () => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  }
}
