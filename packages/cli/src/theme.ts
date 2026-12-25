const HEX_COLOR = /^#?((?:[0-9a-f]{3}){1,2})$/i

/** Reads a hex colour. The `#` is optional, because an unquoted `#` starts a comment in a shell. */
export function parseAccent(value: string): string | undefined {
  const digits = HEX_COLOR.exec(value)?.[1]?.toLowerCase()
  if (digits === undefined) return undefined
  return `#${digits.length === 3 ? digits.replace(/./g, '$&$&') : digits}`
}

/** White, or black where white text on the colour would have less than 4.5:1 contrast. */
function readableOn(accent: string): string {
  const [r, g, b] = [1, 3, 5].map(at => {
    const channel = Number.parseInt(accent.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (luminance + 0.05) >= 4.5 ? '#ffffff' : '#000000'
}

/** The shares that give the default palette its steps, from the page colour to the text colour. */
const STEPS = [
  [50, '10%, white'], [100, '20%, white'], [200, '40%, white'], [300, '60%, white'], [400, '80%, white'],
  [500, undefined],
  [600, '80%, black'], [700, '60%, black'], [800, '40%, black'], [900, '20%, black'],
] as const

function shades(mixes: readonly (string | undefined)[]): string {
  return STEPS.map(([step], index) => {
    const mix = mixes[index]
    return `  --um-primary-${step}: ${mix ? `color-mix(in srgb, var(--um-primary) ${mix})` : 'var(--um-primary)'};`
  }).join('\n')
}

export function buildThemeCss(accent: string): string {
  const mixes = STEPS.map(([, mix]) => mix)
  return `/* Your umstack theme. It wins over the defaults of @umstack/core/css, which live in cascade layers. */
:root,
[data-theme],
.light,
.dark {
  --um-primary: ${accent};
  /* Text on the primary colour. Keep the contrast at 4.5:1 or more when you change either. */
  --um-primary-foreground: ${readableOn(accent)};
  --um-focus: var(--um-primary);
}

/* Softer and stronger steps of the primary colour, for flat buttons, chips and similar parts. */
:root,
[data-theme="light"],
.light {
${shades(mixes)}
}

[data-theme="dark"],
.dark {
${shades([...mixes].reverse())}
}
`
}
