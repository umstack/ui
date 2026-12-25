import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubMediaPlayback } from '../../test-support/media-stubs.js'
import { AudioPlayerController } from '../audio-player.js'
import type { AudioPlayerOptions } from '../audio-player.js'
import { VideoPlayerController } from '../video-player.js'
import type { VideoPlayerOptions } from '../video-player.js'

let playback: ReturnType<typeof stubMediaPlayback>
const controllers: { disconnect: () => void }[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  playback = stubMediaPlayback()
})
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.disconnect()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('lang')
  playback.restore()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function setup<Options extends object, Controller extends { connect: () => void; sync: () => void; disconnect: () => void }>(
  Type: new (root: HTMLElement, readOptions: () => Options) => Controller,
  name: string,
  initial: Options,
) {
  const root = document.createElement('section')
  document.body.append(root)
  let options = initial
  const controller = new Type(root, () => options)
  controllers.push(controller)
  controller.connect()
  const find = <E extends Element = HTMLElement>(selector: string) => root.querySelector<E>(selector.replaceAll('.-', `.${name}-`))!
  return {
    root,
    controller,
    find,
    media: find<HTMLMediaElement>('.-media'),
    button: (part: string) => find<HTMLButtonElement>(`.-${part}`),
    text: (part: string) => find(`.-${part}`).textContent,
    update(next: Partial<Options>) { options = { ...options, ...next }; controller.sync() },
    press(target: Element, key: string, init: KeyboardEventInit = {}) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      target.dispatchEvent(event)
      return event
    },
  }
}
const audio = (options: Partial<AudioPlayerOptions> = {}) => (
  setup(AudioPlayerController, 'audio-player', { src: '/lecture.wav', title: 'Lecture', duration: 120, ...options } as AudioPlayerOptions)
)
const video = (options: Partial<VideoPlayerOptions> = {}) => (
  setup(VideoPlayerController, 'video-player', { src: '/intro.mp4', title: 'Intro', duration: 60, ...options } as VideoPlayerOptions)
)
const flushPromises = async () => { for (let turn = 0; turn < 4; turn++) await Promise.resolve() }

describe('playback state', () => {
  it('follows the media element, whoever starts or stops it', async () => {
    const onPlayChange = vi.fn()
    const { root, media, button } = audio({ onPlayChange })
    await media.play()
    expect(root.dataset.playing).toBe('true')
    expect(button('play').getAttribute('aria-label')).toBe('Pause')
    media.pause()
    expect(root.dataset.playing).toBe('false')
    expect(onPlayChange.mock.calls).toEqual([[true], [false]])
  })

  it('says that the browser refused playback and stays paused', async () => {
    const onError = vi.fn()
    const onPlayChange = vi.fn()
    const { root, button, text, find } = audio({ onError, onPlayChange })
    playback.refuse('NotAllowedError')
    button('play').click()
    await flushPromises()
    expect(root.dataset.playing).toBe('false')
    expect(root.dataset.status).toBe('blocked')
    expect(find('.-error').hidden).toBe(false)
    expect(text('error')).toContain('Press Play again')
    expect(onError).toHaveBeenCalledWith(text('error'))
    expect(onPlayChange).not.toHaveBeenCalled()

    playback.refuse(undefined)
    button('play').click()
    await flushPromises()
    expect(root.dataset.playing).toBe('true')
    expect(root.hasAttribute('data-status')).toBe(false)
    expect(find('.-error').hidden).toBe(true)
  })

  it('does not report a play request that a pause or another file interrupted', async () => {
    const onError = vi.fn()
    const { root, button } = audio({ onError })
    playback.refuse('AbortError')
    button('play').click()
    await flushPromises()
    expect(onError).not.toHaveBeenCalled()
    expect(root.hasAttribute('data-status')).toBe(false)
  })

  it('loads a failed file again on the next press and clears the error', async () => {
    const { root, media, button, find } = audio()
    playback.report(media, 'error', { error: { code: 4 } as MediaError })
    expect(root.dataset.status).toBe('error')
    expect(button('play').disabled).toBe(false)
    button('play').click()
    expect(playback.load).toHaveBeenCalledTimes(1)
    playback.report(media, 'loadedmetadata', { duration: 90 })
    expect(root.hasAttribute('data-status')).toBe(false)
    expect(find('.-error').hidden).toBe(true)
  })

  it('stops the old file when the address is removed or not allowed', async () => {
    const { root, media, button, update } = audio()
    await media.play()
    update({ src: 'java\nscript:alert(1)' })
    expect(media.hasAttribute('src')).toBe(false)
    expect(media.paused).toBe(true)
    expect(root.dataset.playing).toBe('false')
    expect(root.dataset.status).toBe('error')
    expect(button('play').disabled).toBe(true)
    update({ src: '/next.wav' })
    expect(root.hasAttribute('data-status')).toBe(false)
    expect(button('play').disabled).toBe(false)
  })

  it('announces loading only when the wait is long', () => {
    const { root, media, text } = audio()
    playback.report(media, 'waiting')
    vi.advanceTimersByTime(900)
    expect(root.hasAttribute('data-loading')).toBe(false)
    playback.report(media, 'playing')
    vi.advanceTimersByTime(5000)
    expect(text('status')).toBe('')

    playback.report(media, 'waiting')
    vi.advanceTimersByTime(1000)
    expect(root.dataset.loading).toBe('true')
    expect(text('status')).toBe('Loading…')
    playback.report(media, 'canplay')
    expect(root.hasAttribute('data-loading')).toBe(false)
    expect(text('status')).toBe('')
  })

  it('keeps two players on one page apart', async () => {
    const first = audio()
    const second = audio({ src: '/second.wav' })
    await first.media.play()
    first.press(first.root, 'm')
    expect(second.root.dataset.playing).toBe('false')
    expect(second.media.muted).toBe(false)
    expect(second.media.paused).toBe(true)
    second.controller.disconnect()
    expect(first.media.paused).toBe(false)
  })

  it('stops playback and lets go of every listener on disconnect', async () => {
    const onTimeChange = vi.fn()
    const onPlayChange = vi.fn()
    const { root, media, controller, press } = audio({ onTimeChange, onPlayChange })
    await media.play()
    playback.report(media, 'waiting')
    controller.disconnect()
    expect(media.paused).toBe(true)
    onPlayChange.mockClear()
    vi.advanceTimersByTime(5000)
    playback.report(media, 'timeupdate')
    press(root, 'k')
    await flushPromises()
    expect(onTimeChange).not.toHaveBeenCalled()
    expect(onPlayChange).not.toHaveBeenCalled()
    expect(media.paused).toBe(true)
  })

  it('does not announce loading after disconnect', () => {
    const { root, media, controller, text } = audio()
    playback.report(media, 'waiting')
    controller.disconnect()
    vi.advanceTimersByTime(5000)
    expect(root.hasAttribute('data-loading')).toBe(false)
    expect(text('status')).toBe('')
  })
})

describe('time', () => {
  const at = (media: HTMLMediaElement, time: number) => {
    media.currentTime = time
    playback.report(media, 'timeupdate')
  }

  it('does not read a focused slider aloud while the media plays', async () => {
    const { media, find, press, text } = audio()
    const seek = find<HTMLInputElement>('.-seek')
    seek.focus()
    await media.play()
    at(media, 0.5)
    const spoken = seek.getAttribute('aria-valuetext')
    for (const time of [1, 2, 3, 4]) at(media, time)
    expect(text('time')).toBe('0:04 / 2:00')
    expect(seek.value).toBe('4')
    expect(seek.getAttribute('aria-valuetext')).toBe(spoken)
    expect(text('status')).toBe('')
    // The listener's own move is worth hearing.
    press(seek, 'ArrowRight')
    expect(seek.getAttribute('aria-valuetext')).toBe('0:09 of 2:00')
  })

  it('keeps the nodes of the play button, so that a press on its icon is not lost', async () => {
    const { media, find } = audio()
    const icon = find('.-play svg')
    const path = find('.-play path')
    await media.play()
    at(media, 1)
    at(media, 2)
    expect(find('.-play svg')).toBe(icon)
    expect(find('.-play path')).toBe(path)
  })

  it('moves the slider by five seconds with the arrows, following the reading direction', () => {
    const { root, media, find, press } = audio()
    const seek = find<HTMLInputElement>('.-seek')
    press(seek, 'ArrowUp')
    expect(media.currentTime).toBe(5)
    press(seek, 'ArrowRight')
    expect(media.currentTime).toBe(10)
    root.dir = 'rtl'
    press(seek, 'ArrowRight')
    expect(media.currentTime).toBe(5)
  })

  it('does not take the last mark for the length of the file', () => {
    const { text, find } = audio({ duration: undefined, markers: [{ time: 0, label: 'Start' }, { time: 50, label: 'End' }] })
    expect(text('time')).toBe('0:00')
    expect(find<HTMLInputElement>('.-seek').disabled).toBe(true)
  })

  it('does not seek when the owner gives back the reported time, but follows a new one', async () => {
    let time = 0
    const { media, update } = audio({ currentTime: 0, onTimeChange: next => { time = next } })
    const seeks = vi.spyOn(media, 'currentTime', 'set')
    await media.play()
    at(media, 1)
    seeks.mockClear()
    vi.spyOn(media, 'currentTime', 'get').mockReturnValue(1.4)
    update({ currentTime: time })
    expect(seeks).not.toHaveBeenCalled()
    update({ currentTime: 60 })
    expect(seeks).toHaveBeenCalledExactlyOnceWith(60)
  })
})

describe('sound and keys', () => {
  it('reports muting and leaves a controlled state to the owner', () => {
    const onMutedChange = vi.fn()
    const { media, button, update } = audio({ onMutedChange })
    button('mute').click()
    expect(media.muted).toBe(true)
    expect(button('mute').getAttribute('aria-label')).toBe('Unmute')
    // The name changes, so a pressed state on top would say the opposite.
    expect(button('mute').hasAttribute('aria-pressed')).toBe(false)
    expect(onMutedChange).toHaveBeenLastCalledWith(true)

    update({ muted: false })
    button('mute').click()
    expect(onMutedChange).toHaveBeenLastCalledWith(true)
    expect(media.muted).toBe(false)
  })

  it('takes shortcuts by the physical key on a Ukrainian keyboard', async () => {
    const { media, root, press } = audio()
    expect(press(root, 'ь', { code: 'KeyM' }).defaultPrevented).toBe(true)
    expect(media.muted).toBe(true)
    press(root, 'л', { code: 'KeyK' })
    await flushPromises()
    expect(media.paused).toBe(false)
  })

  it('ignores a held key, a browser shortcut, and typing outside the player', async () => {
    const { media, root, press } = audio()
    const input = document.createElement('input')
    document.body.append(input)
    press(input, 'k')
    press(root, 'k', { ctrlKey: true })
    press(root, 'k', { repeat: true })
    await flushPromises()
    expect(media.paused).toBe(true)
  })

  it('leaves Space to the focused button and letters to a select', async () => {
    const { button, find, press } = audio()
    expect(press(button('mute'), ' ').defaultPrevented).toBe(false)
    expect(press(find('.-speed'), 'k').defaultPrevented).toBe(false)
    await flushPromises()
    expect(playback.play).not.toHaveBeenCalled()
  })
})

describe('captions', () => {
  const vtt = (text: string) => `WEBVTT\n\n00:00.000 --> 00:02.000\n${text}\n\n00:02.000 --> 00:04.000\n${text} 2`
  const tracks = [
    { srcLang: 'en', label: 'English', src: '/en.vtt', vtt: vtt('Hello') },
    { srcLang: 'uk', label: 'Українська', src: '/uk.vtt', vtt: vtt('Вітаємо') },
  ]
  /** jsdom creates `<track>` elements without a text track. */
  const stubTextTracks = () => {
    const modes = new WeakMap<HTMLTrackElement, { mode: string }>()
    Object.defineProperty(HTMLTrackElement.prototype, 'track', {
      configurable: true,
      get(this: HTMLTrackElement) {
        let track = modes.get(this)
        if (!track) modes.set(this, track = { mode: 'disabled' })
        return track
      },
    })
  }
  afterEach(() => { Reflect.deleteProperty(HTMLTrackElement.prototype, 'track') })
  const modes = (media: HTMLMediaElement) => [...media.querySelectorAll('track')].map(({ track }) => track.mode)

  it('start in the page language and tell it to screen readers', () => {
    document.documentElement.lang = 'uk-UA'
    const { root, find, text } = video({ tracks, showTranscript: true })
    expect(root.dataset.activeTrack).toBe('uk')
    expect(text('caption-box')).toBe('Вітаємо')
    expect(find('.-caption-box').lang).toBe('uk')
    expect(find('.-transcript-list').lang).toBe('uk')
    expect([...find<HTMLSelectElement>('.-track-select').options].map(option => option.lang)).toEqual(['', 'en', 'uk'])
  })

  it('are drawn once: by the player, or by the browser when only it has the text', () => {
    stubTextTracks()
    const { media, text, update } = video({ tracks: [tracks[0]!, { srcLang: 'pl', label: 'Polski', src: '/pl.vtt' }] })
    expect(text('caption-box')).toBe('Hello')
    expect(modes(media)).toEqual(['disabled', 'disabled'])
    update({ activeTrack: 'pl' })
    expect(text('caption-box')).toBe('')
    expect(modes(media)).toEqual(['disabled', 'showing'])
  })

  it('move to the browser while the picture is outside the page', () => {
    stubTextTracks()
    const { media } = video({ tracks })
    playback.report(media, 'enterpictureinpicture')
    expect(modes(media)).toEqual(['showing', 'disabled'])
    playback.report(media, 'leavepictureinpicture')
    expect(modes(media)).toEqual(['disabled', 'disabled'])
  })

  it('appear when the tracks arrive after the player', () => {
    const { root, button, update } = video()
    expect(button('captions').hidden).toBe(true)
    update({ tracks })
    expect(root.dataset.captions).toBe('on')
    expect(button('captions').hidden).toBe(false)
  })

  it('keep one button name and announce only a change', () => {
    const { button, text, update } = video({ tracks })
    expect(text('status')).toBe('')
    expect(button('captions').getAttribute('aria-pressed')).toBe('true')
    button('captions').click()
    expect(button('captions').getAttribute('aria-pressed')).toBe('false')
    expect(button('captions').getAttribute('aria-label')).toBe('Captions')
    expect(text('status')).toBe('Captions off')
    update({ labels: { captions: 'Субтитри', captionsOff: 'Без субтитрів' } })
    expect(button('captions').getAttribute('aria-label')).toBe('Субтитри')
    expect(text('status')).toBe('Captions off')
  })

  it('keep focus in the transcript while the video goes on', () => {
    const { media, root, find } = video({ tracks, showTranscript: true })
    const cue = root.querySelectorAll<HTMLButtonElement>('.video-player-cue-btn')[1]!
    cue.focus()
    cue.click()
    expect(media.currentTime).toBe(2)
    playback.report(media, 'durationchange', { duration: 4 })
    expect(document.activeElement).toBe(cue)
    expect(find('.-caption-box').textContent).toBe('Hello 2')
  })
})

describe('full screen and picture in picture', () => {
  const setDocument = (name: string, value: unknown) => {
    Object.defineProperty(document, name, { configurable: true, value })
  }
  afterEach(() => {
    for (const name of ['fullscreenEnabled', 'fullscreenElement', 'exitFullscreen', 'pictureInPictureEnabled', 'pictureInPictureElement', 'exitPictureInPicture']) {
      Reflect.deleteProperty(document, name)
    }
  })

  it('offer no button the browser cannot serve', () => {
    const { root, button, press } = video()
    expect(button('fullscreen').hidden).toBe(true)
    expect(button('pip').hidden).toBe(true)
    expect(press(root, 'f').defaultPrevented).toBe(false)
  })

  it('open the whole player and follow the browser back out', async () => {
    setDocument('fullscreenEnabled', true)
    const onFullscreenChange = vi.fn()
    const { root, button } = video({ onFullscreenChange })
    const request = vi.fn(() => Promise.resolve())
    Object.assign(root, { requestFullscreen: request })
    button('fullscreen').click()
    expect(request).toHaveBeenCalledTimes(1)
    // Asking is not enough: the browser may refuse.
    expect(button('fullscreen').getAttribute('aria-label')).toBe('Enter full screen')

    setDocument('fullscreenElement', root)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(button('fullscreen').getAttribute('aria-label')).toBe('Exit full screen')
    // The person may leave with Escape, which only this event reports.
    setDocument('fullscreenElement', null)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(button('fullscreen').getAttribute('aria-label')).toBe('Enter full screen')
    expect(onFullscreenChange.mock.calls).toEqual([[true], [false]])
  })

  it('use the video itself on iPhone', () => {
    const { media, button, controller } = video()
    const enter = vi.fn()
    Object.assign(media, { webkitEnterFullscreen: enter })
    controller.sync()
    expect(button('fullscreen').hidden).toBe(false)
    button('fullscreen').click()
    expect(enter).toHaveBeenCalledTimes(1)
  })

  it('close the small window with the player', () => {
    setDocument('pictureInPictureEnabled', true)
    const exit = vi.fn(() => Promise.resolve())
    setDocument('exitPictureInPicture', exit)
    const { media, button, controller } = video()
    expect(button('pip').hidden).toBe(false)
    setDocument('pictureInPictureElement', media)
    controller.disconnect()
    expect(exit).toHaveBeenCalledTimes(1)
  })
})
