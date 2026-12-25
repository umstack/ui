import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VoiceRecorderEngine, VoiceRecorderOptions } from '../src/voice-recorder.js'
import type { MediaFakes } from './media-fakes.js'
import {
  chooseFile,
  createFakeDevice,
  createPendingDevice,
  hidePage,
  installMediaFakes,
  leavePage,
  readText,
  refusingDevice,
  submittedValue,
} from './media-fakes.js'

export interface VoiceRecorderContractProps extends Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: File | null) => void
}

export interface VoiceRecorderHarness {
  update(props: VoiceRecorderContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** A recorder whose result arrives when the test says so, like the real one that still has to write the file. */
function createFakeRecorder(type = 'audio/webm;codecs=opus') {
  const calls: string[] = []
  const saves: ((blob: Blob | null) => void)[] = []
  const factory = (): VoiceRecorderEngine => ({
    start: () => { calls.push('start') },
    pause: () => { calls.push('pause') },
    resume: () => { calls.push('resume') },
    cancel: () => { calls.push('cancel') },
    stop: () => {
      calls.push('stop')
      return new Promise(resolve => { saves.push(resolve) })
    },
  })
  return { factory, calls, save: (text = 'voice') => saves.shift()!(text ? new Blob([text], { type }) : null) }
}

export function voiceRecorderContract(
  adapter: string,
  mount: (host: HTMLElement, props: VoiceRecorderContractProps) => VoiceRecorderHarness | Promise<VoiceRecorderHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} VoiceRecorder`, () => {
    let host: HTMLElement
    let app: VoiceRecorderHarness | undefined
    let fakes: MediaFakes
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.voice-recorder-${cls}`)!
    const file = () => part<HTMLInputElement>('file')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.voice-recorder-button[data-action="${action}"]`)!
    const shown = (action: string) => !button(action).hidden
    const submitted = () => submittedValue(form(), 'voice')
    const settle = async (ms = 0) => {
      await app?.flush()
      await vi.advanceTimersByTimeAsync(ms)
      for (let round = 0; round < 2; round++) {
        await app?.flush()
        await vi.advanceTimersByTimeAsync(0)
      }
      await app?.flush()
    }
    const press = async (action: string) => {
      button(action).click()
      await settle()
    }
    const start = async (props: VoiceRecorderContractProps) => {
      app = await mount(host, { name: 'voice', ...props })
      await settle()
      return app
    }
    const change = async (props: VoiceRecorderContractProps) => {
      await app!.update({ name: 'voice', ...props })
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
      fakes = installMediaFakes()
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      fakes.restore()
      vi.useRealTimers()
    })

    it('records after a press, releases the microphone before the file is written, and sends a real file', async () => {
      const device = createFakeDevice()
      const recorder = createFakeRecorder()
      const seen: [File | null, FormDataEntryValue | null][] = []
      await start({
        label: 'Voice note',
        mediaProvider: device.provider,
        recorderFactory: recorder.factory,
        onValueChange: value => seen.push([value, submitted()]),
      })
      expect(device.getUserMedia).not.toHaveBeenCalled()

      await press('record')
      expect(device.getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: true, video: false })
      expect(part('status').textContent).toBe('Recording…')
      expect(form().checkValidity()).toBe(false)
      expect(file().validationMessage).toBe('Stop the recording first.')
      await settle(2000)
      expect(part('duration').textContent).toBe('00:02')

      await press('stop')
      expect(device.liveCount()).toBe(0)
      expect(submitted()).toBeNull()
      recorder.save()
      await settle()
      const note = submitted() as File
      expect([note.name, note.type, await readText(note)]).toEqual(['voice-note.webm', 'audio/webm', 'voice'])
      expect(seen).toEqual([[note, note]])
      expect(form().checkValidity()).toBe(true)
      expect(part('status').textContent).toBe('Voice note recorded')
      expect(part<HTMLAudioElement>('audio').getAttribute('src')).toBe(fakes.liveUrls()[0])

      await press('remove')
      expect(submitted()).toBeNull()
      expect(seen.at(-1)).toEqual([null, null])
      expect(fakes.liveUrls()).toEqual([])
    })

    it('names the file after the type the browser really wrote', async () => {
      const recorder = createFakeRecorder('audio/mp4')
      await start({ mediaProvider: createFakeDevice().provider, recorderFactory: recorder.factory, mimeType: 'audio/webm' })
      await press('record')
      await press('stop')
      recorder.save()
      await settle()
      expect([(submitted() as File).name, (submitted() as File).type]).toEqual(['voice-note.m4a', 'audio/mp4'])
    })

    it('does not count a pause and stops by itself at the longest time', async () => {
      const device = createFakeDevice()
      const recorder = createFakeRecorder()
      await start({ mediaProvider: device.provider, recorderFactory: recorder.factory, maxDuration: 3 })
      await press('record')
      await settle(1500)
      await press('pause')
      expect(part('status').textContent).toBe('Recording paused')
      await settle(60_000)
      expect(part('duration').textContent).toContain('00:01')
      expect(device.liveCount()).toBe(1)

      await press('resume')
      await settle(1400)
      expect(part('duration').textContent).toContain('00:02')
      expect(recorder.calls).toEqual(['start', 'pause', 'resume'])
      await settle(200)
      expect(recorder.calls.at(-1)).toBe('stop')
      expect(device.liveCount()).toBe(0)
      recorder.save()
      await settle()
      expect(part('status').textContent).toBe('Maximum recording time reached')
      expect(submitted()).toBeInstanceOf(File)
    })

    it('drops the recording and the microphone on reset, read-only, disable, page hide, upload, and unmount', async () => {
      const device = createFakeDevice()
      const recorder = createFakeRecorder()
      const props = { mediaProvider: device.provider, recorderFactory: recorder.factory }
      const chosen = new File(['song'], 'song.mp3', { type: 'audio/mpeg' })
      await start(props)
      const endings: [string, () => unknown][] = [
        ['reset', () => form().reset()],
        ['read-only', () => change({ ...props, readOnly: true })],
        ['disabled', () => change({ ...props, disabled: true })],
        ['page left', () => leavePage()],
        ['upload', () => chooseFile(file(), chosen)],
      ]
      for (const [name, end] of endings) {
        await change(props)
        await press('record')
        expect(device.liveCount(), `${name}: before`).toBe(1)
        await end()
        await settle()
        expect(device.liveCount(), name).toBe(0)
        expect(recorder.calls.at(-1), name).toBe('cancel')
        expect(shown('stop'), name).toBe(false)
      }
      expect(submitted()).toBe(chosen)

      await press('rerecord')
      // Looking at another tab while talking does not end the note.
      hidePage()()
      await settle()
      expect(device.liveCount()).toBe(1)
      await app!.destroy()
      app = undefined
      expect(device.liveCount()).toBe(0)
    })

    it('does not bring a note back that was reset while it was being written', async () => {
      const recorder = createFakeRecorder()
      const onValueChange = vi.fn()
      await start({ mediaProvider: createFakeDevice().provider, recorderFactory: recorder.factory, onValueChange })
      await press('record')
      await press('stop')
      form().reset()
      await settle()
      recorder.save()
      await settle()
      expect(submitted()).toBeNull()
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it('keeps a new recording when the previous one ends late', async () => {
      const device = createFakeDevice()
      const recorder = createFakeRecorder()
      await start({ mediaProvider: device.provider, recorderFactory: recorder.factory })
      await press('record')
      await press('stop')
      form().reset()
      await settle()
      await press('record')
      recorder.save('old')
      await settle()
      expect(device.streams.map(entry => entry.live())).toEqual([false, true])
      expect(submitted()).toBeNull()
      expect(shown('stop')).toBe(true)
    })

    it('stops a microphone that is allowed too late', async () => {
      const device = createPendingDevice()
      const recorder = createFakeRecorder()
      await start({ mediaProvider: device.provider, recorderFactory: recorder.factory })
      button('record').click()
      button('record').click()
      await settle()
      expect(device.getUserMedia).toHaveBeenCalledOnce()
      form().reset()
      await settle()
      const afterReset = device.answers[0]!.allow()
      await settle()
      expect(afterReset.live()).toBe(false)

      await press('record')
      await app!.destroy()
      app = undefined
      const afterUnmount = device.answers[1]!.allow()
      await vi.advanceTimersByTimeAsync(0)
      expect(afterUnmount.live()).toBe(false)
      expect(recorder.calls).toEqual([])
    })

    it('saves what was said when the microphone disappears, and says so when nothing was recorded', async () => {
      const device = createFakeDevice()
      const recorder = createFakeRecorder()
      await start({ mediaProvider: device.provider, recorderFactory: recorder.factory })
      await press('record')
      device.streams[0]!.end()
      await settle()
      recorder.save('half')
      await settle()
      expect(await readText(submitted() as File)).toBe('half')

      await press('remove')
      await press('record')
      await press('stop')
      recorder.save('')
      await settle()
      expect(part('error').textContent).toContain('Nothing was recorded')
      expect(submitted()).toBeNull()
    })

    it('explains why recording is not possible, releases the microphone, and keeps upload available', async () => {
      const getUserMedia = vi.fn()
      await start({ mediaProvider: { isSecureContext: false, getUserMedia } })
      await press('record')
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      expect(button('upload').disabled).toBe(false)

      await change({ mediaProvider: refusingDevice('NotAllowedError') })
      await press('record')
      expect(part('device-error').textContent).toContain('denied')

      const device = createFakeDevice()
      await change({ mediaProvider: device.provider, recorderFactory: () => { throw new DOMException('no', 'NotSupportedError') } })
      await press('record')
      expect(part('device-error').textContent).toContain('not available in this browser')
      expect(device.liveCount()).toBe(0)
    })

    it('requires a note, restores the default on reset, and leaves a disabled field out', async () => {
      const original = new File(['old'], 'old.mp3', { type: 'audio/mpeg' })
      await start({ label: 'Голосове повідомлення', required: true, labels: { record: 'Записати голос' } })
      expect(button('record').textContent?.trim()).toBe('Записати голос')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Record or upload a voice note.')
      expect(file().getAttribute('aria-describedby')).toContain(part('error').id)
      await change({ required: true, readOnly: true })
      expect(form().checkValidity()).toBe(true)

      await change({ defaultValue: original })
      form().reset()
      await settle()
      expect(submitted()).toBe(original)
      await change({ defaultValue: original, disabled: true })
      expect(submitted()).toBeNull()
      await change({ defaultValue: original, readOnly: true })
      expect(submitted()).toBe(original)
      expect(button('rerecord').disabled).toBe(true)
    })

    it('refuses other files and too large ones, and marks a removed stored note with an empty file', async () => {
      await start({ src: '/notes/7.mp3', maxSize: 4 })
      expect(part<HTMLAudioElement>('audio').getAttribute('src')).toBe('/notes/7.mp3')
      chooseFile(file(), new File(['x'], 'photo.png', { type: 'image/png' }))
      await settle()
      expect(part('error').textContent).toBe('Choose a valid audio file.')
      chooseFile(file(), new File(['12345'], 'long.mp3', { type: 'audio/mpeg' }))
      await settle()
      expect(part('error').textContent).toContain('larger than 4')
      expect(submitted()).toBeNull()

      await press('remove')
      expect((submitted() as File).size).toBe(0)
      expect(part('error').hidden).toBe(true)
    })

    it('keeps the focus in the field when the pressed button goes away', async () => {
      const recorder = createFakeRecorder()
      await start({ mediaProvider: createFakeDevice().provider, recorderFactory: recorder.factory })
      button('record').focus()
      await press('record')
      expect(host.contains(document.activeElement)).toBe(true)
      button('pause').focus()
      await press('pause')
      expect(document.activeElement).toBe(button('resume'))
      await press('resume')
      expect(document.activeElement).toBe(button('pause'))
      button('stop').focus()
      await press('stop')
      recorder.save()
      await settle()
      expect(document.activeElement).toBe(button('rerecord'))
    })

    it.runIf(controlled)('plays and sends only what the owner of a controlled value accepts', async () => {
      const onValueChange = vi.fn()
      const note = new File(['note'], 'note.mp3', { type: 'audio/mpeg' })
      await start({ value: note, onValueChange })
      await press('remove')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null)
      expect(submitted()).toBe(note)
      await change({ value: null, onValueChange })
      expect(submitted()).toBeNull()
      expect(fakes.liveUrls()).toEqual([])
    })
  })
}
