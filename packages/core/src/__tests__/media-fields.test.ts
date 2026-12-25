import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createFakeStream,
  installMediaFakes,
  namedPicture,
  pictureFile,
  readDrawing,
  readText,
} from '../../test-support/media-fakes.js'
import type { MediaFakes } from '../../test-support/media-fakes.js'
import { CameraCaptureState } from '../camera-capture.js'
import {
  annotationsToFile,
  annotationTextLines,
  ImageAnnotatorState,
  normalizeImageAnnotations,
} from '../image-annotator.js'
import type { ImageAnnotationDocument } from '../image-annotator.js'
import { clampCrop, cropImageToFile, cropPixels, flipCrop, normalizeImageCrop, rotateCrop } from '../image-cropper.js'
import type { ImageCropValue } from '../image-cropper.js'
import { redrawPicture } from '../media-canvas.js'
import { createBrowserVoiceRecorder, formatRecordingDuration } from '../voice-recorder.js'

let fakes: MediaFakes
beforeEach(() => { fakes = installMediaFakes() })
afterEach(() => {
  fakes.restore()
  vi.unstubAllGlobals()
})

const crop = (part: Partial<ImageCropValue> = {}): ImageCropValue =>
  ({ source: '/a.png', x: 0, y: 0, width: 1, height: 1, rotation: 0, flipX: false, ...part })

describe('crop rules', () => {
  it('keeps the frame on whole pixels inside the picture and the shape exact', () => {
    const size = { width: 1000, height: 600 }
    const square = clampCrop({ source: '/a.png' }, { aspectRatio: 1, size })
    expect(cropPixels(square, size)).toEqual({ x: 200, y: 0, width: 600, height: 600 })
    const wide = clampCrop({ source: '/a.png', x: 0.95, y: 0.95, width: 0.5, height: 0.5 }, { aspectRatio: 16 / 9, size })
    expect(cropPixels(wide, size)).toEqual({ x: 500, y: 319, width: 500, height: 281 })
    const tiny = clampCrop({ source: '/a.png', x: Number.NaN, width: -3, height: 0 }, { size: { width: 3, height: 3 } })
    expect(cropPixels(tiny, { width: 3, height: 3 })).toEqual({ x: 1, y: 1, width: 1, height: 1 })
  })

  it('comes back to the same crop after four quarter turns and after two flips', () => {
    for (const flipX of [false, true]) {
      const start = crop({ x: 0.25, y: 0.5, width: 0.5, height: 0.25, flipX })
      let turned = start
      for (let turn = 0; turn < 4; turn++) turned = rotateCrop(turned, 90)
      expect(turned).toEqual(start)
      expect(rotateCrop(rotateCrop(start, 90), -90)).toEqual(start)
      expect(flipCrop(flipCrop(start))).toEqual(start)
    }
  })

  it('reads stored crops and refuses unsafe or broken ones', () => {
    expect(normalizeImageCrop({ source: ' /a.png ', x: 2, width: 0.5, rotation: 91 })).toEqual(crop({ x: 0.5, width: 0.5, rotation: 90 }))
    for (const bad of [null, 'text', {}, { source: 7 }, { source: 'javascript:alert(1)' }, { source: 'data:text/html,x' }]) {
      expect(normalizeImageCrop(bad)).toBeNull()
    }
  })
})

describe('picture export', () => {
  it('makes the same crop without a form and frees the address of the file', async () => {
    const source = pictureFile('team.png', namedPicture(4, 2))
    const result = await cropImageToFile(crop({ source, x: 0.25, width: 0.5, rotation: 180 }), { type: 'image/jpeg' })
    if (!result.ok) throw new Error(result.reason)
    expect([result.file.name, result.file.type]).toEqual(['team.jpg', 'image/jpeg'])
    expect((await readDrawing(result.file)).pixels).toEqual(['c2 b2', 'c1 b1'])
    expect(fakes.liveUrls()).toEqual([])
  })

  it('tells a picture that forbids copies from one that cannot be read', async () => {
    fakes.publish('https://other.example/a.png', namedPicture(4, 2), { open: false })
    const doc: ImageAnnotationDocument = { source: 'https://other.example/a.png', width: 1000, height: 500, items: [] }
    expect(await cropImageToFile(crop({ source: 'https://other.example/a.png' }))).toEqual({ ok: false, reason: 'blocked' })
    expect(await annotationsToFile(doc)).toEqual({ ok: false, reason: 'blocked' })
    expect(await annotationsToFile({ ...doc, source: pictureFile('broken.png') })).toEqual({ ok: false, reason: 'load' })
    expect(fakes.liveUrls()).toEqual([])
  })

  it('redraws a photo, which leaves its hidden data behind', async () => {
    const result = await redrawPicture(pictureFile('beach.jpg', namedPicture(400, 200), 'image/jpeg'), { maxDimension: 20 })
    if (!result.ok) throw new Error(result.reason)
    expect(await readDrawing(result.file)).toMatchObject({ width: 20, height: 10 })
    expect(await readText(result.file)).not.toContain('bytes of beach.jpg')
  })
})

describe('annotation rules', () => {
  const stored = (items: unknown[]) => normalizeImageAnnotations({ source: '/a.png', width: 1000, height: 500, items })
  const text = (value: string, x = 0, y = 100) => ({ id: 't', kind: 'text' as const, x, y, text: value, color: '#000', fontSize: 28 })

  it('drops unsafe parts of stored marks and gives every mark its own id', () => {
    const clean = stored([
      { id: 'a', kind: 'path', path: 'M0 0L10 10', color: 'url(#x)', strokeWidth: 900 },
      { id: 'b', kind: 'path', path: 'M0 0"/><script>', color: '#fff', strokeWidth: 4 },
      { id: 'a', kind: 'rect', x: 900, y: 0, width: 500, height: 10, color: '#ffffff', strokeWidth: 2 },
      { id: 'c', kind: 'iframe' },
      null,
      text('   '),
    ])!
    expect(clean.items).toEqual([
      { id: 'a', kind: 'path', path: 'M0 0L10 10', color: '#e11d48', strokeWidth: 24 },
      { id: 'item-2', kind: 'rect', x: 900, y: 0, width: 100, height: 10, color: '#ffffff', strokeWidth: 2 },
    ])
    expect(normalizeImageAnnotations({ source: 'javascript:alert(1)', width: 1, height: 1, items: [] })).toBeNull()
    expect(normalizeImageAnnotations({ source: '/a.png', width: 0, height: 1, items: [] })).toBeNull()
  })

  it('wraps long notes inside the picture without losing a letter', () => {
    const size = { width: 300, height: 200 }
    const note = 'Довгий підпис про тріщину на лівій стійці Надзвичайнодовгеслововодинрядок'
    const lines = annotationTextLines(text(note, 100, 190), size)
    expect(lines.map(line => line.text).join('').replaceAll(' ', '')).toBe(note.replaceAll(' ', ''))
    expect(Math.max(...lines.map(line => line.text.length)) * 28 * 0.58).toBeLessThanOrEqual(200)
    expect(new Set(lines.map(line => line.x))).toEqual(new Set([100]))
    // Moved up, so that a short note at the bottom edge stays visible as a whole.
    const [first, second] = annotationTextLines(text('один два три чотири', 100, 199), size)
    expect(first!.y).toBeLessThan(second!.y)
    expect(second!.y).toBeLessThanOrEqual(200)
  })

  it('stops at 200 marks and says so', () => {
    const items = Array.from({ length: 200 }, (_, index) => ({ ...text('x'), id: `n${index}` }))
    const state = new ImageAnnotatorState('ann', { defaultValue: { source: '/a.png', width: 1000, height: 500, items } })
    state.imageLoaded({ width: 1000, height: 500 })
    expect(state.addTextNote('one more')).toBeUndefined()
    expect(state.view.status).toBe('No more marks can be added.')
  })

  it('starts a new history when the owner sets another value', () => {
    const doc = (value: string): ImageAnnotationDocument => ({ source: '/a.png', width: 1000, height: 500, items: [text(value)] })
    const state = new ImageAnnotatorState('ann', { value: doc('one') })
    state.imageLoaded({ width: 1000, height: 500 })
    const requested = state.addTextNote('two')!
    state.sync({ value: requested })
    expect(state.view.canUndo).toBe(true)
    state.sync({ value: doc('from the server') })
    expect(state.view.canUndo).toBe(false)
  })
})

describe('files on a server', () => {
  it('creates no object address before the field is connected', () => {
    const state = new CameraCaptureState('cam', { defaultValue: pictureFile('a.png') })
    expect([state.view.src, state.view.hasPhoto]).toEqual(['', true])
    expect(fakes.liveUrls()).toEqual([])
  })
})

describe('browser voice recorder', () => {
  class FakeMediaRecorder extends EventTarget {
    static isTypeSupported = (type: string) => type === 'audio/mp4'
    static last: FakeMediaRecorder
    state = 'inactive'
    readonly mimeType: string
    constructor(_stream: MediaStream, options: { mimeType?: string }) {
      super()
      this.mimeType = options.mimeType ?? 'audio/webm;codecs=opus'
      FakeMediaRecorder.last = this
    }
    start() { this.state = 'recording' }
    pause() { this.state = 'paused' }
    resume() { this.state = 'recording' }
    stop() { this.state = 'inactive' }
    finish(...texts: string[]) {
      this.state = 'inactive'
      for (const text of texts) this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob([text]) }))
      this.dispatchEvent(new Event('stop'))
    }
  }

  it('asks only for a type the browser can write and keeps the type it really used', async () => {
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
    const { stream } = createFakeStream()
    const plain = createBrowserVoiceRecorder(stream, 'audio/ogg')!
    plain.start()
    const first = plain.stop()
    FakeMediaRecorder.last.finish('a', 'b')
    expect([(await first)!.type, await readText((await first)!)]).toEqual(['audio/webm;codecs=opus', 'ab'])

    createBrowserVoiceRecorder(stream, 'audio/mp4')
    expect(FakeMediaRecorder.last.mimeType).toBe('audio/mp4')
  })

  it('keeps the sound when the recorder stopped by itself before anyone asked', async () => {
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
    const engine = createBrowserVoiceRecorder(createFakeStream().stream)!
    engine.start()
    FakeMediaRecorder.last.finish('kept')
    expect(await readText((await engine.stop())!)).toBe('kept')

    const silent = createBrowserVoiceRecorder(createFakeStream().stream)!
    silent.start()
    FakeMediaRecorder.last.finish()
    expect(await silent.stop()).toBeNull()
  })

  it('returns null where recording does not exist', () => {
    vi.stubGlobal('MediaRecorder', undefined)
    expect(createBrowserVoiceRecorder(createFakeStream().stream)).toBeNull()
  })

  it('formats durations', () => {
    expect([0, 65, -5, Number.NaN, 3661].map(formatRecordingDuration)).toEqual(['00:00', '01:05', '00:00', '00:00', '61:01'])
  })
})
