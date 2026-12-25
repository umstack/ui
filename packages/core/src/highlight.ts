export type HighlightTokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'punctuation'
  | 'function'
  | 'property'
  | 'tag'
  | 'attribute'
  | 'boolean'
  | 'type'
  | 'variable'

export interface HighlightToken {
  type: HighlightTokenType
  text: string
}

export type HighlightLine = HighlightToken[]

export type HighlightLanguage =
  | 'plain'
  | 'javascript'
  | 'typescript'
  | 'json'
  | 'html'
  | 'css'
  | 'python'
  | 'bash'
  | 'sql'
  | 'markdown'
  | 'yaml'

export interface HighlightCodeOptions {
  /** Maximum characters to tokenize before falling back to plain lines. Defaults to 200,000. */
  maxLength?: number
}

const DEFAULT_MAX_LENGTH = 200_000
const MAX_LINE_RANGE_EXPANSION = 10_000

const LANGUAGE_ALIASES: Record<string, HighlightLanguage> = {
  plain: 'plain',
  text: 'plain',
  txt: 'plain',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  typescript: 'typescript',
  json: 'json',
  jsonc: 'json',
  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  vue: 'html',
  svelte: 'html',
  css: 'css',
  scss: 'css',
  less: 'css',
  py: 'python',
  python: 'python',
  sh: 'bash',
  shell: 'bash',
  bash: 'bash',
  zsh: 'bash',
  sql: 'sql',
  md: 'markdown',
  markdown: 'markdown',
  yml: 'yaml',
  yaml: 'yaml',
}

/** Normalizes a language tag or alias to a supported tokenizer name. */
export function normalizeCodeLanguage(language?: string): HighlightLanguage {
  if (!language) return 'plain'
  const cleaned = language.trim().toLowerCase()
  // `Object.hasOwn`, because the name can be any text, for example "constructor".
  return Object.hasOwn(LANGUAGE_ALIASES, cleaned) ? LANGUAGE_ALIASES[cleaned]! : 'plain'
}

/** Parses line specifications such as `[2, 5]` or `"2, 4-6"` into a set of positive 1-based line numbers. */
export function parseLineRange(input?: string | readonly number[]): Set<number> {
  const result = new Set<number>()
  if (input === undefined || input === null) return result
  if (typeof input !== 'string') {
    for (const value of input) {
      if (Number.isInteger(value) && value >= 1) result.add(value)
    }
    return result
  }
  let added = 0
  for (const part of input.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed)
    if (rangeMatch) {
      const start = Number(rangeMatch[1])
      const end = Number(rangeMatch[2])
      if (start >= 1 && end >= start) {
        const cappedEnd = Math.min(end, start + MAX_LINE_RANGE_EXPANSION - added - 1)
        for (let line = start; line <= cappedEnd; line++) {
          result.add(line)
          added++
          if (added >= MAX_LINE_RANGE_EXPANSION) return result
        }
      }
      continue
    }
    if (/^\d+$/.test(trimmed)) {
      const line = Number(trimmed)
      if (line >= 1) {
        result.add(line)
        added++
        if (added >= MAX_LINE_RANGE_EXPANSION) return result
      }
    }
  }
  return result
}

const JS_KEYWORD_LIST = [
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'from',
  'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'of', 'return', 'static',
  'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield',
]

const JS_KEYWORDS = /*#__PURE__*/ new Set(JS_KEYWORD_LIST)

const TS_KEYWORDS = /*#__PURE__*/ new Set([
  ...JS_KEYWORD_LIST,
  'abstract', 'as', 'asserts', 'declare', 'enum', 'implements', 'infer', 'interface',
  'is', 'keyof', 'namespace', 'override', 'private', 'protected', 'public', 'readonly',
  'satisfies', 'type',
])

const TS_TYPES = /*#__PURE__*/ new Set([
  'any', 'bigint', 'boolean', 'never', 'number', 'object', 'string', 'symbol', 'unknown', 'void',
  'Array', 'Date', 'Error', 'Map', 'Promise', 'Record', 'RegExp', 'Set', 'Partial', 'Required', 'Omit', 'Pick',
])

const PY_KEYWORDS = /*#__PURE__*/ new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in',
  'is', 'lambda', 'match', 'case', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
  'try', 'while', 'with', 'yield',
])

const BASH_KEYWORDS = /*#__PURE__*/ new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'until',
  'case', 'esac', 'function', 'return', 'export', 'local', 'readonly', 'set', 'unset', 'shift',
])

const SQL_KEYWORDS = /*#__PURE__*/ new Set([
  'select', 'from', 'where', 'insert', 'into', 'values', 'update', 'set', 'delete',
  'create', 'table', 'alter', 'drop', 'index', 'view', 'join', 'inner', 'left', 'right',
  'full', 'outer', 'on', 'group', 'by', 'order', 'asc', 'desc', 'having', 'limit',
  'offset', 'union', 'all', 'distinct', 'as', 'and', 'or', 'not', 'in', 'is', 'like',
  'between', 'exists', 'case', 'when', 'then', 'else', 'end', 'primary', 'key', 'foreign',
  'references', 'default', 'constraint', 'unique', 'check', 'returning', 'with',
])

const BOOLEANS = /*#__PURE__*/ new Set(['true', 'false', 'null', 'undefined', 'True', 'False', 'None', 'NULL', 'TRUE', 'FALSE'])

function pushToken(line: HighlightLine, type: HighlightTokenType, text: string): void {
  if (!text) return
  const last = line[line.length - 1]
  if (last && last.type === type) {
    last.text += text
  } else {
    line.push({ type, text })
  }
}

function isIdentStart(code: number): boolean {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95 || code === 36
}

function isIdentPart(code: number): boolean {
  return isIdentStart(code) || (code >= 48 && code <= 57)
}

function isDigit(code: number): boolean {
  return code >= 48 && code <= 57
}

function readQuoted(line: string, start: number, quote: string): number {
  let i = start + 1
  while (i < line.length) {
    const ch = line[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === quote) return i + 1
    i++
  }
  return line.length
}

function readNumber(line: string, start: number): number {
  let i = start
  if (line[i] === '0' && (line[i + 1] === 'x' || line[i + 1] === 'X' || line[i + 1] === 'b' || line[i + 1] === 'B' || line[i + 1] === 'o' || line[i + 1] === 'O')) {
    i += 2
    while (i < line.length && /[0-9a-fA-F_]/.test(line[i]!)) i++
    return i
  }
  while (i < line.length && (isDigit(line.charCodeAt(i)) || line[i] === '_')) i++
  if (line[i] === '.' && i + 1 < line.length && isDigit(line.charCodeAt(i + 1))) {
    i++
    while (i < line.length && (isDigit(line.charCodeAt(i)) || line[i] === '_')) i++
  }
  if (line[i] === 'e' || line[i] === 'E') {
    let j = i + 1
    if (line[j] === '+' || line[j] === '-') j++
    if (j < line.length && isDigit(line.charCodeAt(j))) {
      i = j
      while (i < line.length && (isDigit(line.charCodeAt(i)) || line[i] === '_')) i++
    }
  }
  if (line[i] === 'n') i++
  return i
}

function tokenizeJsLike(lines: string[], isTs: boolean): HighlightLine[] {
  const keywords = isTs ? TS_KEYWORDS : JS_KEYWORDS
  const result: HighlightLine[] = []
  let inBlockComment = false
  let inTemplate = false

  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      if (inBlockComment) {
        const end = raw.indexOf('*/', i)
        if (end === -1) {
          pushToken(tokens, 'comment', raw.slice(i))
          i = raw.length
        } else {
          pushToken(tokens, 'comment', raw.slice(i, end + 2))
          i = end + 2
          inBlockComment = false
        }
        continue
      }
      if (inTemplate) {
        let j = i
        let closed = false
        while (j < raw.length) {
          if (raw[j] === '\\') { j += 2; continue }
          if (raw[j] === '`') { j++; closed = true; break }
          j++
        }
        pushToken(tokens, 'string', raw.slice(i, j))
        i = j
        if (closed) inTemplate = false
        continue
      }

      const ch = raw[i]!
      const next = raw[i + 1]
      if (ch === '/' && next === '/') {
        pushToken(tokens, 'comment', raw.slice(i))
        break
      }
      if (ch === '/' && next === '*') {
        const end = raw.indexOf('*/', i + 2)
        if (end === -1) {
          pushToken(tokens, 'comment', raw.slice(i))
          inBlockComment = true
          break
        }
        pushToken(tokens, 'comment', raw.slice(i, end + 2))
        i = end + 2
        continue
      }
      if (ch === '"' || ch === "'") {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '`') {
        let j = i + 1
        let closed = false
        while (j < raw.length) {
          if (raw[j] === '\\') { j += 2; continue }
          if (raw[j] === '`') { j++; closed = true; break }
          j++
        }
        pushToken(tokens, 'string', raw.slice(i, j))
        i = j
        if (!closed) inTemplate = true
        continue
      }
      const code = raw.charCodeAt(i)
      if (isDigit(code) || (ch === '.' && next !== undefined && isDigit(raw.charCodeAt(i + 1)))) {
        const end = readNumber(raw, i)
        pushToken(tokens, 'number', raw.slice(i, end))
        i = end
        continue
      }
      if (isIdentStart(code)) {
        let end = i + 1
        while (end < raw.length && isIdentPart(raw.charCodeAt(end))) end++
        const word = raw.slice(i, end)
        let look = end
        while (look < raw.length && raw[look] === ' ') look++
        if (keywords.has(word)) {
          pushToken(tokens, 'keyword', word)
        } else if (BOOLEANS.has(word)) {
          pushToken(tokens, 'boolean', word)
        } else if (isTs && TS_TYPES.has(word)) {
          pushToken(tokens, 'type', word)
        } else if (raw[look] === '(') {
          pushToken(tokens, 'function', word)
        } else if (i > 0 && raw[i - 1] === '.') {
          pushToken(tokens, 'property', word)
        } else if (word[0] !== undefined && word[0] >= 'A' && word[0] <= 'Z' && /[a-z]/.test(word)) {
          pushToken(tokens, 'type', word)
        } else {
          pushToken(tokens, 'plain', word)
        }
        i = end
        continue
      }
      if ('{}[](),;:.'.includes(ch)) {
        pushToken(tokens, 'punctuation', ch)
        i++
        continue
      }
      if ('+-*/%=<>!&|^~?'.includes(ch)) {
        pushToken(tokens, 'operator', ch)
        i++
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeJson(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      const ch = raw[i]!
      if (ch === '/' && raw[i + 1] === '/') {
        pushToken(tokens, 'comment', raw.slice(i))
        break
      }
      if (ch === '"') {
        const end = readQuoted(raw, i, '"')
        let look = end
        while (look < raw.length && (raw[look] === ' ' || raw[look] === '\t')) look++
        pushToken(tokens, raw[look] === ':' ? 'property' : 'string', raw.slice(i, end))
        i = end
        continue
      }
      if ((ch === '-' && i + 1 < raw.length && isDigit(raw.charCodeAt(i + 1))) || isDigit(raw.charCodeAt(i))) {
        const end = readNumber(raw, ch === '-' ? i + 1 : i)
        pushToken(tokens, 'number', raw.slice(i, end))
        i = end
        continue
      }
      if (isIdentStart(raw.charCodeAt(i))) {
        let end = i + 1
        while (end < raw.length && isIdentPart(raw.charCodeAt(end))) end++
        const word = raw.slice(i, end)
        pushToken(tokens, BOOLEANS.has(word) ? 'boolean' : 'plain', word)
        i = end
        continue
      }
      if ('{}[](),:'.includes(ch)) {
        pushToken(tokens, 'punctuation', ch)
        i++
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeHtml(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  let inComment = false
  let inTag = false

  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      if (inComment) {
        const end = raw.indexOf('-->', i)
        if (end === -1) {
          pushToken(tokens, 'comment', raw.slice(i))
          break
        }
        pushToken(tokens, 'comment', raw.slice(i, end + 3))
        i = end + 3
        inComment = false
        continue
      }
      if (!inTag) {
        if (raw.startsWith('<!--', i)) {
          const end = raw.indexOf('-->', i + 4)
          if (end === -1) {
            pushToken(tokens, 'comment', raw.slice(i))
            inComment = true
            break
          }
          pushToken(tokens, 'comment', raw.slice(i, end + 3))
          i = end + 3
          continue
        }
        if (raw[i] === '<' && (raw[i + 1] === '/' || raw[i + 1] === '!' || isIdentStart(raw.charCodeAt(i + 1)))) {
          let j = i + 1
          if (raw[j] === '/' || raw[j] === '!') j++
          pushToken(tokens, 'punctuation', raw.slice(i, j))
          let nameEnd = j
          while (nameEnd < raw.length && /[a-zA-Z0-9_:-]/.test(raw[nameEnd]!)) nameEnd++
          if (nameEnd > j) pushToken(tokens, 'tag', raw.slice(j, nameEnd))
          i = nameEnd
          inTag = true
          continue
        }
        const nextLt = raw.indexOf('<', i + 1)
        const end = nextLt === -1 ? raw.length : nextLt
        pushToken(tokens, 'plain', raw.slice(i, end))
        i = end
        continue
      }
      // Inside a tag
      const ch = raw[i]!
      if (ch === '>' || (ch === '/' && raw[i + 1] === '>')) {
        const len = ch === '/' ? 2 : 1
        pushToken(tokens, 'punctuation', raw.slice(i, i + len))
        i += len
        inTag = false
        continue
      }
      if (ch === '"' || ch === "'") {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '=') {
        pushToken(tokens, 'operator', ch)
        i++
        continue
      }
      if (/[a-zA-Z0-9_:@.-]/.test(ch)) {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_:@.-]/.test(raw[end]!)) end++
        pushToken(tokens, 'attribute', raw.slice(i, end))
        i = end
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeCss(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  let inComment = false
  let braceDepth = 0

  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      if (inComment) {
        const end = raw.indexOf('*/', i)
        if (end === -1) {
          pushToken(tokens, 'comment', raw.slice(i))
          break
        }
        pushToken(tokens, 'comment', raw.slice(i, end + 2))
        i = end + 2
        inComment = false
        continue
      }
      const ch = raw[i]!
      if (ch === '/' && raw[i + 1] === '*') {
        const end = raw.indexOf('*/', i + 2)
        if (end === -1) {
          pushToken(tokens, 'comment', raw.slice(i))
          inComment = true
          break
        }
        pushToken(tokens, 'comment', raw.slice(i, end + 2))
        i = end + 2
        continue
      }
      if (ch === '"' || ch === "'") {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '{') { braceDepth++; pushToken(tokens, 'punctuation', ch); i++; continue }
      if (ch === '}') { braceDepth = Math.max(0, braceDepth - 1); pushToken(tokens, 'punctuation', ch); i++; continue }
      if (ch === '@') {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_-]/.test(raw[end]!)) end++
        pushToken(tokens, 'keyword', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '-' && raw[i + 1] === '-') {
        let end = i + 2
        while (end < raw.length && /[a-zA-Z0-9_-]/.test(raw[end]!)) end++
        pushToken(tokens, 'variable', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '#' && /[0-9a-fA-F]/.test(raw[i + 1] ?? '')) {
        let end = i + 1
        while (end < raw.length && /[0-9a-fA-F]/.test(raw[end]!)) end++
        pushToken(tokens, braceDepth > 0 ? 'number' : 'tag', raw.slice(i, end))
        i = end
        continue
      }
      if (isDigit(raw.charCodeAt(i))) {
        let end = readNumber(raw, i)
        while (end < raw.length && /[a-zA-Z%]/.test(raw[end]!)) end++
        pushToken(tokens, 'number', raw.slice(i, end))
        i = end
        continue
      }
      if (/[a-zA-Z_-]/.test(ch)) {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_-]/.test(raw[end]!)) end++
        const word = raw.slice(i, end)
        let look = end
        while (look < raw.length && raw[look] === ' ') look++
        if (raw[look] === '(') pushToken(tokens, 'function', word)
        else if (braceDepth > 0 && raw[look] === ':') pushToken(tokens, 'property', word)
        else if (braceDepth === 0) pushToken(tokens, 'tag', word)
        else pushToken(tokens, 'plain', word)
        i = end
        continue
      }
      if (':;,()[]'.includes(ch)) {
        pushToken(tokens, 'punctuation', ch)
        i++
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizePython(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  let tripleQuote: string | null = null

  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      if (tripleQuote) {
        const end = raw.indexOf(tripleQuote, i)
        if (end === -1) {
          pushToken(tokens, 'string', raw.slice(i))
          break
        }
        pushToken(tokens, 'string', raw.slice(i, end + 3))
        i = end + 3
        tripleQuote = null
        continue
      }
      const ch = raw[i]!
      if (ch === '#') {
        pushToken(tokens, 'comment', raw.slice(i))
        break
      }
      if ((raw.startsWith('"""', i) || raw.startsWith("'''", i))) {
        const delim = raw.slice(i, i + 3)
        const end = raw.indexOf(delim, i + 3)
        if (end === -1) {
          pushToken(tokens, 'string', raw.slice(i))
          tripleQuote = delim
          break
        }
        pushToken(tokens, 'string', raw.slice(i, end + 3))
        i = end + 3
        continue
      }
      if (ch === '"' || ch === "'") {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '@') {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_.]/.test(raw[end]!)) end++
        pushToken(tokens, 'attribute', raw.slice(i, end))
        i = end
        continue
      }
      if (isDigit(raw.charCodeAt(i))) {
        const end = readNumber(raw, i)
        pushToken(tokens, 'number', raw.slice(i, end))
        i = end
        continue
      }
      if (isIdentStart(raw.charCodeAt(i))) {
        let end = i + 1
        while (end < raw.length && isIdentPart(raw.charCodeAt(end))) end++
        const word = raw.slice(i, end)
        if (PY_KEYWORDS.has(word)) pushToken(tokens, 'keyword', word)
        else if (BOOLEANS.has(word)) pushToken(tokens, 'boolean', word)
        else if (raw[end] === '(') pushToken(tokens, 'function', word)
        else pushToken(tokens, 'plain', word)
        i = end
        continue
      }
      if ('{}[](),:'.includes(ch)) {
        pushToken(tokens, 'punctuation', ch)
        i++
        continue
      }
      if ('+-*/%=<>!&|^~'.includes(ch)) {
        pushToken(tokens, 'operator', ch)
        i++
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeBash(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      const ch = raw[i]!
      if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]!))) {
        pushToken(tokens, 'comment', raw.slice(i))
        break
      }
      if (ch === '"' || ch === "'") {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '$') {
        let end = i + 1
        if (raw[end] === '{') {
          const close = raw.indexOf('}', end + 1)
          end = close === -1 ? raw.length : close + 1
        } else {
          while (end < raw.length && /[a-zA-Z0-9_?@#*]/.test(raw[end]!)) end++
        }
        pushToken(tokens, 'variable', raw.slice(i, end))
        i = end
        continue
      }
      if (ch === '-' && (i === 0 || /\s/.test(raw[i - 1]!)) && /[a-zA-Z-]/.test(raw[i + 1] ?? '')) {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_-]/.test(raw[end]!)) end++
        pushToken(tokens, 'attribute', raw.slice(i, end))
        i = end
        continue
      }
      if (isIdentStart(raw.charCodeAt(i))) {
        let end = i + 1
        while (end < raw.length && /[a-zA-Z0-9_-]/.test(raw[end]!)) end++
        const word = raw.slice(i, end)
        if (BASH_KEYWORDS.has(word)) pushToken(tokens, 'keyword', word)
        else if (raw[end] === '=') pushToken(tokens, 'variable', word)
        else pushToken(tokens, 'plain', word)
        i = end
        continue
      }
      if ('|&;<>()'.includes(ch)) {
        pushToken(tokens, 'operator', ch)
        i++
        continue
      }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeSql(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  let inBlock = false
  for (const raw of lines) {
    const tokens: HighlightLine = []
    let i = 0
    while (i < raw.length) {
      if (inBlock) {
        const end = raw.indexOf('*/', i)
        if (end === -1) { pushToken(tokens, 'comment', raw.slice(i)); break }
        pushToken(tokens, 'comment', raw.slice(i, end + 2))
        i = end + 2
        inBlock = false
        continue
      }
      const ch = raw[i]!
      if (ch === '-' && raw[i + 1] === '-') {
        pushToken(tokens, 'comment', raw.slice(i))
        break
      }
      if (ch === '/' && raw[i + 1] === '*') {
        const end = raw.indexOf('*/', i + 2)
        if (end === -1) { pushToken(tokens, 'comment', raw.slice(i)); inBlock = true; break }
        pushToken(tokens, 'comment', raw.slice(i, end + 2))
        i = end + 2
        continue
      }
      if (ch === "'" || ch === '"') {
        const end = readQuoted(raw, i, ch)
        pushToken(tokens, 'string', raw.slice(i, end))
        i = end
        continue
      }
      if (isDigit(raw.charCodeAt(i))) {
        const end = readNumber(raw, i)
        pushToken(tokens, 'number', raw.slice(i, end))
        i = end
        continue
      }
      if (isIdentStart(raw.charCodeAt(i))) {
        let end = i + 1
        while (end < raw.length && isIdentPart(raw.charCodeAt(end))) end++
        const word = raw.slice(i, end)
        const lower = word.toLowerCase()
        if (SQL_KEYWORDS.has(lower)) pushToken(tokens, 'keyword', word)
        else if (BOOLEANS.has(word)) pushToken(tokens, 'boolean', word)
        else if (raw[end] === '(') pushToken(tokens, 'function', word)
        else pushToken(tokens, 'plain', word)
        i = end
        continue
      }
      if ('(),;.'.includes(ch)) { pushToken(tokens, 'punctuation', ch); i++; continue }
      if ('=<>!+-*/'.includes(ch)) { pushToken(tokens, 'operator', ch); i++; continue }
      pushToken(tokens, 'plain', ch)
      i++
    }
    result.push(tokens)
  }
  return result
}

function tokenizeYaml(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  for (const raw of lines) {
    const tokens: HighlightLine = []
    const trimmed = raw.trimStart()
    if (trimmed.startsWith('#')) {
      pushToken(tokens, 'comment', raw)
      result.push(tokens)
      continue
    }
    const colon = raw.indexOf(':')
    if (colon > 0 && (raw[colon + 1] === undefined || raw[colon + 1] === ' ' || raw[colon + 1] === '\t')) {
      const lead = raw.slice(0, colon)
      const dash = /^(\s*-\s+)(.+)$/.exec(lead)
      if (dash) {
        pushToken(tokens, 'punctuation', dash[1]!)
        pushToken(tokens, 'property', dash[2]!)
      } else {
        pushToken(tokens, 'property', lead)
      }
      pushToken(tokens, 'punctuation', ':')
      const rest = raw.slice(colon + 1)
      const val = rest.trim()
      if (!val) {
        if (rest) pushToken(tokens, 'plain', rest)
      } else if (val.startsWith('#')) {
        pushToken(tokens, 'comment', rest)
      } else if (/^(?:true|false|null|~)$/i.test(val)) {
        pushToken(tokens, 'boolean', rest)
      } else if (/^-?\d+(?:\.\d+)?$/.test(val)) {
        pushToken(tokens, 'number', rest)
      } else {
        pushToken(tokens, 'string', rest)
      }
    } else {
      pushToken(tokens, 'plain', raw)
    }
    result.push(tokens)
  }
  return result
}

function tokenizeMarkdown(lines: string[]): HighlightLine[] {
  const result: HighlightLine[] = []
  for (const raw of lines) {
    const tokens: HighlightLine = []
    if (/^\s{0,3}#{1,6}\s/.test(raw)) {
      pushToken(tokens, 'keyword', raw)
    } else if (/^\s{0,3}(?:```|~~~)/.test(raw)) {
      pushToken(tokens, 'comment', raw)
    } else if (/^\s{0,3}>/.test(raw)) {
      pushToken(tokens, 'comment', raw)
    } else if (/^\s*[-*+]\s/.test(raw)) {
      const idx = raw.search(/[-*+]/)
      pushToken(tokens, 'plain', raw.slice(0, idx))
      pushToken(tokens, 'punctuation', raw[idx]!)
      pushToken(tokens, 'plain', raw.slice(idx + 1))
    } else {
      pushToken(tokens, 'plain', raw)
    }
    result.push(tokens)
  }
  return result
}

/**
 * Tokenizes source code into per-line structured tokens without producing HTML.
 * Every token text is safe to render directly as DOM textContent.
 */
export function highlightCode(
  code: string,
  language?: string,
  options: HighlightCodeOptions = {},
): HighlightLine[] {
  const normalized = code.replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH
  const lang = normalizeCodeLanguage(language)

  if (lang === 'plain' || normalized.length > maxLength) {
    return lines.map(line => (line ? [{ type: 'plain', text: line }] : []))
  }

  switch (lang) {
    case 'javascript': return tokenizeJsLike(lines, false)
    case 'typescript': return tokenizeJsLike(lines, true)
    case 'json': return tokenizeJson(lines)
    case 'html': return tokenizeHtml(lines)
    case 'css': return tokenizeCss(lines)
    case 'python': return tokenizePython(lines)
    case 'bash': return tokenizeBash(lines)
    case 'sql': return tokenizeSql(lines)
    case 'yaml': return tokenizeYaml(lines)
    case 'markdown': return tokenizeMarkdown(lines)
  }
}
