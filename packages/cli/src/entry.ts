import { posix } from 'node:path'
import type { Edit } from './edits'
import { CORE_CSS } from './styles'
import { parseSource } from './syntax'

export interface EntryPlan {
  edits: Edit[]
  lines: string[]
}

export interface EntryImports {
  /** Module that loads the shared styles, or `undefined` when another file already loads them. */
  styles: '@umstack/core/css' | '@umstack/web' | undefined
  /** Path of the theme file from the folder of the entry, or `undefined` when it is already loaded. */
  theme: string | undefined
}

export const EDITABLE_ENTRY = /\.(?:[cm]?[jt]sx?|css)$/

const loadsStyles = (specifier: string): boolean => CORE_CSS.test(specifier) || specifier === '@umstack/web'
/** Comments that speak about the next line, so nothing may come between. */
const NEXT_LINE_COMMENT = /@ts-(?:expect-error|ignore)|disable-next-line|webpackIgnore|@vite-ignore/

/** Adds the imports to a script or a stylesheet, or says why that is not possible. */
export function planEntry(path: string, source: string, imports: EntryImports): EntryPlan | { error: string } {
  const eol = source.includes('\r\n') ? '\r\n' : '\n'
  const place = path.endsWith('.css') ? findCssPlace(source) : findScriptPlace(path, source)
  if ('error' in place) return place
  const quote = place.quote
  const write = path.endsWith('.css')
    ? (specifier: string) => `@import ${quote}${specifier}${quote};`
    : (specifier: string) => `import ${quote}${specifier}${quote}${place.semicolon ? ';' : ''}`

  const lines = [imports.styles, imports.theme].filter(item => item !== undefined).map(write)
  if (lines.length === 0) return { edits: [], lines }
  // The theme belongs directly after shared styles that are already there.
  const at = imports.styles === undefined && place.afterStyles !== undefined ? place.afterStyles : place.start
  const text = at.newLineBefore ? lines.map(line => `${eol}${line}`).join('') : lines.map(line => `${line}${eol}`).join('')
  return { edits: [{ start: at.offset, end: at.offset, text }], lines }
}

interface Place {
  offset: number
  /** The offset is the end of a line rather than the start of one. */
  newLineBefore: boolean
}

interface EntryPlace {
  start: Place
  afterStyles: Place | undefined
  quote: string
  semicolon: boolean
}

function findScriptPlace(path: string, source: string): EntryPlace | { error: string } {
  const parsed = parseSource(path, source)
  if (!parsed.ok) return { error: parsed.message }
  const { body } = parsed.program
  const directives = body.filter(statement => 'directive' in statement && typeof statement.directive === 'string')
  const imports = body.filter(statement => statement.type === 'ImportDeclaration')
  const styles = imports.find(statement => loadsStyles(statement.source.value))
  const sample = imports[0]
  const style = {
    quote: sample ? source[sample.source.start]! : "'",
    semicolon: sample ? source[sample.end - 1] === ';' : false,
    afterStyles: styles && { offset: styles.end, newLineBefore: true },
  }

  const first = body[directives.length]
  const last = directives.at(-1)
  if (!first) {
    if (last) return { ...style, start: { offset: last.end, newLineBefore: true } }
    return { ...style, start: { offset: source.length, newLineBefore: source !== '' && !source.endsWith('\n') } }
  }
  let offset = first.start
  const leading = parsed.comments.filter(comment => comment.start >= (last?.end ?? 0) && comment.end <= first.start)
  for (const comment of leading.reverse()) {
    if (!NEXT_LINE_COMMENT.test(comment.value)) break
    offset = comment.start
  }
  const lineStart = source.lastIndexOf('\n', offset - 1) + 1
  const before = source.slice(lineStart, offset)
  if (/^[\uFEFF\s]*$/.test(before)) return { ...style, start: { offset: before.startsWith('\uFEFF') ? lineStart + 1 : lineStart, newLineBefore: false } }
  return { ...style, start: { offset, newLineBefore: false } }
}

/** The offset after white space and comments. */
function skipCssComments(source: string, from: number): number {
  let at = from
  while (true) {
    while (/\s/.test(source.charAt(at))) at++
    if (!source.startsWith('/*', at)) return at
    const end = source.indexOf('*/', at + 2)
    if (end === -1) return source.length
    at = end + 2
  }
}

function findCssPlace(source: string): EntryPlace {
  const statement = /(@charset|@layer|@import)((?:"[^"]*"|'[^']*'|\([^)]*\)|[^;{"'(])*);/y
  const next = (from: number): RegExpExecArray | null => {
    statement.lastIndex = skipCssComments(source, from)
    return statement.exec(source)
  }
  const first = source.startsWith('\uFEFF') ? 1 : 0
  let end: number | undefined
  let afterStyles: Place | undefined
  let quote = "'"
  for (let match = next(first); match; match = next(end)) {
    end = statement.lastIndex
    if (match[1] !== '@import') continue
    const target = /(['"])([^'"]*)\1/.exec(match[2]!)
    if (!target) continue
    quote = target[1]!
    if (loadsStyles(target[2]!)) afterStyles = { offset: end, newLineBefore: true }
  }
  const start: Place = end === undefined
    ? { offset: first, newLineBefore: false }
    : { offset: end, newLineBefore: true }
  return { start, afterStyles, quote, semicolon: true }
}

/** The path that one project file uses to import another. Both paths use `/`. */
export function importPath(from: string, to: string): string {
  const path = posix.relative(posix.dirname(from), to)
  return path.startsWith('.') ? path : `./${path}`
}
