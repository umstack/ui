import { describe, expect, it, vi } from 'vitest'
import {
  attachMediaStream,
  classifyMediaError,
  createMediaDeviceSession,
  safeFieldUrl,
  requestMediaStream,
  stopMediaStream,
} from '../media-device.js'

function createFakeStream(trackCount = 2) {
  const stops = Array.from({ length: trackCount }, () => vi.fn())
  const tracks = stops.map((stop, index) => ({ id: `track-${index}`, stop }))
  const stream = { getTracks: () => tracks } as unknown as MediaStream
  return { stream, stops }
}

describe('media-device helper', () => {
  it('blocks access on an insecure page without calling getUserMedia', async () => {
    const getUserMedia = vi.fn()
    const result = await requestMediaStream({ video: true }, {
      provider: { isSecureContext: false, getUserMedia },
    })
    expect(result).toEqual({ ok: false, error: { reason: 'insecure' } })
    expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('reports unsupported when getUserMedia is absent', async () => {
    const result = await requestMediaStream({ audio: true }, {
      provider: { isSecureContext: true, getUserMedia: undefined },
    })
    expect(result).toEqual({ ok: false, error: { reason: 'unsupported' } })
  })

  it('classifies permission denial, missing device, busy device, and overconstrained errors', () => {
    expect(classifyMediaError(Object.assign(new Error('denied'), { name: 'NotAllowedError' })).reason).toBe('denied')
    expect(classifyMediaError(Object.assign(new Error('missing'), { name: 'NotFoundError' })).reason).toBe('not-found')
    expect(classifyMediaError(Object.assign(new Error('busy'), { name: 'NotReadableError' })).reason).toBe('in-use')
    expect(classifyMediaError(Object.assign(new Error('constraints'), { name: 'OverconstrainedError' })).reason).toBe('overconstrained')
    // The browser's AbortError is a broken device. Only the field itself may report a silent `aborted`.
    expect(classifyMediaError(Object.assign(new Error('aborted'), { name: 'AbortError' })).reason).toBe('unknown')
    expect(classifyMediaError('boom')).toEqual({ reason: 'unknown', message: 'boom' })
  })

  it('stops leaked tracks immediately if aborted while the permission prompt is pending', async () => {
    const { stream, stops } = createFakeStream(2)
    let resolveStream!: (value: MediaStream) => void
    const getUserMedia = vi.fn(() => new Promise<MediaStream>(resolve => { resolveStream = resolve }))
    const controller = new AbortController()

    const pending = requestMediaStream({ video: true }, {
      signal: controller.signal,
      provider: { isSecureContext: true, getUserMedia },
    })
    controller.abort()
    resolveStream(stream)
    const result = await pending

    expect(result).toEqual({ ok: false, error: { reason: 'aborted' } })
    for (const stop of stops) expect(stop).toHaveBeenCalledOnce()
  })

  it('stops previous tracks on reopen and stops active tracks on stop and dispose', async () => {
    const first = createFakeStream(1)
    const second = createFakeStream(2)
    const getUserMedia = vi.fn()
      .mockResolvedValueOnce(first.stream)
      .mockResolvedValueOnce(second.stream)

    const session = createMediaDeviceSession()
    const opened1 = await session.open({ video: true }, { provider: { isSecureContext: true, getUserMedia } })
    expect(opened1.ok).toBe(true)
    expect(session.active).toBe(true)
    expect(session.stream).toBe(first.stream)

    const opened2 = await session.open({ video: { facingMode: 'environment' } }, { provider: { isSecureContext: true, getUserMedia } })
    expect(opened2.ok).toBe(true)
    expect(first.stops[0]).toHaveBeenCalledOnce()
    expect(session.stream).toBe(second.stream)

    session.dispose()
    expect(session.active).toBe(false)
    expect(session.stream).toBeNull()
    for (const stop of second.stops) expect(stop).toHaveBeenCalledOnce()

    const afterDispose = await session.open({ video: true }, { provider: { isSecureContext: true, getUserMedia } })
    expect(afterDispose).toEqual({ ok: false, error: { reason: 'aborted' } })
  })

  it('keeps only the newest of two quick requests and stops the older stream when it arrives', async () => {
    const first = createFakeStream(1)
    const second = createFakeStream(1)
    const answers: ((stream: MediaStream) => void)[] = []
    const provider = { isSecureContext: true, getUserMedia: () => new Promise<MediaStream>(resolve => { answers.push(resolve) }) }
    const session = createMediaDeviceSession()
    const older = session.open({ video: true }, { provider })
    const newer = session.open({ video: true }, { provider })
    answers[1]!(second.stream)
    answers[0]!(first.stream)
    expect(await older).toEqual({ ok: false, error: { reason: 'aborted' } })
    expect((await newer).ok).toBe(true)
    expect(first.stops[0]).toHaveBeenCalledOnce()
    expect(second.stops[0]).not.toHaveBeenCalled()
    expect(session.stream).toBe(second.stream)
  })

  it('handles stopMediaStream safely even when a track throws', () => {
    const stop2 = vi.fn()
    const stream = {
      getTracks: () => [
        { stop() { throw new Error('already stopped') } },
        { stop: stop2 },
      ],
    } as unknown as MediaStream
    expect(() => stopMediaStream(stream)).not.toThrow()
    expect(() => stopMediaStream(null)).not.toThrow()
    expect(stop2).toHaveBeenCalledOnce()
  })

  it('attaches and detaches streams on media elements', () => {
    const { stream } = createFakeStream(1)
    const play = vi.fn(() => Promise.resolve())
    const pause = vi.fn()
    const video = { srcObject: null as MediaStream | null, play, pause } as unknown as HTMLVideoElement
    attachMediaStream(video, stream)
    expect(video.srcObject).toBe(stream)
    expect(play).toHaveBeenCalledOnce()
    attachMediaStream(video, null)
    expect(video.srcObject).toBeNull()
    expect(pause).toHaveBeenCalledOnce()
  })

  it('validates safe image and audio URLs and rejects scriptable schemes', () => {
    expect(safeFieldUrl('https://example.com/photo.png', 'image')).toBe('https://example.com/photo.png')
    expect(safeFieldUrl('blob:https://example.com/123', 'audio')).toBe('blob:https://example.com/123')
    expect(safeFieldUrl('/avatar-demo.svg', 'image')).toBe('/avatar-demo.svg')
    expect(safeFieldUrl('data:image/png;base64,AA==', 'image')).toBe('data:image/png;base64,AA==')
    expect(safeFieldUrl('data:audio/webm;base64,AA==', 'audio')).toBe('data:audio/webm;base64,AA==')

    expect(safeFieldUrl('javascript:alert(1)', 'image')).toBeUndefined()
    expect(safeFieldUrl('data:text/html,<script>alert(1)</script>', 'image')).toBeUndefined()
    expect(safeFieldUrl('data:image/png;base64,AA==', 'audio')).toBeUndefined()
    expect(safeFieldUrl('//evil.example/a.png', 'image')).toBeUndefined()
    expect(safeFieldUrl('photos/7.png?at=10:30', 'image')).toBe('photos/7.png?at=10:30')
    expect(safeFieldUrl(' JavaScript:alert(1)', 'image')).toBeUndefined()
    expect(safeFieldUrl('java\nscript:alert(1)', 'image')).toBeUndefined()
    expect(safeFieldUrl('file:///etc/passwd', 'image')).toBeUndefined()
    expect(safeFieldUrl('/\\evil.example/a.png', 'image')).toBeUndefined()
    expect(safeFieldUrl('', 'image')).toBeUndefined()
  })
})
