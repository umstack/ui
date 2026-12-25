const comment = /\/\*[\s\S]*?\*\//g
const declaration = /(--um-[\w-]+)\s*:\s*([^;]+)/g

/** Yields each style rule's own declarations with the preludes that enclose it. */
function* styleRules(css) {
  const open = []
  let text = ''
  for (const char of css.replace(comment, '')) {
    if (char === '{') {
      const preludeStart = text.lastIndexOf(';') + 1
      const parent = open.at(-1)
      if (parent) parent.body += text.slice(0, preludeStart)
      open.push({ prelude: text.slice(preludeStart).trim(), body: '' })
      text = ''
    } else if (char === '}') {
      const { prelude, body } = open.pop()
      yield { selector: prelude, atRules: open.map(rule => rule.prelude), body: body + text }
      text = ''
    } else {
      text += char
    }
  }
}

/**
 * Reads `--um-*` declarations as `Map<name, value>` per mode, in stylesheet order.
 * Dark starts from the `:root` values, as it does in the browser. A rule this
 * reader cannot place in a mode is an error rather than a missing token. Rules for a
 * `dir` are left out: they hold the reading direction, which is not part of the theme.
 */
export function readThemeTokens(css) {
  const light = new Map()
  const dark = new Map()
  for (const { selector, atRules, body } of styleRules(css)) {
    const tokens = [...body.matchAll(declaration)]
    if (tokens.length === 0 || selector.includes('[dir=')) continue
    const isRoot = selector.includes(':root')
    const isDark = selector.includes('.dark')
    if (!(isRoot || isDark) || atRules.some(rule => !rule.startsWith('@layer'))) {
      throw new Error(`Cannot tell which mode sets ${tokens[0][1]} in "${[...atRules, selector].join(' > ')}"`)
    }
    for (const [, name, value] of tokens) {
      const normalized = value.trim().replace(/\s+/g, ' ')
      if (isRoot) light.set(name, normalized)
      dark.set(name, normalized)
    }
  }
  return { light, dark }
}

/** The multipliers behind `data-density` and `data-text-size` belong to a page, not to the design. */
export const isPageSetting = name => /^--um-(?:density-|text-scale$)/.test(name)
