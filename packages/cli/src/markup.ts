export interface Tag {
  name: string
  attributes: string[]
}

/** Reads the opening tags of HTML, Vue and Svelte markup, skipping comments. */
export function readTags(markup: string): Tag[] {
  const text = markup.replace(/<!--[\s\S]*?(?:-->|$)/g, '')
  const tags: Tag[] = []
  const opening = /<([A-Za-z][\w.:-]*)(?=[\s/>])/g
  for (let match = opening.exec(text); match; match = opening.exec(text)) {
    const { attributes, end } = readAttributes(text, opening.lastIndex)
    opening.lastIndex = end
    tags.push({ name: match[1]!, attributes })
  }
  return tags
}

function readAttributes(text: string, start: number): { attributes: string[]; end: number } {
  const attributes: string[] = []
  let at = start
  while (at < text.length && text[at] !== '>') {
    const character = text[at]!
    if (/[\s/]/.test(character)) {
      at++
    } else if (character === '{') {
      const end = skipBraces(text, at)
      const inner = text.slice(at + 1, end - 1).trim()
      // Svelte: `{...props}` and the short form `{open}`.
      if (inner.startsWith('...')) attributes.push(SPREAD)
      else if (/^[\w$]+$/.test(inner)) attributes.push(inner)
      at = end
    } else {
      const name = /^[^\s=>/{]+/.exec(text.slice(at, at + 200))?.[0]
      if (name === undefined) {
        at++
        continue
      }
      attributes.push(name)
      at += name.length
      const equals = /^\s*=\s*/.exec(text.slice(at, at + 200))
      if (equals) at = skipValue(text, at + equals[0].length)
    }
  }
  return { attributes, end: at }
}

/** How reports name props that are passed as one object. */
export const SPREAD = '{...}'

function skipValue(text: string, at: number): number {
  const first = text[at]
  if (first === '{') return skipBraces(text, at)
  if (first === '"' || first === "'") {
    const end = text.indexOf(first, at + 1)
    return end === -1 ? text.length : end + 1
  }
  while (at < text.length && !/[\s>]/.test(text[at]!)) at++
  return at
}

/** The offset after the closing brace. Braces inside strings do not count. */
function skipBraces(text: string, at: number): number {
  let depth = 0
  for (; at < text.length; at++) {
    const character = text[at]!
    if (character === '{') depth++
    else if (character === '}' && --depth === 0) return at + 1
    else if (character === '"' || character === "'" || character === '`') {
      for (at++; at < text.length && text[at] !== character; at++) if (text[at] === '\\') at++
    }
  }
  return at
}
