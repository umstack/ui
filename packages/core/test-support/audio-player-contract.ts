import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AudioMarker, AudioPlayerOptions } from '../src/audio-player.js'
import { stubMediaPlayback } from './media-stubs.js'

export interface AudioPlayerTestView {
  container: HTMLElement
  update: (props: Partial<AudioPlayerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleMarkers: AudioMarker[] = [
  { time: 45, label: 'Main theorem' },
  { time: 0, label: 'Introduction' },
  { time: 95, label: 'Questions' },
]

export function audioPlayerContract(adapter: string, mount: (props: AudioPlayerOptions) => Promise<AudioPlayerTestView>) {
  describe(`${adapter} AudioPlayer runtime`, () => {
    let view: AudioPlayerTestView | undefined
    let playback: ReturnType<typeof stubMediaPlayback>
    beforeEach(() => { playback = stubMediaPlayback() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      playback.restore()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<AudioPlayerOptions> = {}) => {
      view = await mount({
        src: '/media/demo-lecture.wav',
        title: 'Lecture 1: Vector spaces',
        subtitle: 'Prof. Olena Koval',
        duration: 120,
        markers: sampleMarkers,
        ...props,
      })
      await view.flush()
    }

    it('renders native audio, sorted time marks, and jumps to a selected marker with announcements', async () => {
      const onMarkerSelect = vi.fn()
      const onTimeChange = vi.fn()
      await setup({ onMarkerSelect, onTimeChange })

      const audio = view!.container.querySelector<HTMLAudioElement>('audio.audio-player-media')!
      expect(audio.getAttribute('src')).toBe('/media/demo-lecture.wav')
      expect(audio.preload).toBe('metadata')

      const markerButtons = [...view!.container.querySelectorAll<HTMLButtonElement>('.audio-player-marker')]
      expect(markerButtons.map(b => b.querySelector('.audio-player-marker-label')?.textContent)).toEqual([
        'Introduction', 'Main theorem', 'Questions',
      ])
      // The spoken name keeps the visible order: time, then label.
      expect(markerButtons[1]!.getAttribute('aria-label')).toBe('0:45 Main theorem')
      expect(view!.container.querySelector('nav')!.getAttribute('aria-label')).toBe('Time marks: Lecture 1: Vector spaces')
      expect(markerButtons[0]!.getAttribute('aria-current')).toBe('true')

      markerButtons[1]!.click()
      await view!.flush()
      expect(onMarkerSelect).toHaveBeenCalledWith({ time: 45, label: 'Main theorem' }, 1)
      expect(onTimeChange).toHaveBeenCalledWith(45)
      expect(markerButtons[1]!.getAttribute('aria-current')).toBe('true')
      expect(view!.container.querySelector('.audio-player-time')?.textContent).toBe('0:45 / 2:00')
      expect(view!.container.querySelector('.audio-player-status')?.textContent).toContain('Main theorem')
    })

    it('changes playback speed (uncontrolled and controlled) and skips forward/back', async () => {
      const onPlaybackRateChange = vi.fn()
      const onTimeChange = vi.fn()
      await setup({ onPlaybackRateChange, onTimeChange, skipSeconds: 15 })
      const speed = view!.container.querySelector<HTMLSelectElement>('select.audio-player-speed')!
      const audio = view!.container.querySelector<HTMLAudioElement>('audio.audio-player-media')!

      speed.value = '1.5'
      speed.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
      expect(audio.playbackRate).toBe(1.5)
      expect(onPlaybackRateChange).toHaveBeenCalledWith(1.5)

      // Controlled rate stays at owner value until updated
      await view!.update({ playbackRate: 1 })
      speed.value = '2'
      speed.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
      expect(onPlaybackRateChange).toHaveBeenLastCalledWith(2)
      expect(speed.value).toBe('1')

      view!.container.querySelector<HTMLButtonElement>('.audio-player-skip-forward')!.click()
      await view!.flush()
      expect(onTimeChange).toHaveBeenLastCalledWith(15)
    })

    it('reports audio load errors and localizes labels', async () => {
      const onError = vi.fn()
      await setup({ onError, labels: { loadError: 'Аудіо не завантажилося.' } })
      const audio = view!.container.querySelector<HTMLAudioElement>('audio.audio-player-media')!
      audio.dispatchEvent(new Event('error'))
      await view!.flush()
      expect(onError).toHaveBeenCalledWith('Аудіо не завантажилося.')
      expect(view!.container.querySelector('.audio-player-error')?.textContent).toBe('Аудіо не завантажилося.')
    })

    it('reports playing and muting, and stops the sound when it unmounts', async () => {
      const onPlayChange = vi.fn()
      const onMutedChange = vi.fn()
      await setup({ onPlayChange, onMutedChange })
      const audio = view!.container.querySelector<HTMLAudioElement>('audio.audio-player-media')!
      view!.container.querySelector<HTMLButtonElement>('.audio-player-play')!.click()
      await view!.flush()
      expect(audio.paused).toBe(false)
      expect(onPlayChange).toHaveBeenLastCalledWith(true)
      view!.container.querySelector<HTMLButtonElement>('.audio-player-mute')!.click()
      await view!.flush()
      expect(onMutedChange).toHaveBeenLastCalledWith(true)

      await view!.destroy()
      view = undefined
      expect(audio.paused).toBe(true)
      const pauses = playback.pause.mock.calls.length
      audio.dispatchEvent(new Event('timeupdate'))
      expect(playback.pause).toHaveBeenCalledTimes(pauses)
    })

    it('changes texts and file without replacing the player', async () => {
      await setup()
      const root = view!.container.querySelector<HTMLElement>('.audio-player')!
      const audio = root.querySelector('audio.audio-player-media')!
      expect(root.getAttribute('aria-label')).toBe('Lecture 1: Vector spaces')
      await view!.update({ src: '/media/second.wav', title: 'Лекція 2', subtitle: 'Олена Коваль', labels: { play: 'Слухати' } })
      expect(root.getAttribute('aria-label')).toBe('Лекція 2')
      expect(root.querySelector('.audio-player-title')?.textContent).toBe('Лекція 2')
      expect(root.querySelector('.audio-player-subtitle')?.textContent).toBe('Олена Коваль')
      expect(root.querySelector('.audio-player-play')?.getAttribute('aria-label')).toBe('Слухати')
      expect(root.querySelectorAll('audio')).toHaveLength(1)
      expect(root.querySelector('audio')).toBe(audio)
      expect(audio.getAttribute('src')).toBe('/media/second.wav')
      expect(audio.hasAttribute('controls')).toBe(false)
    })
  })
}
