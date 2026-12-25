import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatSignature, parseSignature, SignatureStroke, signatureToPng } from '../signature.js'

const drawn = formatSignature({ kind: 'drawn', path: 'M1 2L3 4' })

describe('signature value', () => {
  it('round-trips drawings and typed names, and escapes markup in a name', () => {
    expect(parseSignature(drawn)).toEqual({ kind: 'drawn', path: 'M1 2L3 4' })
    const name = `Олена <b>"O'Neil"</b> &amp;`
    const typed = formatSignature({ kind: 'typed', name })
    expect(typed).not.toContain('<b>')
    expect(parseSignature(typed)).toEqual({ kind: 'typed', name })
    const parsed = new DOMParser().parseFromString(typed, 'image/svg+xml')
    expect([parsed.documentElement.localName, parsed.querySelector('text')?.textContent]).toEqual(['svg', name])
    expect(formatSignature({ kind: 'typed', name: '  ' })).toBe('')
    expect(parseSignature(formatSignature({ kind: 'typed', name: 'A\u0000B\ud800' }))).toEqual({ kind: 'typed', name: 'A B ' })
  })

  it('refuses text it did not write, so a stored value cannot bring markup into the page', () => {
    for (const value of [
      'Olena',
      '<svg onload="alert(1)"></svg>',
      drawn.replace('M1 2L3 4', 'M1 2" onload="alert(1)'),
      drawn.replace('</svg>', '<script/></svg>'),
      formatSignature({ kind: 'typed', name: 'A' }).replace('>A<', '><script/><'),
      formatSignature({ kind: 'typed', name: 'A' }).replace('<text ', '<text onclick="alert(1)" '),
    ]) expect(parseSignature(value)).toBeUndefined()
    expect(parseSignature(' ')).toEqual({ kind: 'empty' })
  })

  it('shrinks a long name to fit the box', () => {
    const size = (name: string) => Number(/font-size="(\d+)"/.exec(formatSignature({ kind: 'typed', name }))![1])
    expect(size('Olena')).toBe(56)
    expect(size('Олександра-Вікторія Нечуй-Левицька')).toBeLessThan(25)
  })
})

describe('SignatureStroke', () => {
  it('leaves a dot for a tap and curves through midpoints for a line', () => {
    const stroke = new SignatureStroke(10, 10)
    expect(stroke.path).toBe('M10 10L10.1 10')
    stroke.add(20, 10)
    stroke.add(20.4, 10.4)
    stroke.add(20, 20.04)
    expect(stroke.path).toBe('M10 10Q10 10 15 10Q20 10 20 15L20 20')
    stroke.add(20.5, 20)
    expect(stroke.path).toMatch(/L20 20$/)
    stroke.add(20.5, 20, true)
    expect(stroke.path).toMatch(/L20\.5 20$/)
  })
})

describe('signatureToPng', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function stubCanvas() {
    const context = { fillRect: vi.fn(), scale: vi.fn(), stroke: vi.fn(), fillText: vi.fn(), strokeStyle: '', fillStyle: '' }
    const blob = new Blob(['png'], { type: 'image/png' })
    let size: number[] = []
    vi.stubGlobal('Path2D', class { constructor(readonly path: string) {} })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D & ImageBitmapRenderingContext & WebGLRenderingContext)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, done) {
      size = [this.width, this.height]
      done(blob)
    })
    return { context, blob, size: () => size }
  }

  it('draws at the requested width with black ink on transparent paper by default', async () => {
    const { context, blob, size } = stubCanvas()
    expect(await signatureToPng(drawn, { width: 960 })).toBe(blob)
    expect(size()).toEqual([960, 320])
    expect(context.scale).toHaveBeenCalledWith(2, 2)
    expect(context.stroke).toHaveBeenCalledWith({ path: 'M1 2L3 4' })
    expect([context.strokeStyle, context.fillRect.mock.calls.length]).toEqual(['#000', 0])
  })

  it('writes a typed name with the chosen ink and paper, and nothing for an empty or foreign value', async () => {
    const { context } = stubCanvas()
    await signatureToPng(formatSignature({ kind: 'typed', name: 'Olena' }), { color: 'navy', background: 'white' })
    expect(context.fillText.mock.calls[0]![0]).toBe('Olena')
    expect([context.fillStyle, context.fillRect.mock.calls.length]).toEqual(['navy', 1])
    expect([await signatureToPng(''), await signatureToPng('<svg/>')]).toEqual([undefined, undefined])
  })
})
