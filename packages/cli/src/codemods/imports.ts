import type { ImportDeclaration, ImportSpecifier } from 'oxc-parser'
import type { Edit } from '../edits'
import type { ParsedFile } from '../syntax'

/**
 * Moves some names of an import to another package. Names that stay keep their lines, order and comments.
 * `null` drops a name that the new code no longer needs.
 */
export function importEdits(
  source: string,
  file: ParsedFile,
  statement: ImportDeclaration,
  target: string,
  moved: ReadonlyMap<ImportSpecifier, string | null>,
): Edit[] {
  const specifiers = statement.specifiers.filter(specifier => specifier.type === 'ImportSpecifier')
  const from = statement.source
  const quote = source[from.start] ?? "'"
  const names = specifiers.map(specifier => moved.get(specifier)).filter(name => typeof name === 'string')
  const edits: Edit[] = []

  // Every name moves, so the statement keeps its shape and only names the new package.
  if (names.length === statement.specifiers.length) {
    for (const specifier of specifiers) {
      const { start, end } = specifier
      const text = moved.get(specifier)!
      if (source.slice(start, end) !== text) edits.push({ start, end, text })
    }
    return [...edits, { start: from.start, end: from.end, text: `${quote}${target}${quote}` }]
  }

  const { start, end } = statement
  const added = names.length === 0 ? '' : `import { ${names.join(', ')} } from ${quote}${target}${quote}${source[end - 1] === ';' ? ';' : ''}`
  if (specifiers.length === statement.specifiers.length && specifiers.every(specifier => moved.has(specifier))) {
    return [{ start, end, text: added }]
  }

  for (let first = 0; first < specifiers.length; first++) {
    if (!moved.has(specifiers[first]!)) continue
    let last = first
    while (last + 1 < specifiers.length && moved.has(specifiers[last + 1]!)) last++
    const next = specifiers[last + 1]
    const range = next
      ? { start: specifiers[first]!.start, end: next.start }
      : { start: specifiers[first - 1]!.end, end: specifiers[last]!.end }
    edits.push(...removeAroundComments(source, file, range))
    first = last
  }
  if (added) {
    const newline = source.includes('\r\n') ? '\r\n' : '\n'
    const lineEnd = source.indexOf('\n', end)
    const rest = source.slice(end, lineEnd === -1 ? source.length : lineEnd).trimEnd()
    // A comment after the statement belongs to it, so the new import goes below.
    const at = /^\s*(?:\/\/.*)?$/.test(rest) ? end + rest.length : end
    edits.push({ start: at, end: at, text: `${newline}${added}` })
  }
  return edits
}

/** Deletes a range but keeps the comments in it. */
function removeAroundComments(source: string, file: ParsedFile, range: { start: number; end: number }): Edit[] {
  const edits: Edit[] = []
  let position = range.start
  for (const comment of file.comments) {
    const { start, end } = comment
    if (start < range.start || end > range.end) continue
    if (start > position) edits.push({ start: position, end: start, text: '' })
    // A line comment needs its line break, or it would swallow the code after it.
    position = comment.type === 'Line' ? source.indexOf('\n', end) + 1 : end
  }
  if (position < range.end) edits.push({ start: position, end: range.end, text: '' })
  return edits
}
