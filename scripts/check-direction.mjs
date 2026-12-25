import { readFile, readdir } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const reasonPattern = /\brtl:\s*\w/

/** Lines covered by an `rtl: <reason>` comment: every line of the comment and the one below it. */
function explainedLines(source) {
  const lines = new Set()
  for (const comment of source.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->/g)) {
    if (!reasonPattern.test(comment[0])) continue
    const first = lineAt(source, comment.index)
    const last = lineAt(source, comment.index + comment[0].length)
    for (let line = first; line <= last + 1; line++) lines.add(line)
  }
  return lines
}

const lineAt = (source, index) => source.slice(0, index).split('\n').length
const blank = text => text.replace(/[^\n]/g, ' ')

/** Splits on spaces or commas that are not inside parentheses. */
function parts(value, separator = /\s/) {
  const result = []
  let depth = 0
  let current = ''
  for (const char of value.trim()) {
    if (char === '(') depth++
    if (char === ')') depth--
    if (depth === 0 && separator.test(char)) {
      if (current.trim()) result.push(current.trim())
      current = ''
    } else current += char
  }
  if (current.trim()) result.push(current.trim())
  return result
}

const isZero = value => /^[-+]?0(?:\.0+)?(?:px|%|r?em)?$/.test(value)

/** Text between the parentheses of each `name(` call. */
function callArguments(value, name) {
  const found = []
  for (const match of value.matchAll(new RegExp(`(?<![\\w-])${name}\\(`, 'g'))) {
    let depth = 1
    let end = match.index + match[0].length
    const start = end
    for (; end < value.length && depth; end++) {
      if (value[end] === '(') depth++
      if (value[end] === ')') depth--
    }
    found.push(value.slice(start, end - 1))
  }
  return found
}

function cssProblem(property, value, customProperties) {
  const physicalSide = /(?<![\w-])(?:left|right)(?![\w-])/

  // Centring is the one physical offset that means the same thing in both directions.
  if (/^(?:left|right)$/.test(property)) {
    return value === '50%' ? undefined : `use inset-inline-start or inset-inline-end instead of ${property}`
  }
  if (/^(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-|$)/.test(property)
    || /^border-(?:top|bottom)-(?:left|right)-radius$/.test(property)) {
    return `use the logical form of ${property}`
  }
  if (/^(?:margin|padding|inset|border-width|border-style|border-color|scroll-margin|scroll-padding)$/.test(property)) {
    const [, right, , left] = parts(value)
    return left !== undefined && left !== right ? `${property} has different left and right values` : undefined
  }
  if (property === 'border-radius' && !value.includes('/')) {
    const [topLeft, topRight = topLeft, bottomRight = topLeft, bottomLeft = topRight] = parts(value)
    return topLeft !== topRight || bottomRight !== bottomLeft
      ? 'border-radius has different left and right corners' : undefined
  }
  if (/^inset-inline(?:-start|-end)?$/.test(property) && /^50%$/.test(value)) {
    return 'center with left: 50%; a translate of -50% moves the same way in both directions'
  }
  if (/^(?:text-align|float|clear|caption-side|transform-origin|object-position|background-position|background|mask-position)$/
    .test(property) && physicalSide.test(value.replace(/\([^()]*\)/g, ''))) {
    return `use start/end or var(--um-side-start) instead of left/right in ${property}`
  }
  if (/^transition(?:-property)?$/.test(property) && physicalSide.test(value)) {
    return `${property} names a physical side`
  }
  if (/^(?:position-area|position-try-fallbacks)$/.test(property)
    && /(?<![\w-])(?:span-)?(?:self-)?(?:inline|left|right|x)(?:-start|-end)?(?![\w-])/.test(value)) {
    return `use var(--um-side-*) or var(--um-span-*) in ${property}; flow-relative keywords follow the page, not the nearest dir`
  }

  for (const name of ['linear-gradient', 'repeating-linear-gradient']) {
    for (const args of callArguments(value, name)) {
      const [line] = parts(args, /,/)
      const angle = /^(-?[\d.]+)deg$/.exec(line)
      if (/^to\b/.test(line) ? physicalSide.test(line) : angle && Number(angle[1]) % 180 !== 0) {
        return 'gradient line is physical; use to var(--um-side-end) or multiply the angle by var(--um-inline-sign)'
      }
    }
  }

  const directional = (length, depth = 0) => {
    if (length === undefined || isZero(length) || length === '-50%' || length.includes('--um-inline-sign')) return true
    const variable = /^var\((--[\w-]+)(?:,[^)]*)?\)$/.exec(length)
    const definitions = variable && customProperties.get(variable[1])
    return Boolean(definitions && depth < 4 && definitions.every(definition => directional(definition, depth + 1)))
  }
  const shifts = property === 'translate' && value !== 'none' ? [parts(value)[0]]
    : property === 'transform' ? ['translate', 'translateX', 'translate3d']
      .flatMap(name => callArguments(value, name).map(args => parts(args, /,/)[0])) : []
  if (shifts.some(shift => !directional(shift))) {
    return 'multiply the horizontal translate by var(--um-inline-sign)'
  }
  return undefined
}

function cssProblems(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, blank)
  const declarations = [...code.matchAll(/(?<=^|[{};\s])(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+?)\s*(?=[;}])/g)]
    .map(match => ({ index: match.index, property: match[1], value: match[2].replace(/\s*!important$/, '') }))
  const customProperties = new Map()
  for (const { property, value } of declarations) {
    if (property.startsWith('--')) customProperties.set(property, [...customProperties.get(property) ?? [], value])
  }
  return declarations.flatMap(({ index, property, value }) => {
    const message = cssProblem(property, value, customProperties)
    if (!message) return []
    const first = lineAt(code, index)
    return [{ line: first, last: first + value.split('\n').length - 1, message }]
  })
}

const scriptRules = [
  [/[=!]==?\s*['"]rtl['"]|['"]rtl['"]\s*[=!]==?/g, 'use isRtl() from @umstack/core'],
  // Math.abs(element.scrollLeft) is the distance from the start in both directions.
  [/(?<!Math\.abs\([\w.]*)\bscrollLeft\b|\boffsetLeft\b|\bstyle\.(?:left|right)\b/g, 'physical horizontal position'],
  [/\b(?:margin|padding|border)-?(?:left|right|Left|Right)\b/g, 'use the logical property'],
]

function scriptProblems(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/[^\n]*|<!--[\s\S]*?-->/g, blank)
  const found = scriptRules.flatMap(([pattern, message]) =>
    [...code.matchAll(pattern)].map(match => ({ line: lineAt(code, match.index), message })))
  // Arrow handling is judged once per file: it reads the direction, takes it as `rtl`, or says why not.
  const arrow = /['"]Arrow(?:Left|Right)['"]/.exec(code)
  if (arrow && !/\b(?:isRtl|inlineArrowStep)\(|\brtl\b/.test(code) && !/\brtl:[^\n]*\barrows?\b/.test(source)) {
    found.push({ line: lineAt(code, arrow.index), message: 'use inlineArrowStep() or isRtl() from @umstack/core' })
  }
  return found.map(problem => ({ ...problem, last: problem.line }))
}

/**
 * Finds rules that treat left and right as fixed sides without saying why.
 * An `rtl: <reason>` comment on the same line or just above it accepts that rule and
 * any flagged lines that follow it without a gap.
 */
export function findDirectionProblems(filename, source) {
  const explained = explainedLines(source)
  const styles = extname(filename) === '.css'
  const problems = (styles ? cssProblems(source) : scriptProblems(source)).toSorted((a, b) => a.line - b.line)
  return problems.flatMap(({ line, last, message }) => {
    for (let current = line; current <= last; current++) {
      if (!explained.has(current)) continue
      explained.add(last + 1)
      return []
    }
    return [{ line, message }]
  })
}

export async function checkDirection(root) {
  const packages = new URL('packages/', root)
  const listed = await Promise.all((await readdir(packages)).map(async name => {
    const directory = new URL(`${name}/src/`, packages)
    return readdir(directory, { recursive: true, withFileTypes: true }).catch(() => [])
  }))
  const files = listed.flat().filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .map(file => ({ file, path: relative(fileURLToPath(root), file).replaceAll('\\', '/') }))
    .filter(({ path }) => /\.(?:css|tsx?|vue|svelte)$/.test(path) && !/__tests__|\.test\.|\.d\.ts$/.test(path)
      && path !== 'packages/core/src/direction.ts')
  const failures = await Promise.all(files.map(async ({ file, path }) =>
    findDirectionProblems(path, await readFile(file, 'utf8'))
      .map(({ line, message }) => `${path}:${line}: ${message}`)))
  return { checked: files.length, failures: failures.flat() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { checked, failures } = await checkDirection(new URL('../', import.meta.url))
  if (failures.length) {
    console.error(`Physical left/right rules without a reason:\n${failures.join('\n')}\n`
      + 'Follow the reading direction, or explain the exception with an `rtl: <reason>` comment.')
    process.exitCode = 1
  } else console.log(`Checked reading direction in ${checked} source files.`)
}
