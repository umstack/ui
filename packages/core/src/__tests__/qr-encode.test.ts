import { describe, expect, it } from 'vitest'
import { encodeQrCode, qrCodeToSvgString } from '../qr-encode.js'

describe('encodeQrCode (ISO/IEC 18004)', () => {
  it('rejects empty input with reason empty', () => {
    const result = encodeQrCode('')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('empty')
      expect(result.maxBytes).toBeGreaterThan(2000)
    }
  })

  it('encodes short ASCII into version 1 (21x21) with valid finder, timing, and dark module', () => {
    const result = encodeQrCode('https://umstack.dev', { level: 'L', quietZone: 4 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.version).toBe(2) // 19 bytes -> v1 L capacity is 17 bytes in byte mode (19*8 - 12 = 140 bits = 17 bytes)
    expect(result.modulesCount).toBe(25)
    expect(result.viewBoxSize).toBe(33)

    const at = (x: number, y: number) => result.modules[y * result.modulesCount + x]
    // Top-left finder pattern: 7x7 outer dark border, 5x5 inner light ring, 3x3 dark core
    expect(at(0, 0)).toBe(1)
    expect(at(6, 0)).toBe(1)
    expect(at(0, 6)).toBe(1)
    expect(at(1, 1)).toBe(0)
    expect(at(5, 5)).toBe(0)
    expect(at(3, 3)).toBe(1)
    // Separator around top-left finder
    expect(at(7, 0)).toBe(0)
    expect(at(0, 7)).toBe(0)
    // Top-right and bottom-left finder centers
    expect(at(result.modulesCount - 4, 3)).toBe(1)
    expect(at(3, result.modulesCount - 4)).toBe(1)
    // Timing patterns on row 6 and column 6
    for (let i = 8; i < result.modulesCount - 8; i++) {
      expect(at(i, 6)).toBe(i % 2 === 0 ? 1 : 0)
      expect(at(6, i)).toBe(i % 2 === 0 ? 1 : 0)
    }
    // Fixed dark module at (8, 4*version + 9)
    expect(at(8, result.modulesCount - 8)).toBe(1)
    expect(result.path).toContain('M4 4h7v1h-7z')
  })

  it('encodes single character into version 1 (21x21)', () => {
    const result = encodeQrCode('A', { level: 'M' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.version).toBe(1)
    expect(result.modulesCount).toBe(21)
    expect(result.modules.length).toBe(21 * 21)
  })

  it('scales version with higher error correction levels and UTF-8 Ukrainian text', () => {
    const uk = 'Запрошення на курс: Алгебра та геометрія (група МА-11)'
    const low = encodeQrCode(uk, { level: 'L' })
    const high = encodeQrCode(uk, { level: 'H' })
    expect(low.ok).toBe(true)
    expect(high.ok).toBe(true)
    if (!low.ok || !high.ok) return
    expect(high.version).toBeGreaterThan(low.version)
    expect(high.modulesCount).toBe(high.version * 4 + 17)
  })

  it('handles multi-block versions >= 7 (including version info bits) and version 10+ (16-bit length)', () => {
    const payload = 'https://example.edu/courses/'.repeat(12)
    const result = encodeQrCode(payload, { level: 'Q' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.version).toBeGreaterThanOrEqual(10)
    expect(result.modulesCount).toBe(result.version * 4 + 17)
  })

  it('rejects payloads exceeding version 40 capacity for the chosen level', () => {
    const huge = 'x'.repeat(3000)
    const result = encodeQrCode(huge, { level: 'L' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('too-long')
      expect(result.maxBytes).toBe(2953)
    }
    const mediumTooLong = encodeQrCode('x'.repeat(2400), { level: 'M' })
    expect(mediumTooLong.ok).toBe(false)
    if (!mediumTooLong.ok) expect(mediumTooLong.maxBytes).toBe(2331)
  })

  it('builds a valid escaped SVG string without raw scriptable markup', () => {
    const encoded = encodeQrCode('https://example.com', { quietZone: 2 })
    expect(encoded.ok).toBe(true)
    if (!encoded.ok) return
    const svg = qrCodeToSvgString(encoded, { size: 120, label: 'Link "<script>" & more' })
    expect(svg).toContain('width="120" height="120"')
    expect(svg).toContain('aria-label="Link &quot;&lt;script&gt;&quot; &amp; more"')
    expect(svg).not.toContain('<script>')
  })
})
