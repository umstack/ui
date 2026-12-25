/*!
 * The encoder follows the structure of the QR Code generator library.
 * Copyright (c) Project Nayuki. (MIT License)
 * https://www.nayuki.io/page/qr-code-generator-library
 */
/**
 * Standards-compliant ISO/IEC 18004 QR Code Model 2 encoder (versions 1-40, byte mode UTF-8,
 * error correction L/M/Q/H). All tables are created lazily inside functions so importing
 * @umstack/core without QrCode adds zero bytes to other components.
 */

export type QrCodeLevel = 'L' | 'M' | 'Q' | 'H'

export interface QrCodeEncoded {
  ok: true
  version: number
  /** Module grid dimension (excluding quiet zone). */
  modulesCount: number
  /** Quiet zone width in modules on each side. */
  quietZone: number
  /** Total viewBox dimension including quiet zone on both sides. */
  viewBoxSize: number
  /** Row-major 0/1 module matrix of length modulesCount * modulesCount. */
  modules: Uint8Array
  /** Compact SVG path data combining horizontal dark-module runs. */
  path: string
}

export interface QrCodeError {
  ok: false
  reason: 'empty' | 'too-long'
  maxBytes: number
}

export type QrCodeResult = QrCodeEncoded | QrCodeError

interface QrTables {
  ecPerBlock: Record<QrCodeLevel, readonly number[]>
  numBlocks: Record<QrCodeLevel, readonly number[]>
  formatBits: Record<QrCodeLevel, number>
}

function qrTables(): QrTables {
  // ISO/IEC 18004 Table 9: EC codewords per block and number of blocks for versions 1..40 (index 0 unused).
  return {
    formatBits: { L: 1, M: 0, Q: 3, H: 2 },
    ecPerBlock: {
      L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
      Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    },
    numBlocks: {
      L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
      M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
      Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
      H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
    },
  }
}

function alignmentPositions(version: number): number[] {
  if (version === 1) return []
  const count = Math.floor(version / 7) + 2
  const last = version * 4 + 10
  const step = version === 32 ? 26 : Math.ceil((last - 6) / (count - 1) / 2) * 2
  const positions: number[] = [6]
  for (let pos = last; positions.length < count; pos -= step) {
    positions.splice(1, 0, pos)
  }
  return positions
}

function rawDataCodewords(version: number): number {
  const size = version * 4 + 17
  let bits = size * size - 192 - 2 * (size - 16) - 31
  if (version >= 2) {
    const alignCount = Math.floor(version / 7) + 2
    bits -= (alignCount * alignCount - 3) * 25 - (alignCount - 2) * 10
  }
  if (version >= 7) bits -= 36
  return Math.floor(bits / 8)
}

function dataCapacityBytes(version: number, level: QrCodeLevel, tables: QrTables): number {
  const total = rawDataCodewords(version)
  const ecTotal = tables.ecPerBlock[level][version]! * tables.numBlocks[level][version]!
  const dataCodewords = total - ecTotal
  // Overhead: 4-bit mode indicator + (8 or 16)-bit byte count.
  const headerBits = 4 + (version <= 9 ? 8 : 16)
  return Math.floor((dataCodewords * 8 - headerBits) / 8)
}

function gfMul(a: number, b: number): number {
  let result = 0
  for (let i = 7; i >= 0; i--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d)
    if (((b >>> i) & 1) !== 0) result ^= a
  }
  return result
}

function rsGeneratorPoly(degree: number): Uint8Array {
  const poly = new Uint8Array(degree)
  poly[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      poly[j] = gfMul(poly[j]!, root)
      if (j + 1 < degree) poly[j]! ^= poly[j + 1]!
    }
    root = gfMul(root, 0x02)
  }
  return poly
}

function rsRemainder(data: Uint8Array, generator: Uint8Array): Uint8Array {
  const degree = generator.length
  const rem = new Uint8Array(degree)
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ rem[0]!
    rem.copyWithin(0, 1)
    rem[degree - 1] = 0
    for (let j = 0; j < degree; j++) {
      rem[j]! ^= gfMul(generator[j]!, factor)
    }
  }
  return rem
}

function encodeCodewords(bytes: Uint8Array, version: number, level: QrCodeLevel, tables: QrTables): Uint8Array {
  const totalCodewords = rawDataCodewords(version)
  const ecPerBlock = tables.ecPerBlock[level][version]!
  const numBlocks = tables.numBlocks[level][version]!
  const totalData = totalCodewords - ecPerBlock * numBlocks

  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }

  // Byte mode (0100)
  pushBits(0b0100, 4)
  pushBits(bytes.length, version <= 9 ? 8 : 16)
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i]!, 8)

  const capacityBits = totalData * 8
  pushBits(0, Math.min(4, capacityBits - bits.length))
  while (bits.length % 8 !== 0) bits.push(0)

  const data = new Uint8Array(totalData)
  const filledBytes = bits.length / 8
  for (let i = 0; i < filledBytes; i++) {
    let byte = 0
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b]!
    data[i] = byte
  }
  for (let i = filledBytes, pad = 0; i < totalData; i++, pad++) {
    data[i] = pad % 2 === 0 ? 0xec : 0x11
  }

  // Split into RS blocks and interleave
  const numLong = totalData % numBlocks
  const numShort = numBlocks - numLong
  const shortLen = Math.floor(totalData / numBlocks)
  const generator = rsGeneratorPoly(ecPerBlock)
  const blocks: { data: Uint8Array; ec: Uint8Array }[] = []

  let offset = 0
  for (let i = 0; i < numBlocks; i++) {
    const len = shortLen + (i >= numShort ? 1 : 0)
    const slice = data.subarray(offset, offset + len)
    offset += len
    blocks.push({ data: slice, ec: rsRemainder(slice, generator) })
  }

  const out = new Uint8Array(totalCodewords)
  let outIdx = 0
  const maxBlockData = shortLen + (numLong > 0 ? 1 : 0)
  for (let i = 0; i < maxBlockData; i++) {
    for (const block of blocks) {
      if (i < block.data.length) out[outIdx++] = block.data[i]!
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of blocks) {
      out[outIdx++] = block.ec[i]!
    }
  }
  return out
}

function drawFunctionPatterns(version: number, size: number): { modules: Uint8Array; isFunction: Uint8Array } {
  const modules = new Uint8Array(size * size)
  const isFunction = new Uint8Array(size * size)

  const setFn = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    const idx = y * size + x
    modules[idx] = dark ? 1 : 0
    isFunction[idx] = 1
  }

  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0)
    setFn(i, 6, i % 2 === 0)
  }

  // Finder patterns + separators
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy))
        setFn(cx + dx, cy + dy, dist !== 2 && dist !== 4)
      }
    }
  }
  drawFinder(3, 3)
  drawFinder(size - 4, 3)
  drawFinder(3, size - 4)

  // Alignment patterns
  const align = alignmentPositions(version)
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue
      const cx = align[i]!
      const cy = align[j]!
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
        }
      }
    }
  }

  // Reserve format info areas (filled after mask choice)
  for (let i = 0; i <= 5; i++) setFn(8, i, false)
  setFn(8, 7, false)
  setFn(8, 8, false)
  setFn(7, 8, false)
  for (let i = 9; i < 15; i++) setFn(14 - i, 8, false)
  for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, false)
  for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, false)
  setFn(8, size - 8, true) // Dark module

  // Version info (versions 7..40)
  if (version >= 7) {
    let rem = version
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const bits = (version << 12) | rem
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      setFn(a, b, dark)
      setFn(b, a, dark)
    }
  }

  return { modules, isFunction }
}

function drawFormatBits(modules: Uint8Array, size: number, levelBits: number, mask: number) {
  const data = (levelBits << 3) | mask
  let rem = data
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  const bits = ((data << 10) | rem) ^ 0x5412

  const set = (x: number, y: number, bit: number) => { modules[y * size + x] = bit }
  for (let i = 0; i <= 5; i++) set(8, i, (bits >>> i) & 1)
  set(8, 7, (bits >>> 6) & 1)
  set(8, 8, (bits >>> 7) & 1)
  set(7, 8, (bits >>> 8) & 1)
  for (let i = 9; i < 15; i++) set(14 - i, 8, (bits >>> i) & 1)
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, (bits >>> i) & 1)
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, (bits >>> i) & 1)
  set(8, size - 8, 1)
}

function placeDataCodewords(modules: Uint8Array, isFunction: Uint8Array, size: number, codewords: Uint8Array) {
  let bitIdx = 0
  const totalBits = codewords.length * 8
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        const idx = y * size + x
        if (!isFunction[idx] && bitIdx < totalBits) {
          modules[idx] = (codewords[bitIdx >>> 3]! >>> (7 - (bitIdx & 7))) & 1
          bitIdx++
        }
      }
    }
  }
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0
    case 1: return y % 2 === 0
    case 2: return x % 3 === 0
    case 3: return (x + y) % 3 === 0
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0
    default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
  }
}

function applyMask(base: Uint8Array, isFunction: Uint8Array, size: number, mask: number, out: Uint8Array) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const bit = base[idx]!
      out[idx] = isFunction[idx] ? bit : (maskBit(mask, x, y) ? bit ^ 1 : bit)
    }
  }
}

function penaltyScore(modules: Uint8Array, size: number): number {
  let score = 0
  let darkCount = 0

  // Rule 1 & Rule 3 on rows
  for (let y = 0; y < size; y++) {
    let runColor = -1
    let runLen = 0
    let pattern = 0
    for (let x = 0; x < size; x++) {
      const bit = modules[y * size + x]!
      darkCount += bit
      if (bit === runColor) {
        runLen++
        if (runLen === 5) score += 3
        else if (runLen > 5) score += 1
      } else {
        runColor = bit
        runLen = 1
      }
      pattern = ((pattern << 1) | bit) & 0x7ff
      if (x >= 10 && (pattern === 0x5d0 || pattern === 0x05d)) score += 40
    }
  }

  // Rule 1 & Rule 3 on columns
  for (let x = 0; x < size; x++) {
    let runColor = -1
    let runLen = 0
    let pattern = 0
    for (let y = 0; y < size; y++) {
      const bit = modules[y * size + x]!
      if (bit === runColor) {
        runLen++
        if (runLen === 5) score += 3
        else if (runLen > 5) score += 1
      } else {
        runColor = bit
        runLen = 1
      }
      pattern = ((pattern << 1) | bit) & 0x7ff
      if (y >= 10 && (pattern === 0x5d0 || pattern === 0x05d)) score += 40
    }
  }

  // Rule 2: 2x2 blocks of same color
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y * size + x]!
      if (c === modules[y * size + x + 1] && c === modules[(y + 1) * size + x] && c === modules[(y + 1) * size + x + 1]) {
        score += 3
      }
    }
  }

  // Rule 4: balance of dark and light modules
  const total = size * size
  const k = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1
  score += Math.max(0, k) * 10
  return score
}

function modulesToSvgPath(modules: Uint8Array, size: number, quietZone: number): string {
  const parts: string[] = []
  for (let y = 0; y < size; y++) {
    let x = 0
    while (x < size) {
      if (!modules[y * size + x]) { x++; continue }
      const start = x
      while (x < size && modules[y * size + x]) x++
      const len = x - start
      parts.push(`M${start + quietZone} ${y + quietZone}h${len}v1h-${len}z`)
    }
  }
  return parts.join('')
}

/** Encodes UTF-8 text into an ISO/IEC 18004 QR Code matrix and SVG path. */
export function encodeQrCode(
  value: string,
  options: { level?: QrCodeLevel; quietZone?: number } = {},
): QrCodeResult {
  const level: QrCodeLevel = options.level === 'L' || options.level === 'M' || options.level === 'Q' || options.level === 'H'
    ? options.level
    : 'M'
  const quietZone = Number.isFinite(options.quietZone) ? Math.max(0, Math.min(16, Math.round(options.quietZone!))) : 4
  const tables = qrTables()
  const maxBytes = dataCapacityBytes(40, level, tables)

  if (!value) return { ok: false, reason: 'empty', maxBytes }

  const bytes = new TextEncoder().encode(value)
  let version = -1
  for (let v = 1; v <= 40; v++) {
    if (bytes.length <= dataCapacityBytes(v, level, tables)) {
      version = v
      break
    }
  }
  if (version === -1) return { ok: false, reason: 'too-long', maxBytes }

  const size = version * 4 + 17
  const codewords = encodeCodewords(bytes, version, level, tables)
  const { modules: base, isFunction } = drawFunctionPatterns(version, size)
  placeDataCodewords(base, isFunction, size, codewords)

  const levelBits = tables.formatBits[level]
  let bestMask = 0
  let bestScore = Infinity
  const candidate = new Uint8Array(size * size)
  let bestModules = new Uint8Array(size * size)

  for (let mask = 0; mask < 8; mask++) {
    applyMask(base, isFunction, size, mask, candidate)
    drawFormatBits(candidate, size, levelBits, mask)
    const score = penaltyScore(candidate, size)
    if (score < bestScore) {
      bestScore = score
      bestMask = mask
      bestModules = new Uint8Array(candidate)
    }
  }

  // Ensure format bits match winning mask
  drawFormatBits(bestModules, size, levelBits, bestMask)

  return {
    ok: true,
    version,
    modulesCount: size,
    quietZone,
    viewBoxSize: size + quietZone * 2,
    modules: bestModules,
    path: modulesToSvgPath(bestModules, size, quietZone),
  }
}

/** Builds a standalone SVG document string for downloading or saving a QR code. */
export function qrCodeToSvgString(
  encoded: QrCodeEncoded,
  options: { size?: number; foreground?: string; background?: string; label?: string } = {},
): string {
  const px = Math.max(64, Math.round(options.size ?? 256))
  const escape = (text: string) => text
    // XML has no way to write most control characters, not even as a reference.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
  const fg = escape(options.foreground ?? '#11181c')
  const bg = escape(options.background ?? '#ffffff')
  const escapedLabel = escape(options.label ?? 'QR code')
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${encoded.viewBoxSize} ${encoded.viewBoxSize}" role="img" aria-label="${escapedLabel}" shape-rendering="crispEdges">`,
    `<rect width="${encoded.viewBoxSize}" height="${encoded.viewBoxSize}" fill="${bg}"/>`,
    `<path d="${encoded.path}" fill="${fg}"/>`,
    `</svg>`,
  ].join('')
}
