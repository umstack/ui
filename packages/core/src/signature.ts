/** Drawing box of every signature. Fixed units keep a signature identical on each screen it is shown on. */
export const signatureWidth = 480
export const signatureHeight = 160
const inkWidth = 3
const nameFont = 'Segoe Script, Snell Roundhand, cursive'

export type Signature =
  | { kind: 'empty' }
  /** SVG path data. */
  | { kind: 'drawn'; path: string }
  | { kind: 'typed'; name: string }

const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${signatureWidth}" height="${signatureHeight}" viewBox="0 0 ${signatureWidth} ${signatureHeight}">`
const inkStart = '<path d="'
const inkEnd = `" fill="none" stroke="currentColor" stroke-width="${inkWidth}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const nameEnd = '</text></svg>'
const pathData = /^M[MLQ\d. -]+$/
const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
// Not a table: bundlers keep one that is built at load, even in applications without signatures.
const characterOf = (entity: string) => Object.keys(entities).find(character => entities[character] === entity)!

/** Drops characters XML forbids. A name has no use for line breaks either. */
const cleanName = (name: string) => name.replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF]+/gu, ' ')

/** Size and baseline that keep a typed name inside the box. */
export function signatureNameLayout(name: string): { size: number; y: number } {
  const size = Math.min(56, Math.round(440 / (Math.max(1, [...name].length) * 0.6)))
  return { size, y: Math.round(signatureHeight / 2 + size * 0.3) }
}

/** Writes a signature as one self-contained SVG document, or an empty string. */
export function formatSignature(signature: Signature): string {
  if (signature.kind === 'drawn') return `${open}${inkStart}${signature.path}${inkEnd}`
  if (signature.kind === 'empty') return ''
  const name = cleanName(signature.name)
  if (!name.trim()) return ''
  const { size, y } = signatureNameLayout(name)
  const escaped = name.replace(/[&<>"]/g, character => entities[character]!)
  return `${open}<text x="${signatureWidth / 2}" y="${y}" text-anchor="middle" font-family="${nameFont}" font-size="${size}" fill="currentColor">${escaped}${nameEnd}`
}

/**
 * Reads a value written by the signature pad. Returns `undefined` for any other text, including other SVG,
 * so a stored value never brings foreign markup into the page. Works on a server without a DOM.
 */
export function parseSignature(value: string): Signature | undefined {
  if (!value.trim()) return { kind: 'empty' }
  if (value.startsWith(open + inkStart) && value.endsWith(inkEnd)) {
    const path = value.slice(open.length + inkStart.length, -inkEnd.length)
    return pathData.test(path) ? { kind: 'drawn', path } : undefined
  }
  if (!value.startsWith(`${open}<text `) || !value.endsWith(nameEnd)) return
  const escaped = value.slice(value.indexOf('>', open.length) + 1, -nameEnd.length)
  const signature: Signature = { kind: 'typed', name: escaped.replace(/&(?:amp|lt|gt|quot);/g, characterOf) }
  return formatSignature(signature) === value ? signature : undefined
}

export interface SignaturePngOptions {
  /** Image width in pixels. The height is a third of it. */
  width?: number
  /** Ink color. Defaults to black, whatever the page theme is. */
  color?: string
  /** Paper color. Transparent when omitted. */
  background?: string
}

/** Draws a signature value as a PNG in the browser. Resolves to `undefined` when there is nothing to draw. */
export async function signatureToPng(value: string, options: SignaturePngOptions = {}): Promise<Blob | undefined> {
  const signature = parseSignature(value)
  if (!signature || signature.kind === 'empty') return
  const { width = signatureWidth * 3, color = '#000', background } = options
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(width * signatureHeight / signatureWidth))
  const context = canvas.getContext('2d')
  if (!context) return
  if (background) {
    context.fillStyle = background
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const scale = canvas.width / signatureWidth
  context.scale(scale, scale)
  if (signature.kind === 'drawn') {
    context.strokeStyle = color
    context.lineWidth = inkWidth
    context.lineCap = context.lineJoin = 'round'
    context.stroke(new Path2D(signature.path))
  } else {
    const { size, y } = signatureNameLayout(signature.name)
    context.fillStyle = color
    context.font = `${size}px ${nameFont.split(', ').map(font => font === 'cursive' ? font : `"${font}"`).join(', ')}`
    context.textAlign = 'center'
    context.fillText(signature.name, signatureWidth / 2, y, signatureWidth - 20)
  }
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob ?? undefined), 'image/png'))
}

const round = (value: number) => Math.round(value * 10) / 10
const minStep = 1.5

/** Turns pointer positions into one smooth path: curves run between midpoints, so corners disappear. */
export class SignatureStroke {
  private curves: string
  private last: { x: number; y: number }
  private tail: string

  constructor(x: number, y: number) {
    this.last = { x: round(x), y: round(y) }
    this.curves = `M${this.last.x} ${this.last.y}`
    // A tap must leave a dot, and canvas drops lines without length.
    this.tail = `L${round(this.last.x + 0.1)} ${this.last.y}`
  }

  get path(): string { return this.curves + this.tail }

  /** Adds a position. Tiny steps are skipped, except for the `final` one. */
  add(x: number, y: number, final = false): void {
    const next = { x: round(x), y: round(y) }
    const distance = Math.hypot(next.x - this.last.x, next.y - this.last.y)
    if (distance === 0 || (distance < minStep && !final)) return
    const middle = `${round((this.last.x + next.x) / 2)} ${round((this.last.y + next.y) / 2)}`
    this.curves += `Q${this.last.x} ${this.last.y} ${middle}`
    this.last = next
    this.tail = `L${next.x} ${next.y}`
  }
}
