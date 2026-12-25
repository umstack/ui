/** Name of the function in the preview that stops a loop which holds the page for too long. */
export const LOOP_GUARD = '__umstackLoopGuard'

// A slash after one of these starts a regular expression; after anything else it divides.
const REGEX_BEFORE = /(?:^|[=(,;:!&|?{}[+\-*%~^<>]|\b(?:return|typeof|case|in|of|delete|void|throw|new|do|else))\s*$/
const IDENTIFIER = /[\w$\p{L}\p{N}]/u

/** Returns the index after the string, template, comment or regular expression that starts at `i`, or `i` itself. */
function skipLiteral(code: string, i: number): number {
  const char = code[i]
  if (char === '/' && code[i + 1] === '/') {
    const end = code.indexOf('\n', i)
    return end === -1 ? code.length : end
  }
  if (char === '/' && code[i + 1] === '*') {
    const end = code.indexOf('*/', i + 2)
    return end === -1 ? code.length : end + 2
  }
  if (char === '"' || char === "'") {
    let end = i + 1
    while (end < code.length && code[end] !== char && code[end] !== '\n') end += code[end] === '\\' ? 2 : 1
    return end + 1
  }
  if (char === '`') {
    let end = i + 1
    while (end < code.length && code[end] !== '`') {
      if (code[end] === '$' && code[end + 1] === '{') end = closing(code, end + 1) + 1
      else end += code[end] === '\\' ? 2 : 1
    }
    return end + 1
  }
  if (char === '/' && REGEX_BEFORE.test(code.slice(Math.max(0, i - 40), i))) {
    let inClass = false
    for (let end = i + 1; end < code.length && code[end] !== '\n'; end++) {
      if (code[end] === '\\') end++
      else if (code[end] === '[') inClass = true
      else if (code[end] === ']') inClass = false
      else if (code[end] === '/' && !inClass) return end + 1
    }
  }
  return i
}

/** Returns the index of the bracket that closes the one at `open`. */
function closing(code: string, open: number): number {
  let depth = 0
  for (let i = open; i < code.length;) {
    const next = skipLiteral(code, i)
    if (next !== i) {
      i = next
      continue
    }
    if ('([{'.includes(code[i]!)) depth++
    else if (')]}'.includes(code[i]!) && --depth === 0) return i
    i++
  }
  return code.length
}

/** Splits the head of a `for` loop at its semicolons. */
function splitHead(head: string): string[] {
  const parts: string[] = []
  let start = 0
  for (let i = 0; i < head.length;) {
    const next = skipLiteral(head, i)
    if (next !== i) i = next
    else if ('([{'.includes(head[i]!)) i = closing(head, i) + 1
    else {
      if (head[i] === ';') {
        parts.push(head.slice(start, i))
        start = i + 1
      }
      i++
    }
  }
  return [...parts, head.slice(start)]
}

/**
 * Adds a time check to every `while`, `do…while` and `for (;;)` condition. The preview can share its thread with the
 * site, where nothing else can stop an endless loop. Lines stay in place, so error positions remain right.
 */
export function guardLoops(code: string): string {
  let out = ''
  let copied = 0
  for (let i = 0; i < code.length;) {
    const next = skipLiteral(code, i)
    if (next !== i) {
      i = next
      continue
    }
    const keyword = /^(?:while|for)(?=\s*\()/.exec(code.slice(i, i + 40))?.[0]
    if (!keyword || IDENTIFIER.test(code[i - 1] ?? '') || code[i - 1] === '.' || code[i - 1] === '#') {
      i++
      continue
    }
    const open = code.indexOf('(', i)
    const close = closing(code, open)
    const head = code.slice(open + 1, close)
    let guarded = head
    if (keyword === 'while') guarded = `${LOOP_GUARD}() && (${head})`
    else {
      const parts = splitHead(head)
      if (parts.length === 3) {
        const test = parts[1]!.trim() ? ` && (${parts[1]})` : ''
        guarded = `${parts[0]}; ${LOOP_GUARD}()${test};${parts[2]}`
      }
    }
    out += code.slice(copied, open + 1) + guarded
    copied = close
    i = close
  }
  return out + code.slice(copied)
}
