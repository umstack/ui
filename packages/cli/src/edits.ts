/** Replaces the source text between two offsets. Edits of one file must not overlap. */
export interface Edit {
  start: number
  end: number
  text: string
}

export function applyEdits(source: string, edits: readonly Edit[]): string {
  let result = ''
  let position = 0
  for (let edit of inOrder(edits)) {
    result += source.slice(position, edit.start) + edit.text
    position = edit.end
  }
  return result + source.slice(position)
}

export function lineAt(source: string, offset: number): number {
  let line = 1
  for (let i = source.indexOf('\n'); i !== -1 && i < offset; i = source.indexOf('\n', i + 1)) line++
  return line
}

/** Describes edits as removed and added lines, with the line numbers of the source. */
export function describeEdits(source: string, edits: readonly Edit[]): string[] {
  let output: string[] = []
  for (let hunk of groupByLine(source, edits)) {
    let before = source.slice(hunk.start, hunk.end).split(/\r?\n/)
    let shifted = hunk.edits.map((edit) => ({ ...edit, start: edit.start - hunk.start, end: edit.end - hunk.start }))
    let after = applyEdits(source.slice(hunk.start, hunk.end), shifted).split(/\r?\n/)
    let number = lineAt(source, hunk.start)
    before.forEach((line, index) => output.push(`${String(number + index).padStart(5)} - ${line}`))
    after.forEach((line) => output.push(`      + ${line}`))
  }
  return output
}

interface Hunk {
  start: number
  end: number
  edits: Edit[]
}

function groupByLine(source: string, edits: readonly Edit[]): Hunk[] {
  let hunks: Hunk[] = []
  for (let edit of inOrder(edits)) {
    let start = source.lastIndexOf('\n', edit.start - 1) + 1
    let next = source.indexOf('\n', edit.end)
    let end = next === -1 ? source.length : next
    let last = hunks.at(-1)
    if (last && start <= last.end) {
      last.end = Math.max(last.end, end)
      last.edits.push(edit)
    } else {
      hunks.push({ start, end, edits: [edit] })
    }
  }
  return hunks
}

function inOrder(edits: readonly Edit[]): Edit[] {
  return [...edits].sort((a, b) => a.start - b.start || a.end - b.end)
}
