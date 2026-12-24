/** One `--um-*` property as core declares it, without the `--um-` prefix. */
export interface ThemeToken {
  readonly name: string
  readonly light: string
  readonly dark: string
}

function declarations(block: string): Map<string, string> {
  const found = new Map<string, string>()
  for (const [, name, value] of block.matchAll(/--um-([\w-]+)\s*:\s*([^;}]+)/g)) {
    if (name && value) found.set(name, value.trim())
  }
  return found
}

/**
 * Read the theme properties from the text of core's `theme.css`, in source order.
 * A stylesheet this cannot read is a build mistake, so it throws instead of returning a partial list.
 */
export function readThemeTokens(css: string): ThemeToken[] {
  let light: Map<string, string> | undefined
  let dark: Map<string, string> | undefined
  for (const [, selector = '', block = ''] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (selector.includes('[data-theme="light"]')) light = declarations(block)
    else if (selector.includes('[data-theme="dark"]')) dark = declarations(block)
  }
  if (!light?.size || !dark?.size) throw new Error('theme.css has no light or dark --um-* block')

  const tokens: ThemeToken[] = []
  for (const [name, value] of light) {
    const darkValue = dark.get(name)
    if (darkValue === undefined) throw new Error(`theme.css does not define --um-${name} for dark`)
    tokens.push({ name, light: value, dark: darkValue })
  }
  return tokens
}

/** The font stack core falls back to when `--um-font-sans` is not set, from the text of `preflight.css`. */
export function readDefaultFont(css: string): string {
  const stack = /var\(\s*--um-font-sans\s*,([^)]+)\)/.exec(css)?.[1]
  if (!stack) throw new Error('preflight.css does not use --um-font-sans')
  return stack.replace(/\s+/g, ' ').trim()
}
