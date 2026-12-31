import type { FrameworkId } from './catalog-types.js'

export interface ParsedAttr {
  rawName: string
  /** The name without framework syntax: `:size`, `[size]` and `bind:size` are all `size`. */
  name: string
  value?: string
  /** Where the value starts in the checked code. */
  valueIndex: number
  isLiteral: boolean
  isDynamic: boolean
  isEvent: boolean
  /** Framework syntax that is not a prop, such as `v-if`, `use:action` or `[attr.title]`. */
  isDirective: boolean
  index: number
}

export interface ParsedTag {
  tagName: string
  start: number
  end: number
  openEnd: number
  /** Where the closing tag starts; `openEnd` for a tag without content. */
  contentEnd: number
  selfClosing: boolean
  attrs: ParsedAttr[]
}

export interface ImportedName {
  source: string
  /** The exported name, or `*` for a namespace. */
  imported: string
}

export interface SetupOption {
  name: string
  /** The text of a string literal; undefined for any other expression. */
  literal?: string
  index: number
}

const jsxFrameworks = new Set<FrameworkId>(['react', 'remix', 'solid'])
const spread = { rawName: '...', name: '...', isLiteral: false, isDynamic: true, isEvent: false, isDirective: true }

/** The index after a quoted string, or after `\\'…\\'` in HTML that a script keeps in a string. A `'` or `"` string also ends at a line break, because an apostrophe in text opens no string. */
function skipString(text: string, start: number, multiline = text[start] === '`'): number {
  const quote = text[start]
  if (text[start - 1] === '\\') {
    const end = text.indexOf(`\\${quote}`, start + 1)
    return end === -1 ? text.length : end + 2
  }
  let i = start + 1
  while (i < text.length && text[i] !== quote) {
    if (!multiline && text[i] === '\n') return i
    if (text[i] === '\\') i++
    i++
  }
  return i + 1
}

/** The index after the `}` that closes the `{` at `start`. */
function skipBraces(text: string, start: number): number {
  let depth = 0
  let i = start
  while (i < text.length) {
    const char = text[i]!
    if (char === "'" || char === '"' || char === '`') { i = skipString(text, i); continue }
    if (char === '{') depth++
    else if (char === '}' && --depth === 0) return i + 1
    i++
  }
  return text.length
}

/** Replace script comments with spaces, so that their text is not checked and every position stays the same. */
export function maskComments(code: string, framework: FrameworkId): string {
  const script = jsxFrameworks.has(framework)
  let result = ''
  let i = 0
  while (i < code.length) {
    const char = code[i]!
    if (char === "'" || char === '"') {
      const end = skipString(code, i)
      result += code.slice(i, end)
      i = end
      continue
    }
    const before = code.slice(Math.max(0, i - 1), i)
    const lineComment = code.startsWith('//', i) && (script ? /^[\s;,{}()]?$/.test(before) : /^[ \t]*$/.test(code.slice(code.lastIndexOf('\n', i - 1) + 1, i)))
    const blockComment = code.startsWith('/*', i)
    if (lineComment || blockComment) {
      const close = code.indexOf(lineComment ? '\n' : '*/', i + 2)
      const end = close === -1 ? code.length : lineComment ? close : close + 2
      result += code.slice(i, end).replace(/[^\n]/g, ' ')
      i = end
      continue
    }
    result += char
    i++
  }
  return result
}

/** Local names of every value import. */
export function parseImports(code: string): Map<string, ImportedName> {
  const names = new Map<string, ImportedName>()
  for (const [, clause = '', source = ''] of code.matchAll(/\bimport\s+(?!type\b)([\w$*{][^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
    const named = /\{([^}]*)\}/.exec(clause)
    for (const item of named?.[1]?.split(',') ?? []) {
      const match = /^\s*(?!type\s)([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(item)
      if (match) names.set(match[2] ?? match[1]!, { source, imported: match[1]! })
    }
    for (const item of clause.replace(/\{[^}]*\}/, '').split(',')) {
      const match = /^\s*(\*\s+as\s+)?([\w$]+)\s*$/.exec(item)
      if (match) names.set(match[2]!, { source, imported: match[1] ? '*' : 'default' })
    }
  }
  return names
}

/** Options of a `setup={{ … }}` literal; undefined when the value is another expression or contains a spread. */
export function parseSetup(attr: ParsedAttr): SetupOption[] | undefined {
  const text = attr.value ?? ''
  if (!text.startsWith('{') || !text.endsWith('}')) return undefined
  const options: SetupOption[] = []
  let i = 1
  while (i < text.length - 1) {
    const rest = text.slice(i)
    const gap = /^[\s,]+/.exec(rest)
    if (gap) { i += gap[0].length; continue }
    const key = /^(['"]?)([\w$-]+)\1\s*(:|(?=[,}\s]))/.exec(rest)
    if (!key) return undefined
    const start = i
    i += key[0].length
    const valueStart = i
    let depth = 0
    while (i < text.length - 1 && !(depth === 0 && text[i] === ',')) {
      const char = text[i]!
      if (char === "'" || char === '"' || char === '`') { i = skipString(text, i); continue }
      if ('{(['.includes(char)) depth++
      else if ('})]'.includes(char)) depth--
      i++
    }
    const literal = /^\s*(['"])([^'"]*)\1(?:\s+as\s+const)?\s*$/.exec(text.slice(valueStart, i))
    options.push({ name: key[2]!, ...literal ? { literal: literal[2]! } : {}, index: attr.valueIndex + start })
  }
  return options
}

function parseAttributes(attrText: string, baseOffset: number, framework: FrameworkId): ParsedAttr[] {
  const attrs: ParsedAttr[] = []
  let i = 0
  while (i < attrText.length) {
    if (/\s/.test(attrText[i]!)) { i++; continue }

    // `{...props}`, Svelte `{value}` and `{@attach …}`, or `${attributes}` in a template literal.
    const templatePart = attrText.startsWith('${', i)
    if (attrText[i] === '{' || templatePart) {
      const start = i
      i = skipBraces(attrText, templatePart ? i + 1 : i)
      const inside = attrText.slice(start + 1, i - 1).trim()
      if (templatePart || inside.startsWith('...')) {
        attrs.push({ ...spread, valueIndex: baseOffset + start, index: baseOffset + start })
      } else if (framework === 'svelte' && /^[A-Za-z_$][\w$]*$/.test(inside)) {
        attrs.push({
          rawName: inside, name: inside, value: inside, valueIndex: baseOffset + start + 1, isLiteral: false, isDynamic: true,
          isEvent: /^on[A-Za-z]/.test(inside), isDirective: false, index: baseOffset + start,
        })
      }
      continue
    }

    const nameStart = i
    while (i < attrText.length && !/[\s=/>]/.test(attrText[i]!)) i++
    const rawName = attrText.slice(nameStart, i)
    if (!rawName) { i++; continue }

    const equals = /^\s*=\s*/.exec(attrText.slice(i))
    let value: string | undefined
    let valueIndex = baseOffset + i
    let isLiteral = false
    let isDynamic = false
    if (equals) {
      i += equals[0].length
      const start = i
      const escaped = /^\\["']/.exec(attrText.slice(i))?.[0]
      const char = attrText[i]
      if (escaped) {
        i = attrText.indexOf(escaped, start + 2)
        if (i === -1) i = attrText.length
        value = attrText.slice(start + 2, i)
        valueIndex = baseOffset + start + 2
        i += 2
        isLiteral = true
      } else if (char === '"' || char === "'") {
        i = attrText.indexOf(char, start + 1)
        if (i === -1) i = attrText.length
        value = attrText.slice(start + 1, i)
        valueIndex = baseOffset + start + 1
        i++
        isLiteral = true
      } else if (char === '{') {
        i = skipBraces(attrText, start)
        const inner = attrText.slice(start + 1, i - 1)
        value = inner.trim()
        valueIndex = baseOffset + start + 1 + inner.length - inner.trimStart().length
        // `variant={'primary'}` is a literal too.
        const literal = /^(['"])([^'"]*)\1$/.exec(value)
        if (literal) { value = literal[2]!; isLiteral = true } else isDynamic = true
      } else {
        while (i < attrText.length && !/[\s>]/.test(attrText[i]!)) i++
        value = attrText.slice(start, i)
        valueIndex = baseOffset + start
        isLiteral = true
      }
    }
    // `color="${color}"`, `color="{{ color }}"` and `color="{color}"` are not known until the code runs.
    if (isLiteral && /\$\{|\{\{/.test(value!) || (isLiteral && framework === 'svelte' && value!.includes('{'))) {
      isLiteral = false
      isDynamic = true
    }
    attrs.push(normalizeAttr({ rawName, name: rawName, value, valueIndex, isLiteral, isDynamic, isEvent: false, isDirective: false, index: baseOffset + nameStart }, framework))
  }
  return attrs
}

/** Read the framework's binding, event and directive syntax. */
function normalizeAttr(attr: ParsedAttr, framework: FrameworkId): ParsedAttr {
  const { rawName } = attr
  const bound = (name: string): ParsedAttr => {
    const literal = /^\s*(['"])([^'"]*)\1\s*$/.exec(attr.value ?? '')
    return literal
      ? { ...attr, name, value: literal[2]!, isLiteral: true, isDynamic: true }
      : { ...attr, name, isLiteral: false, isDynamic: true }
  }
  const withoutModifiers = (name: string) => name.replace(/\..*$/, '')

  if (framework === 'vue') {
    const [, directive = '', argument = ''] = /^(v-model|v-on|v-bind|@|:)(?::?(.+))?$/.exec(rawName) ?? []
    if (directive === 'v-model') return { ...attr, name: withoutModifiers(argument) || 'modelValue', isLiteral: false, isDynamic: true }
    if (directive === '@' || directive === 'v-on') return { ...attr, name: withoutModifiers(argument), isEvent: true, isDirective: argument.startsWith('[') }
    if (directive && argument) return { ...bound(withoutModifiers(argument)), isDirective: argument.startsWith('[') }
    if (/^(?:v-|#)/.test(rawName)) return { ...attr, isDirective: true }
  } else if (framework === 'svelte') {
    if (rawName.startsWith('bind:')) return { ...attr, name: rawName.slice(5), isLiteral: false, isDynamic: true }
    if (rawName.startsWith('on:')) return { ...attr, isEvent: true }
    if (/^(?:use|transition|in|out|animate|class|style|let):/.test(rawName)) return { ...attr, isDirective: true }
    if (/^on[A-Za-z]/.test(rawName)) return { ...attr, isEvent: true }
  } else if (framework === 'angular') {
    if (/^\[\(.+\)\]$/.test(rawName)) return { ...attr, name: rawName.slice(2, -2), isLiteral: false, isDynamic: true }
    if (/^\[.+\]$/.test(rawName)) {
      const name = rawName.slice(1, -1)
      return /^(?:attr|class|style)\./.test(name) ? { ...bound(name.replace(/^attr\./, '')), isDirective: true } : bound(name)
    }
    if (/^\(.+\)$/.test(rawName)) return { ...attr, name: withoutModifiers(rawName.slice(1, -1)), isEvent: true }
    if (/^[*#@]/.test(rawName)) return { ...attr, isDirective: true }
  } else if (framework === 'web') {
    // Lit-style templates: `@event`, `.property` and `?boolean`.
    if (rawName.startsWith('@')) return { ...attr, name: rawName.slice(1), isEvent: true }
    if (rawName.startsWith('?')) return { ...attr, name: rawName.slice(1), isLiteral: false, isDynamic: true }
  } else if (/^on:?[A-Za-z]/.test(rawName)) return { ...attr, isEvent: true }
  return attr
}

/** The markup of a Vue file or of Angular inline templates; other code is markup as a whole. */
function markupRegions(code: string, framework: FrameworkId): { text: string; offset: number }[] {
  const pattern = framework === 'vue' ? /(<template(?:\s+(?:lang|src)=[^>]*)?>)([\s\S]*)<\/template>/g
    : framework === 'angular' ? /(\btemplate\s*:\s*`)((?:\\[\s\S]|[^`\\])*)`/g
    : undefined
  const regions = pattern ? [...code.matchAll(pattern)].map(match => ({ text: match[2]!, offset: match.index + match[1]!.length })) : []
  return regions.length > 0 ? regions : [{ text: code, offset: 0 }]
}

/** Every opening tag of the markup with its attributes and the place of its content. */
export function parseTags(code: string, framework: FrameworkId): ParsedTag[] {
  return markupRegions(code, framework).flatMap(({ text, offset }) => parseRegion(text, offset, framework))
}

function parseRegion(text: string, offset: number, framework: FrameworkId): ParsedTag[] {
  const jsx = jsxFrameworks.has(framework)
  const tags: ParsedTag[] = []
  const open: ParsedTag[] = []
  let i = 0
  while ((i = text.indexOf('<', i)) !== -1) {
    if (text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4)
      if (end === -1) break
      i = end + 3
      continue
    }
    const rest = text.slice(i, i + 200)
    const closing = /^<\/([A-Za-z][\w.:-]*)\s*>/.exec(rest)
    if (closing) {
      const index = open.map(tag => tag.tagName.toLowerCase()).lastIndexOf(closing[1]!.toLowerCase())
      if (index !== -1) {
        open[index]!.contentEnd = offset + i
        open[index]!.end = offset + i + closing[0].length
        open.length = index
      }
      i += closing[0].length
      continue
    }
    const name = /^<([A-Za-z][\w.:-]*)(?=[\s/>])/.exec(rest)?.[1]
    // `useState<string>()` in script code; between tags the same characters are text and a tag.
    if (!name || (jsx && open.length === 0 && /[\w$)\]]/.test(text[i - 1] ?? ''))) { i++; continue }

    const attrStart = i + 1 + name.length
    let j = attrStart
    let depth = 0
    while (j < text.length && !(depth === 0 && text[j] === '>')) {
      const char = text[j]!
      if (char === '"' || char === "'" || char === '`') { j = skipString(text, j, depth === 0 || char === '`'); continue }
      if (char === '{') depth++
      else if (char === '}') depth = Math.max(0, depth - 1)
      j++
    }
    if (j >= text.length) { i++; continue }
    const selfClosing = text[j - 1] === '/'
    const attrs = parseAttributes(text.slice(attrStart, selfClosing ? j - 1 : j), offset + attrStart, framework)
    const openEnd = offset + j + 1
    const tag: ParsedTag = { tagName: name, start: offset + i, end: openEnd, openEnd, contentEnd: openEnd, selfClosing, attrs }
    tags.push(tag)
    // Elements inside an attribute, such as `trigger={<Button>Open</Button>}`.
    if (jsx) for (const attr of attrs) if (attr.isDynamic && attr.value) tags.push(...parseRegion(attr.value, attr.valueIndex, framework))

    i = j + 1
    if (/^(?:script|style)$/i.test(name) && !selfClosing) {
      const end = text.toLowerCase().indexOf(`</${name.toLowerCase()}`, i)
      if (end === -1) break
      i = end
    }
    if (!selfClosing) open.push(tag)
  }
  return tags
}
