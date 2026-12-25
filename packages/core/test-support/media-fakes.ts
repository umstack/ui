import { vi } from 'vitest'
import type { MediaDeviceProvider } from '../src/media-device.js'

/**
 * Stand-ins for what jsdom does not have: loading pictures, a canvas, object addresses, `formdata` events
 * and camera or microphone streams. Nothing here opens a real device.
 */

/** A small picture. Every pixel has a name, so a test can say which part of it was saved. */
export interface FakePicture {
  width: number
  height: number
  pixel(x: number, y: number): string
}

/** A drawing read back from a file that the fake canvas wrote. */
export interface FakeDrawing {
  width: number
  height: number
  /** Rows of pixel names, only for small pictures. */
  pixels: string[] | undefined
  /** Lines, boxes and texts drawn over the picture. */
  marks: string[]
}

/** Pixel names are the column letter and the row number: `a1 b1` in the first row, `a2 b2` in the second. */
export function namedPicture(width: number, height: number): FakePicture {
  return { width, height, pixel: (x, y) => `${String.fromCharCode(97 + x)}${y + 1}` }
}

const filePictures = new WeakMap<Blob, FakePicture>()

/** A picture file. Without `picture` it is a file that is not really a picture. */
export function pictureFile(name: string, picture?: FakePicture, type = 'image/png'): File {
  const file = new File([`bytes of ${name}`], name, { type })
  if (picture) filePictures.set(file, picture)
  return file
}

type Matrix = [number, number, number, number, number, number]
const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
]

function unmap(m: Matrix, x: number, y: number): [number, number] {
  const determinant = m[0] * m[3] - m[1] * m[2]
  const dx = x - m[4]
  const dy = y - m[5]
  return [(m[3] * dx - m[2] * dy) / determinant, (m[0] * dy - m[1] * dx) / determinant]
}

class FakePath2D {
  constructor(readonly path: string) {}
}

class FakeContext {
  tainted = false
  readonly marks: string[] = []
  lineWidth = 1
  strokeStyle = ''
  fillStyle = ''
  font = ''
  private matrix: Matrix = [1, 0, 0, 1, 0, 0]
  private drawn: { matrix: Matrix; picture: FakePicture; x: number; y: number; width: number; height: number } | undefined

  constructor(private readonly pictureOf: (source: unknown) => { picture: FakePicture; tainted: boolean }) {}

  scale(x: number, y: number) { this.matrix = multiply(this.matrix, [x, 0, 0, y, 0, 0]) }
  translate(x: number, y: number) { this.matrix = multiply(this.matrix, [1, 0, 0, 1, x, y]) }
  rotate(angle: number) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    this.matrix = multiply(this.matrix, [cos, sin, -sin, cos, 0, 0])
  }
  drawImage(source: unknown, x: number, y: number, width: number, height: number) {
    const { picture, tainted } = this.pictureOf(source)
    this.tainted ||= tainted
    this.drawn = { matrix: this.matrix, picture, x, y, width, height }
  }
  stroke(path: FakePath2D) { this.marks.push(`stroke ${path.path} ${String(this.strokeStyle)} ${this.lineWidth}`) }
  fill(path: FakePath2D) { this.marks.push(`fill ${path.path} ${String(this.fillStyle)}`) }
  strokeRect(x: number, y: number, width: number, height: number) {
    this.marks.push(`rect ${x} ${y} ${width} ${height} ${String(this.strokeStyle)} ${this.lineWidth}`)
  }
  fillText(text: string, x: number, y: number) { this.marks.push(`text ${text} ${x} ${y} ${String(this.fillStyle)}`) }

  read(size: { width: number; height: number }): FakeDrawing {
    return { width: size.width, height: size.height, pixels: size.width * size.height <= 400 ? this.sample(size) : undefined, marks: this.marks }
  }

  private sample({ width, height }: { width: number; height: number }): string[] {
    const { drawn } = this
    return Array.from({ length: height }, (_row, row) => Array.from({ length: width }, (_column, column) => {
      if (!drawn) return '--'
      const [x, y] = unmap(drawn.matrix, column + 0.5, row + 0.5)
      const px = Math.floor((x - drawn.x) / drawn.width * drawn.picture.width)
      const py = Math.floor((y - drawn.y) / drawn.height * drawn.picture.height)
      const inside = px >= 0 && py >= 0 && px < drawn.picture.width && py < drawn.picture.height
      return inside ? drawn.picture.pixel(px, py) : '--'
    }).join(' '))
  }
}

export interface MediaFakes {
  /** Registers a picture at a web address. `open: false` is a site that does not allow copies. */
  publish(url: string, picture: FakePicture, options?: { open?: boolean }): void
  /** Loads every picture element whose address changed, and fires its `load` or `error`. */
  loadPictures(): void
  /** Object addresses that were made and not revoked yet. */
  liveUrls(): string[]
  /** Size of the camera picture. The camera has none at first, like a real one. */
  setVideoSize(width: number, height: number): void
  restore(): void
}

function replace(target: object, key: string, descriptor: PropertyDescriptor): () => void {
  const previous = Object.getOwnPropertyDescriptor(target, key)
  Object.defineProperty(target, key, { configurable: true, ...descriptor })
  return () => {
    if (previous) Object.defineProperty(target, key, previous)
    else Reflect.deleteProperty(target, key)
  }
}

export function installMediaFakes(): MediaFakes {
  const undo: (() => void)[] = []
  const swap = (target: object, key: string, descriptor: PropertyDescriptor) => { undo.push(replace(target, key, descriptor)) }

  const blobs = new Map<string, Blob>()
  let nextUrl = 0
  swap(URL, 'createObjectURL', { writable: true, value: (blob: Blob) => {
    const url = `blob:fake/${++nextUrl}`
    blobs.set(url, blob)
    return url
  } })
  swap(URL, 'revokeObjectURL', { writable: true, value: (url: string) => { blobs.delete(url) } })

  const published = new Map<string, { picture: FakePicture; open: boolean }>()
  const loaded = new WeakMap<HTMLImageElement, { key: string; picture: FakePicture | undefined; tainted: boolean }>()
  const keyOf = (image: HTMLImageElement) => `${image.getAttribute('crossorigin') ?? '-'} ${image.getAttribute('src') ?? ''}`
  const load = (image: HTMLImageElement) => {
    const src = image.getAttribute('src') ?? ''
    const key = keyOf(image)
    if (loaded.get(image)?.key === key) return
    if (!src) {
      loaded.delete(image)
      return
    }
    const blob = blobs.get(src)
    const web = published.get(src)
    const refused = web && !web.open && image.hasAttribute('crossorigin')
    const picture = blob ? filePictures.get(blob) : refused ? undefined : web?.picture
    loaded.set(image, { key, picture, tainted: !!web && !image.hasAttribute('crossorigin') && !src.startsWith('data:') })
    image.dispatchEvent(new Event(picture ? 'load' : 'error'))
  }
  const current = (image: HTMLImageElement) => {
    const entry = loaded.get(image)
    return entry?.key === keyOf(image) ? entry : undefined
  }
  const images = HTMLImageElement.prototype
  swap(images, 'naturalWidth', { get(this: HTMLImageElement) { return current(this)?.picture?.width ?? 0 } })
  swap(images, 'naturalHeight', { get(this: HTMLImageElement) { return current(this)?.picture?.height ?? 0 } })
  swap(images, 'complete', { get(this: HTMLImageElement) { return !this.getAttribute('src') || current(this) !== undefined } })
  // Pictures that never enter the page load by themselves.
  swap(globalThis, 'Image', { writable: true, value: function FakeImage() {
    const image = document.createElement('img')
    Object.defineProperty(image, 'src', { set(url: string) {
      image.setAttribute('src', url)
      queueMicrotask(() => load(image))
    } })
    return image
  } })

  const video = { width: 0, height: 0 }
  swap(HTMLVideoElement.prototype, 'videoWidth', { get: () => video.width })
  swap(HTMLVideoElement.prototype, 'videoHeight', { get: () => video.height })
  swap(HTMLMediaElement.prototype, 'play', { writable: true, value: () => Promise.resolve() })
  swap(HTMLMediaElement.prototype, 'pause', { writable: true, value: () => {} })
  const streams = new WeakMap<HTMLMediaElement, MediaStream | null>()
  swap(HTMLMediaElement.prototype, 'srcObject', {
    get(this: HTMLMediaElement) { return streams.get(this) ?? null },
    set(this: HTMLMediaElement, stream: MediaStream | null) { streams.set(this, stream) },
  })

  const contexts = new WeakMap<HTMLCanvasElement, FakeContext>()
  const contextOf = (canvas: HTMLCanvasElement) => {
    let context = contexts.get(canvas)
    if (!context) {
      context = new FakeContext(source => {
        if (source instanceof HTMLVideoElement) return { picture: namedPicture(video.width, video.height), tainted: false }
        const entry = loaded.get(source as HTMLImageElement)
        if (!entry?.picture) throw new Error('A test drew a picture that is not loaded.')
        return { picture: entry.picture, tainted: entry.tainted }
      })
      contexts.set(canvas, context)
    }
    return context
  }
  const encode = (canvas: HTMLCanvasElement) => {
    const context = contextOf(canvas)
    if (context.tainted) throw new DOMException('Tainted canvases may not be exported.', 'SecurityError')
    return JSON.stringify(context.read(canvas))
  }
  swap(globalThis, 'Path2D', { writable: true, value: FakePath2D })
  swap(HTMLCanvasElement.prototype, 'getContext', { writable: true, value(this: HTMLCanvasElement) { return contextOf(this) } })
  swap(HTMLCanvasElement.prototype, 'toDataURL', {
    writable: true,
    value(this: HTMLCanvasElement, type = 'image/png') { return `data:${type};base64,${btoa(unescape(encodeURIComponent(encode(this))))}` },
  })
  swap(HTMLCanvasElement.prototype, 'toBlob', {
    writable: true,
    value(this: HTMLCanvasElement, done: (blob: Blob | null) => void, type = 'image/png') {
      const blob = new Blob([encode(this)], { type })
      queueMicrotask(() => done(blob))
    },
  })

  return {
    publish: (url, picture, { open = true } = {}) => { published.set(url, { picture, open }) },
    loadPictures: () => { for (const image of document.images) load(image) },
    liveUrls: () => [...blobs.keys()],
    setVideoSize: (width, height) => { Object.assign(video, { width, height }) },
    restore: () => { for (const step of undo.reverse()) step() },
  }
}

export function readText(blob: Blob): Promise<string> {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.readAsText(blob)
  })
}

/** Reads a file that the fake canvas wrote. */
export async function readDrawing(file: unknown): Promise<FakeDrawing> {
  if (!(file instanceof Blob)) throw new Error('Expected a picture file.')
  return JSON.parse(await readText(file)) as FakeDrawing
}

/** What a browser would send. jsdom collects native controls but does not fire `formdata`. */
export function browserFormData(form: HTMLFormElement, submitter?: HTMLElement | null): FormData {
  const formData = submitter ? new FormData(form, submitter) : new FormData(form)
  form.dispatchEvent(Object.assign(new Event('formdata', { bubbles: true }), { formData }))
  return formData
}

export function submittedValue(form: HTMLFormElement, name: string): FormDataEntryValue | null {
  const values = browserFormData(form).getAll(name)
  if (values.length > 1) throw new Error(`The field sent ${values.length} values.`)
  return values[0] ?? null
}

/** Chooses files the way the browser's picker does. */
export function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, 'files', { configurable: true, value: [file] })
  input.dispatchEvent(new Event('change', { bubbles: true }))
  Reflect.deleteProperty(input, 'files')
}

export interface FakeStream {
  stream: MediaStream
  stop: ReturnType<typeof vi.fn>
  live(): boolean
  /** The device was unplugged or the permission was taken back. */
  end(): void
}

export function createFakeStream(): FakeStream {
  let live = true
  const stop = vi.fn(() => { live = false })
  const track = Object.assign(new EventTarget(), { stop })
  return {
    stream: { getTracks: () => [track] } as unknown as MediaStream,
    stop,
    live: () => live,
    end: () => {
      live = false
      track.dispatchEvent(new Event('ended'))
    },
  }
}

export interface FakeDevice {
  provider: MediaDeviceProvider
  getUserMedia: ReturnType<typeof vi.fn<(constraints: MediaStreamConstraints) => Promise<MediaStream>>>
  /** Every stream that was given out. */
  streams: FakeStream[]
  liveCount(): number
}

/** A camera or microphone that the person always allows. */
export function createFakeDevice(): FakeDevice {
  const streams: FakeStream[] = []
  const getUserMedia = vi.fn(async (_constraints: MediaStreamConstraints) => {
    const next = createFakeStream()
    streams.push(next)
    return next.stream
  })
  return { provider: { isSecureContext: true, getUserMedia }, getUserMedia, streams, liveCount: () => streams.filter(entry => entry.live()).length }
}

/** A device whose permission prompt stays open until the test answers it. */
export function createPendingDevice() {
  const answers: { allow(): FakeStream; deny(name: string): void }[] = []
  const getUserMedia = vi.fn((_constraints: MediaStreamConstraints) => new Promise<MediaStream>((resolve, reject) => {
    answers.push({
      allow: () => {
        const next = createFakeStream()
        resolve(next.stream)
        return next
      },
      deny: name => reject(new DOMException('refused', name)),
    })
  }))
  return { provider: { isSecureContext: true, getUserMedia } satisfies MediaDeviceProvider, getUserMedia, answers }
}

export function refusingDevice(name: string): MediaDeviceProvider {
  return { isSecureContext: true, getUserMedia: () => Promise.reject(new DOMException('refused', name)) }
}

export function leavePage(): void {
  window.dispatchEvent(new Event('pagehide'))
}

/** Another tab is in front. Returns a function that brings this one back. */
export function hidePage(): () => void {
  const restore = replace(document, 'visibilityState', { get: () => 'hidden' })
  document.dispatchEvent(new Event('visibilitychange'))
  return () => {
    restore()
    document.dispatchEvent(new Event('visibilitychange'))
  }
}
