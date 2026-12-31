import { mediaFileStem, namedMediaFile } from './media-file.js'
import type { MediaFileSource } from './media-file.js'

export interface PictureSize { width: number; height: number }

/** `load`: the picture cannot be read. `blocked`: it is from another site that does not allow copies of it. */
export type MediaExportResult =
  | { ok: true; file: File }
  | { ok: false; reason: 'load' | 'blocked' }

export interface MediaExportOptions {
  /** `image/jpeg`, `image/png` or `image/webp`. Defaults to the type of the picture, or PNG. */
  type?: string
  /** 0 to 1, for JPEG and WebP. */
  quality?: number
  /** Longest side of the result in pixels. Larger pictures are made smaller. */
  maxDimension?: number
}

/** iOS browsers return an empty picture above this canvas size. */
const maxCanvasPixels = 16_777_216
const defaultQuality = 0.92

/** Scale (at most 1) that keeps a picture inside `maxDimension` and inside what every browser can draw. */
export function pictureScale(size: PictureSize, maxDimension?: number): number {
  const limit = maxDimension !== undefined && maxDimension > 0 ? maxDimension : Infinity
  return Math.min(1, limit / Math.max(size.width, size.height), Math.sqrt(maxCanvasPixels / (size.width * size.height)))
}

export function scaledSize(size: PictureSize, scale: number): PictureSize {
  // Rounded down: one pixel more could pass the limit. The small addition undoes floating point loss.
  const scaled = (side: number) => Math.max(1, Math.floor(side * scale + 1e-6))
  return { width: scaled(size.width), height: scaled(size.height) }
}

export function createPictureCanvas(size: PictureSize): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } | undefined {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  return context ? { canvas, context } : undefined
}

export function pictureOutputType(source: MediaFileSource, type?: string): string {
  if (type) return type
  const own = typeof source === 'string' ? /^data:(image\/[a-z]+)/i.exec(source)?.[1]?.toLowerCase() : source.type
  return own === 'image/jpeg' || own === 'image/webp' ? own : 'image/png'
}

/** Encodes at once. A form collects its data synchronously, so it cannot wait for `toBlob`. */
export function encodePictureNow(canvas: HTMLCanvasElement, source: MediaFileSource, options: MediaExportOptions = {}): MediaExportResult {
  const url = readCanvas(canvas, pictureOutputType(source, options.type), options.quality ?? defaultQuality)
  const match = /^data:([^;,]+);base64,(.+)$/.exec(url ?? '')
  if (!match) return { ok: false, reason: 'blocked' }
  const bytes = Uint8Array.from(atob(match[2]!), character => character.charCodeAt(0))
  // The type comes from the result: a browser that cannot write WebP answers with PNG.
  return { ok: true, file: namedMediaFile(new Blob([bytes], { type: match[1]! }), mediaFileStem(source, 'picture'), 'image/png') }
}

function readCanvas(canvas: HTMLCanvasElement, type: string, quality: number): string | undefined {
  try {
    return canvas.toDataURL(type, quality)
  } catch {
    // SecurityError: the canvas holds a picture from a site that does not allow copies.
    return undefined
  }
}

export function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality = defaultQuality): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality))
}

function loadImage(url: string, crossOrigin: boolean): Promise<HTMLImageElement | undefined> {
  return new Promise(resolve => {
    const image = new Image()
    if (crossOrigin) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image.naturalWidth && image.naturalHeight ? image : undefined)
    image.onerror = () => resolve(undefined)
    image.src = url
  })
}

/** Whether an address needs the other site's permission before its picture may be copied. */
export function needsCrossOrigin(source: MediaFileSource | undefined): boolean {
  return typeof source === 'string' && source !== '' && !/^(?:blob|data):/i.test(source)
}

/** Loads a picture and hands it to `use`. The object address lives only that long. */
export async function withPicture(
  source: MediaFileSource,
  use: (image: HTMLImageElement) => MediaExportResult | Promise<MediaExportResult>,
): Promise<MediaExportResult> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source)
  const remote = needsCrossOrigin(source)
  const image = await loadImage(url, remote)
  let result: MediaExportResult
  if (image) result = await use(image)
  else if (remote && await loadImage(url, false)) result = { ok: false, reason: 'blocked' }
  else result = { ok: false, reason: 'load' }
  if (typeof source !== 'string') URL.revokeObjectURL(url)
  return result
}

/**
 * Draws a photo again, at most `maxDimension` pixels on its longest side. The result is upright and has
 * none of the hidden data of the original, such as the place where the photo was taken.
 */
export function redrawPicture(source: Blob, options: MediaExportOptions = {}): Promise<MediaExportResult> {
  return withPicture(source, async image => {
    const natural = { width: image.naturalWidth, height: image.naturalHeight }
    const size = scaledSize(natural, pictureScale(natural, options.maxDimension))
    const target = createPictureCanvas(size)
    if (!target) return { ok: false, reason: 'load' }
    target.context.drawImage(image, 0, 0, size.width, size.height)
    const type = pictureOutputType(source, options.type)
    const blob = await encodeCanvas(target.canvas, type, options.quality)
    return blob ? { ok: true, file: namedMediaFile(blob, mediaFileStem(source, 'picture'), type) } : { ok: false, reason: 'load' }
  })
}
