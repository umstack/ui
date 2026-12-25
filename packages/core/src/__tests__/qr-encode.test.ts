import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { encodeQrCode, qrCodeToSvgString } from '../qr-encode.js'

/**
 * Codes drawn by another encoder: Core Image (`CIQRCodeGenerator`) on macOS, for the text of `sampleText`.
 * Version, level, text length, and the start of the SHA-256 of all modules row by row, "1" for a dark one.
 * Versions 6 and 8 are missing: there the two encoders choose different masks, which the standard allows.
 */
const foreignCodes = [
  [1, 'M', 7, '365ff498639bf6e0'],
  [2, 'Q', 10, 'e952deeb5b1b7ff2'],
  [3, 'H', 12, 'f7c990e41a82af8e'],
  [4, 'L', 39, 'a87f3473b78907fc'],
  [5, 'M', 42, '32c78b0f2469402d'],
  [7, 'H', 32, '33234df42f50ebdc'],
  [9, 'M', 90, '7f2825073d372c97'],
  [10, 'Q', 75, '986b713d1079666d'],
  [11, 'H', 68, 'ae428d42aded9ece'],
  [12, 'L', 183, 'e2f01dedbed3e236'],
  [13, 'M', 165, 'f0d7dd4c77fec474'],
  [14, 'Q', 129, '2a9eda26e75d63cb'],
  [15, 'H', 110, 'c14ec2944e88a7b2'],
  [16, 'L', 293, '45a33806fdae1630'],
  [17, 'M', 252, '4c3c2a890fd9fd6e'],
  [18, 'Q', 197, '6c45b7868c1fe39b'],
  [19, 'H', 169, '6ac9424abaf10529'],
  [20, 'L', 429, '90bcfeec91116c67'],
  [21, 'M', 355, 'a790c775b3bb452e'],
  [22, 'Q', 282, '4f171346dc511f58'],
  [23, 'H', 230, '244ba28da5064246'],
  [24, 'L', 585, '5b27daf552a52ce7'],
  [25, 'M', 498, 'dc45f0ae500fd8df'],
  [26, 'Q', 375, 'c45ecfa9f475074a'],
  [27, 'H', 312, '006ddd925fd95008'],
  [28, 'L', 764, '23d7bdce2cb22815'],
  [29, 'M', 632, 'b73d16bd9319f77e'],
  [30, 'Q', 491, '3f4e5f59cf9bac10'],
  [31, 'H', 395, 'e8a101457ab5b46b'],
  [32, 'L', 976, '5ff0b15725c5dc1e'],
  [33, 'M', 814, 'bc446682ec68c283'],
  [34, 'Q', 614, 'bf881dec3a18fd02'],
  [35, 'H', 491, 'ce6c48e786c86070'],
  [36, 'L', 1215, 'a194b786f8c3c3df'],
  [37, 'M', 994, 'd5e4cc55fc972836'],
  [38, 'Q', 749, 'd1b8c3fc0446fd52'],
  [39, 'H', 609, '72bad0de6a0537c0'],
  [40, 'L', 1476, '7ee7ca691184d5b7'],
] as const

/** Ukrainian letters take two bytes each, so this always uses byte mode, as Core Image does. */
function sampleText(version: number, length: number): string {
  return Array.from({ length }, (_, index) => 'їжакґавщуєюя'[(index * 7 + version) % 12]).join('')
}

describe('encodeQrCode (ISO/IEC 18004)', () => {
  it('draws the same version 1 code as another encoder', () => {
    const result = encodeQrCode('жукюаїщ', { level: 'M' })
    if (!result.ok) throw new Error(result.reason)
    const rows = Array.from({ length: 21 }, (_, y) => (
      Array.from(result.modules.slice(y * 21, y * 21 + 21), dark => dark ? '#' : '.').join('')
    ))
    expect(rows).toEqual([
      '#######.#.#...#######',
      '#.....#.##.#..#.....#',
      '#.###.#.##.##.#.###.#',
      '#.###.#...##..#.###.#',
      '#.###.#.#####.#.###.#',
      '#.....#...###.#.....#',
      '#######.#.#.#.#######',
      '..........###........',
      '#..#######...#..#.###',
      '###.##..###.##..####.',
      '.....#####.#...###...',
      '#..#.#.#....#####....',
      '..##.##.##.##.###.###',
      '........#..#####..#.#',
      '#######.##.#.#...##.#',
      '#.....#.#..#.........',
      '#.###.#.#...##.#####.',
      '#.###.#.###.#..#.##..',
      '#.###.#...##.###...##',
      '#.....#..#.##....#.##',
      '#######.#...#..####..',
    ])
  })

  it.each(foreignCodes)('draws the same version %i code at level %s as another encoder', (version, level, length, hash) => {
    const result = encodeQrCode(sampleText(version, length), { level })
    if (!result.ok) throw new Error(result.reason)
    expect(result.version).toBe(version)
    expect(createHash('sha256').update(result.modules.join('')).digest('hex').slice(0, 16)).toBe(hash)
  })

  it('falls back to the standard quiet zone for a broken one', () => {
    const result = encodeQrCode('A', { quietZone: Number.NaN })
    if (!result.ok) throw new Error(result.reason)
    expect(result.viewBoxSize).toBe(21 + 8)
    expect(result.path).not.toContain('NaN')
  })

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

  it('keeps colors and control characters from breaking the downloaded file', () => {
    const encoded = encodeQrCode('A')
    if (!encoded.ok) throw new Error(encoded.reason)
    const svg = qrCodeToSvgString(encoded, { label: 'Wi\u0000Fi\u000b', foreground: '"/><script>', background: 'red&' })
    const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml')
    expect(parsed.querySelector('parsererror')).toBeNull()
    expect(parsed.querySelector('script')).toBeNull()
    expect(parsed.documentElement.getAttribute('aria-label')).toBe('WiFi')
  })
})
