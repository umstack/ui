import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VoiceRecorderEngine, VoiceRecorderOptions } from '../src/voice-recorder.js'

export interface VoiceRecorderContractProps extends Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface VoiceRecorderHarness {
  update(props: VoiceRecorderContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleAudio = 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////'

function createFakeStream() {
  const stop = vi.fn()
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream
  return { stream, stop }
}

function createFakeRecorder(): VoiceRecorderEngine {
  let state: 'inactive' | 'recording' | 'paused' = 'inactive'
  return {
    get state() { return state },
    start() { state = 'recording' },
    pause() { state = 'paused' },
    resume() { state = 'recording' },
    cancel() { state = 'inactive' },
    async stop() {
      state = 'inactive'
      return new Blob(['voice'], { type: 'audio/webm' })
    },
  }
}

export function voiceRecorderContract(
  adapter: string,
  mount: (host: HTMLElement, props: VoiceRecorderContractProps) => VoiceRecorderHarness | Promise<VoiceRecorderHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} VoiceRecorder`, () => {
    let host: HTMLElement
    let app: VoiceRecorderHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.voice-recorder-${cls}`)!
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.voice-recorder-button[data-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('voice')
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: VoiceRecorderContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('requests microphone only after click, records with timer, stops tracks, and submits audio', async () => {
      const { stream, stop } = createFakeStream()
      const getUserMedia = vi.fn().mockResolvedValue(stream)
      const seen: Array<[string, FormDataEntryValue | null]> = []

      await start({
        name: 'voice',
        label: 'Voice note',
        mediaProvider: { isSecureContext: true, getUserMedia },
        recorderFactory: () => createFakeRecorder(),
        onValueChange: value => seen.push([value, submitted()]),
      })
      expect(getUserMedia).not.toHaveBeenCalled()

      button('record').click()
      await settle()
      expect(getUserMedia).toHaveBeenCalledOnce()

      await vi.advanceTimersByTimeAsync(2000)
      await app!.flush()
      expect(part('duration').textContent).toBe('00:02')

      button('stop').click()
      await settle()
      // FileReader resolves asynchronously in jsdom microtask/macrotask
      await vi.waitFor(() => {
        expect(String(submitted())).toMatch(/^data:audio\/webm;base64,/)
      })
      expect(stop).toHaveBeenCalledOnce()
      expect(seen).toHaveLength(1)
      expect(seen[0]![1]).toBe(seen[0]![0])

      button('remove').click()
      await settle()
      expect(submitted()).toBe('')
    })

    it('stops microphone tracks on unmount while actively recording', async () => {
      const { stream, stop } = createFakeStream()
      await start({
        name: 'voice',
        mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
        recorderFactory: () => createFakeRecorder(),
      })
      button('record').click()
      await settle()
      await app!.destroy()
      app = undefined
      expect(stop).toHaveBeenCalledOnce()
    })

    it('handles insecure page, refusal, and missing microphone while keeping upload fallback', async () => {
      const get = vi.fn()
      await start({ name: 'voice', mediaProvider: { isSecureContext: false, getUserMedia: get } })
      button('record').click()
      await settle()
      expect(get).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      expect(button('upload').disabled).toBe(false)

      await app!.update({
        name: 'voice',
        mediaProvider: {
          isSecureContext: true,
          getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' })),
        },
      })
      await settle()
      button('record').click()
      await settle()
      expect(part('device-error').textContent).toContain('denied')
    })

    it('validates required voice notes, supports disabled/readOnly, and renders Ukrainian labels', async () => {
      await start({
        name: 'voice',
        label: 'Голосове повідомлення',
        required: true,
        labels: { record: 'Записати голос', uploadAudio: 'Завантажити аудіо' },
      })
      expect(button('record').textContent?.trim()).toBe('Записати голос')
      expect(button('upload').textContent?.trim()).toBe('Завантажити аудіо')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Record or upload a voice note.')

      await app!.update({ name: 'voice', defaultValue: sampleAudio, disabled: true })
      form().reset()
      await settle()
      expect(submitted()).toBeNull()

      await app!.update({ name: 'voice', defaultValue: sampleAudio, readOnly: true })
      await settle()
      expect(submitted()).toBe(sampleAudio)
      expect(button('record').disabled).toBe(true)
    })

    it.runIf(controlled)('respects controlled value ownership', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'voice', value: sampleAudio, onValueChange })
      button('remove').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith('')
      expect(submitted()).toBe(sampleAudio)

      await app!.update({ name: 'voice', value: '', onValueChange })
      await settle()
      expect(submitted()).toBe('')
    })
  })
}
