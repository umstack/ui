import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const reasonPattern = /\bcsp:\s*\w/
const lineAt = (source, index) => source.slice(0, index).split('\n').length
const blank = text => text.replace(/[^\n]/g, ' ')

/** Lines covered by a `csp: <reason>` comment: every line of the comment and the one below it. */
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

const unsafeHtmlRules = [
  [/\.(?:innerHTML|outerHTML)\s*=/g, 'unsafe-html', 'avoid innerHTML/outerHTML (blocked by Trusted Types); build DOM nodes instead'],
  [/\binsertAdjacentHTML\s*\(/g, 'unsafe-html', 'avoid insertAdjacentHTML (blocked by Trusted Types); use DOM APIs instead'],
  [/\bdocument\.write(?:ln)?\s*\(/g, 'unsafe-html', 'avoid document.write/writeln (blocked by Trusted Types)'],
  [/\bdangerouslySetInnerHTML\s*=/g, 'unsafe-html', 'avoid dangerouslySetInnerHTML (blocked by Trusted Types)'],
  [/(?:^|[\s<])v-html\b/g, 'unsafe-html', 'avoid Vue v-html (blocked by Trusted Types)'],
  [/\{@html\b/g, 'unsafe-html', 'avoid Svelte {@html} (blocked by Trusted Types)'],
  [/\[innerHTML\]\s*=/g, 'unsafe-html', 'avoid Angular [innerHTML] (blocked by Trusted Types)'],
  [/\bcreateContextualFragment\s*\(/g, 'unsafe-html', 'avoid Range.createContextualFragment (blocked by Trusted Types)'],
  [/(?<![.\w$])\beval\s*\(/g, 'unsafe-html', 'avoid eval() (blocked by strict CSP script-src)'],
  [/\bnew\s+Function\s*\(/g, 'unsafe-html', 'avoid new Function() (blocked by strict CSP script-src)'],
]

const inlineStyleRules = [
  [/\bsetAttribute\s*\(\s*['"]style['"]/g, 'inline-style-attr', 'avoid setAttribute("style", ...) (blocked by style-src-attr)'],
  [/\.style\.cssText\s*=/g, 'inline-style-attr', 'avoid element.style.cssText (blocked by style-src-attr)'],
  [/(?:^|[\s<])(?::|v-bind:)?style\s*=/g, 'inline-style-attr', 'inline style attribute/binding emits style="" under strict CSP'],
  [/(?:^|[\s<])style:[a-zA-Z_-][\w-]*\s*=/g, 'inline-style-attr', 'Svelte style: directive emits inline style="" under strict CSP'],
  [/(?:^|[\s<])\[style(?:\.[a-zA-Z_-][\w.-]*)?\]\s*=/g, 'inline-style-attr', 'Angular [style] binding emits inline style under strict CSP'],
  [/\bhost\s*:\s*\{[^}]*\bstyle\s*:/g, 'inline-style-attr', 'Angular host style metadata emits inline style="" on the host element'],
]

/**
 * Scans a source file for Trusted Types / unsafe HTML sinks and inline style
 * attributes that conflict with strict Content Security Policy.
 */
export function findCspProblems(filename, source) {
  const explained = explainedLines(source)
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/[^\n]*|<!--[\s\S]*?-->/g, blank)
  const allRules = [...unsafeHtmlRules, ...inlineStyleRules]
  const raw = []
  for (const [pattern, kind, message] of allRules) {
    for (const match of code.matchAll(pattern)) {
      const line = lineAt(code, match.index)
      if (explained.has(line)) continue
      raw.push({ line, kind, message })
    }
  }
  // Deduplicate same-line findings of the same kind (for example two [style.*] on one tag still count individually if distinct columns, so keep per match).
  raw.sort((a, b) => a.line - b.line || a.kind.localeCompare(b.kind))
  return raw
}

async function loadExceptions(root) {
  const file = new URL('scripts/csp-exceptions.json', root)
  try {
    const raw = JSON.parse(await readFile(file, 'utf8'))
    return raw.inlineStyleAttributes ?? {}
  } catch {
    return {}
  }
}

export async function checkCsp(root, options = {}) {
  const packages = new URL('packages/', root)
  const listed = await Promise.all((await readdir(packages)).map(async name => {
    const directory = new URL(`${name}/src/`, packages)
    return readdir(directory, { recursive: true, withFileTypes: true }).catch(() => [])
  }))
  const files = listed.flat().filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .map(file => ({ file, path: relative(fileURLToPath(root), file).replaceAll('\\', '/') }))
    .filter(({ path }) => /\.(?:tsx?|mjs|js|vue|svelte)$/.test(path) && !/__tests__|\.test\.|\.d\.ts$/.test(path))
    .sort((a, b) => a.path.localeCompare(b.path))

  const exceptions = options.exceptions ?? await loadExceptions(root)
  const unsafeHtmlFailures = []
  const inlineStyleFailures = []
  const staleExceptions = []
  const exceptedCounts = {}

  for (const { file, path } of files) {
    const source = await readFile(file, 'utf8')
    const problems = findCspProblems(path, source)
    const htmlProblems = problems.filter(problem => problem.kind === 'unsafe-html')
    const styleProblems = problems.filter(problem => problem.kind === 'inline-style-attr')

    for (const problem of htmlProblems) {
      unsafeHtmlFailures.push(`${path}:${problem.line}: [${problem.kind}] ${problem.message}`)
    }

    const exception = exceptions[path]
    if (styleProblems.length > 0) {
      if (exception && typeof exception.max === 'number' && exception.reason) {
        exceptedCounts[path] = styleProblems.length
        if (styleProblems.length > exception.max) {
          inlineStyleFailures.push(
            `${path}: found ${styleProblems.length} inline style attributes (exception allows at most ${exception.max})`,
          )
        }
      } else {
        for (const problem of styleProblems) {
          inlineStyleFailures.push(`${path}:${problem.line}: [${problem.kind}] ${problem.message}`)
        }
      }
    } else if (exception) {
      staleExceptions.push(`${path}: listed in scripts/csp-exceptions.json but has 0 inline style attributes`)
    }
  }

  const fileSet = new Set(files.map(item => item.path))
  for (const path of Object.keys(exceptions)) {
    if (!fileSet.has(path)) {
      staleExceptions.push(`${path}: listed in scripts/csp-exceptions.json but file no longer exists`)
    }
  }

  return {
    checked: files.length,
    unsafeHtmlFailures,
    inlineStyleFailures,
    staleExceptions,
    exceptedFileCount: Object.keys(exceptedCounts).length,
    exceptedInlineStyleCount: Object.values(exceptedCounts).reduce((sum, count) => sum + count, 0),
    failures: [...unsafeHtmlFailures, ...inlineStyleFailures, ...staleExceptions],
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await checkCsp(new URL('../', import.meta.url))
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2))
    if (report.failures.length) process.exitCode = 1
  } else if (report.failures.length) {
    console.error(`Strict CSP / Trusted Types violations:\n${report.failures.join('\n')}\n`
      + 'Avoid unsafe HTML sinks completely; move inline styles to CSS classes or document justified exceptions.')
    process.exitCode = 1
  } else {
    console.log(
      `Checked strict CSP & Trusted Types in ${report.checked} source files `
      + `(0 unsafe HTML sinks; ${report.exceptedInlineStyleCount} tracked legacy inline style bindings across ${report.exceptedFileCount} files).`,
    )
  }
}
