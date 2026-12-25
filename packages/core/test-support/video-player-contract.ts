import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VideoCaptionTrack, VideoPlayerOptions } from '../src/video-player.js'
import { stubMediaPlayback } from './media-stubs.js'

export interface VideoPlayerTestView {
  container: HTMLElement
  update: (props: Partial<VideoPlayerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleTracks: VideoCaptionTrack[] = [
  {
    src: '/media/demo-en.vtt',
    srcLang: 'en',
    label: 'English',
    default: true,
    vtt: 'WEBVTT\n\n00:00.000 --> 00:04.000\nWelcome to <b>umstack</b>.\n\n00:04.500 --> 00:08.000\nSwitch caption tracks anytime.',
  },
  {
    src: '/media/demo-uk.vtt',
    srcLang: 'uk',
    label: 'Українська',
    vtt: 'WEBVTT\n\n00:00.000 --> 00:04.000\nВітаємо в umstack.\n\n00:04.500 --> 00:08.000\nПеремикайте субтитри будь-коли.',
  },
]

export function videoPlayerContract(adapter: string, mount: (props: VideoPlayerOptions) => Promise<VideoPlayerTestView>) {
  describe(`${adapter} VideoPlayer runtime`, () => {
    let view: VideoPlayerTestView | undefined
    let playback: ReturnType<typeof stubMediaPlayback>
    beforeEach(() => { playback = stubMediaPlayback() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      playback.restore()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<VideoPlayerOptions> = {}) => {
      view = await mount({
        src: '/media/demo-video.mp4',
        title: 'Course introduction',
        duration: 10,
        tracks: sampleTracks,
        showTranscript: true,
        ...props,
      })
      await view.flush()
    }

    it('renders native video with caption tracks, toggles captions, and switches languages', async () => {
      const onCaptionsChange = vi.fn()
      await setup({ onCaptionsChange })

      const root = view!.container.querySelector<HTMLElement>('.video-player')!
      const video = root.querySelector<HTMLVideoElement>('video.video-player-media')!
      expect(video.getAttribute('src')).toBe('/media/demo-video.mp4')
      expect(video.querySelectorAll('track')).toHaveLength(2)
      expect(root.dataset.captions).toBe('on')
      expect(root.dataset.activeTrack).toBe('en')
      expect(root.querySelector('.video-player-caption-box')?.textContent).toBe('Welcome to umstack.')

      // Switch to Ukrainian track
      const trackSelect = root.querySelector<HTMLSelectElement>('select.video-player-track-select')!
      trackSelect.value = 'uk'
      trackSelect.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
      expect(root.dataset.activeTrack).toBe('uk')
      expect(root.querySelector('.video-player-caption-box')?.textContent).toBe('Вітаємо в umstack.')
      expect(onCaptionsChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ srcLang: 'uk' }))

      // Toggle captions off via keyboard shortcut 'c'
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }))
      await view!.flush()
      expect(root.dataset.captions).toBe('off')
      expect(root.querySelector<HTMLElement>('.video-player-caption-box')!.hidden).toBe(true)
      expect(onCaptionsChange).toHaveBeenLastCalledWith(false, null)
    })

    it('renders clickable transcript cues and reports video errors', async () => {
      const onTimeChange = vi.fn()
      const onError = vi.fn()
      await setup({ onTimeChange, onError, labels: { loadError: 'Відео недоступне.' } })

      const cueButtons = [...view!.container.querySelectorAll<HTMLButtonElement>('.video-player-cue-btn')]
      expect(cueButtons).toHaveLength(2)
      cueButtons[1]!.click()
      await view!.flush()
      expect(onTimeChange).toHaveBeenCalledWith(4.5)
      expect(view!.container.querySelector('.video-player-caption-box')?.textContent).toBe('Switch caption tracks anytime.')

      view!.container.querySelector<HTMLVideoElement>('video.video-player-media')!.dispatchEvent(new Event('error'))
      await view!.flush()
      expect(onError).toHaveBeenCalledWith('Відео недоступне.')
      expect(view!.container.querySelector('.video-player-error')?.textContent).toBe('Відео недоступне.')
    })

    it('respects controlled captionsEnabled and blocks unsafe video sources', async () => {
      const onCaptionsChange = vi.fn()
      await setup({ captionsEnabled: true, activeTrack: 'en', onCaptionsChange })
      view!.container.querySelector<HTMLButtonElement>('.video-player-captions')!.click()
      await view!.flush()
      expect(onCaptionsChange).toHaveBeenCalledWith(false, null)
      expect(view!.container.querySelector<HTMLElement>('.video-player')!.dataset.captions).toBe('on')

      await view!.update({ src: 'javascript:alert(1)' })
      expect(view!.container.querySelector<HTMLVideoElement>('video.video-player-media')!.getAttribute('src')).toBeNull()
    })

    it('reports muting, passes the poster and caption access, and stops when it unmounts', async () => {
      const onMutedChange = vi.fn()
      await setup({ onMutedChange, poster: '/poster.svg', crossOrigin: 'anonymous' })
      const root = view!.container.querySelector<HTMLElement>('.video-player')!
      const video = root.querySelector<HTMLVideoElement>('video.video-player-media')!
      expect(root.getAttribute('aria-label')).toBe('Course introduction')
      expect(video.getAttribute('poster')).toBe('/poster.svg')
      expect(video.getAttribute('crossorigin')).toBe('anonymous')
      expect(video.hasAttribute('playsinline')).toBe(true)
      expect(video.hasAttribute('controls')).toBe(false)
      root.querySelector<HTMLButtonElement>('.video-player-mute')!.click()
      await view!.flush()
      expect(onMutedChange).toHaveBeenLastCalledWith(true)
      root.querySelector<HTMLButtonElement>('.video-player-play')!.click()
      await view!.flush()
      expect(video.paused).toBe(false)
      await view!.destroy()
      view = undefined
      expect(video.paused).toBe(true)
    })
  })
}
