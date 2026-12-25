/** An sRGB color. Channels are 0–255; `alpha` runs from 0 (transparent) to 1 (opaque). */
export interface RgbaColor {
  red: number
  green: number
  blue: number
  alpha: number
}

/** The CSS named colors, stored as name/hex pairs. */
const namedColorPairs = `
  aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4
  black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887
  cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc
  crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9
  darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00
  darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b
  darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493
  deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0
  forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080
  green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082
  ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd
  lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3
  lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa
  lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0
  lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa
  mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee
  mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa
  mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23
  orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee
  palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6
  purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513
  salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb
  slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c
  teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff
  whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32

`
let namedColors: Map<string, string> | undefined

function namedColor(name: string): string | undefined {
  if (!namedColors) {
    const pairs = namedColorPairs.trim().split(/\s+/)
    namedColors = new Map()
    for (let index = 0; index < pairs.length; index += 2) namedColors.set(pairs[index]!, pairs[index + 1]!)
  }
  return namedColors.get(name)
}

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

function parseHex(digits: string): RgbaColor {
  const full = digits.length < 6 ? digits.replace(/./g, '$&$&') : digits
  const byte = (index: number) => parseInt(full.slice(index, index + 2), 16)
  return { red: byte(0), green: byte(2), blue: byte(4), alpha: full.length === 8 ? byte(6) / 255 : 1 }
}

function hslToRgb(hue: number, saturation: number, lightness: number) {
  const chroma = saturation * Math.min(lightness, 1 - lightness)
  const channel = (offset: number) => {
    const position = (offset + (((hue % 360) + 360) % 360) / 30) % 12
    return Math.round(255 * (lightness - chroma * Math.max(-1, Math.min(position - 3, 9 - position, 1))))
  }
  return { red: channel(0), green: channel(8), blue: channel(4) }
}

/** Both `rgb(0, 111, 238)` and `rgb(0 111 238 / 50%)` give three channels and an optional alpha. */
function functionArguments(body: string): string[] | undefined {
  if (body.includes(',')) {
    const parts = body.split(',').map(part => part.trim())
    return parts.length === 3 || parts.length === 4 ? parts : undefined
  }
  const [channels = '', alpha, extra] = body.split('/')
  const parts = channels.trim().split(/\s+/)
  if (parts.length !== 3 || extra !== undefined) return
  return alpha === undefined ? parts : [...parts, alpha.trim()]
}

function parseFunction(name: string, body: string): RgbaColor | undefined {
  const parts = functionArguments(body)
  if (!parts) return
  const numbers: number[] = []
  const units: string[] = []
  for (const part of parts) {
    const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(%|deg)?$/.exec(part)
    if (!match) return
    numbers.push(Number(match[1]))
    units.push(match[2] ?? '')
  }
  const degrees = units.indexOf('deg')
  if (degrees > 0 || (degrees === 0 && name === 'rgb')) return
  const [first, second, third, opacity] = numbers as [number, number, number, number?]
  const alpha = opacity === undefined ? 1 : clamp(units[3] === '%' ? opacity / 100 : opacity, 1)
  if (name === 'hsl') {
    if (units[0] === '%') return
    return { ...hslToRgb(first, clamp(second, 100) / 100, clamp(third, 100) / 100), alpha }
  }
  const byte = (value: number, unit: string | undefined) => Math.round(clamp(unit === '%' ? (value * 255) / 100 : value, 255))
  return { red: byte(first, units[0]), green: byte(second, units[1]), blue: byte(third, units[2]), alpha }
}

/**
 * Reads hex (with or without `#`), `rgb()`, `hsl()`, and CSS color names.
 * Returns `undefined` for anything else, including keywords that depend on context such as `currentcolor`.
 */
export function parseColor(text: string | null | undefined): RgbaColor | undefined {
  const value = text?.trim().toLowerCase()
  if (!value) return
  if (value === 'transparent') return { red: 0, green: 0, blue: 0, alpha: 0 }
  const named = namedColor(value)
  if (named) return parseHex(named)
  const hex = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(value)
  if (hex) return parseHex(hex[1]!)
  const call = /^(rgb|hsl)a?\(([^()]*)\)$/.exec(value)
  return call ? parseFunction(call[1]!, call[2]!) : undefined
}

const hexByte = (value: number) => Math.round(clamp(value, 255)).toString(16).padStart(2, '0')

/** Canonical lowercase hex: `#rrggbb`, or `#rrggbbaa` when the color is not fully opaque. */
export function formatColor(color: RgbaColor): string {
  const alpha = hexByte(color.alpha * 255)
  return `#${hexByte(color.red)}${hexByte(color.green)}${hexByte(color.blue)}${alpha === 'ff' ? '' : alpha}`
}
