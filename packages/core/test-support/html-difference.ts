// Also imported by scripts/html-parity.mjs, so keep it free of imports and of syntax that Node cannot strip.

/** Stands for a custom element that carries the class itself, where another adapter renders a plain element. */
export const HOST = 'um-host'

/** Elements that mean nothing by themselves, and the role a custom element needs to replace the others. */
const REPLACEABLE = new Map([
  ['div', []], ['span', []], ['header', []], ['footer', []], ['article', [' role="article"']],
  ['h2', [' aria-level="2"', ' role="heading"']],
])

/** Give a custom element the tag of the reference when that element adds no meaning of its own. */
function matchHosts(actual: string[], expected: string[]): string[] {
  const remaining = [...expected]
  const open: string[] = []
  return actual.map(line => {
    const [, indent, close, attributes, rest] = /^( *)<(\/?)um-host([^>]*)>(.*)$/.exec(line) ?? []
    if (indent === undefined) return line
    if (close) return `${indent}</${open.pop()}>`
    for (const [tag, semantics] of REPLACEABLE) {
      if (!semantics.every(item => attributes?.includes(item))) continue
      const own = semantics.reduce((left, item) => left?.replace(item, ''), attributes)
      const index = remaining.findIndex(other => {
        const [, otherIndent, otherAttributes] = new RegExp(`^( *)<${tag}([^>]*)>`).exec(other) ?? []
        return otherIndent === indent && otherAttributes === own
      })
      if (index < 0) continue
      remaining.splice(index, 1)
      if (!rest) open.push(tag)
      return `${indent}<${tag}${own}>${rest?.replace(HOST, tag)}`
    }
    if (!rest) open.push(HOST)
    return line
  })
}

/** The changed lines from the shared HTML to an adapter's HTML, in order, without line numbers. */
export function htmlDifference(shared: string, adapter: string): string[] {
  const expected = shared.trimEnd().split('\n')
  const after = matchHosts(adapter.trimEnd().split('\n'), expected).map(line => line.trim())
  // One extra wrapper must not turn all of its content into a difference. The closing tags still show what is inside what.
  const before = expected.map(line => line.trim())
  // Length of the longest common subsequence of the lines from each position on.
  const common = Array.from({ length: before.length + 1 }, () => new Uint16Array(after.length + 1))
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      common[i]![j] = before[i] === after[j] ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!)
    }
  }
  const changes: string[] = []
  let i = 0
  let j = 0
  while (i < before.length || j < after.length) {
    if (i < before.length && before[i] === after[j]) { i++; j++ }
    else if (j === after.length || (i < before.length && common[i + 1]![j]! >= common[i]![j + 1]!)) changes.push(`- ${before[i++]}`)
    else changes.push(`+ ${after[j++]}`)
  }
  return changes
}
