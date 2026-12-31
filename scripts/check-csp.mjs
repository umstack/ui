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

const html = 'parses a string as HTML, which Trusted Types blocks; build DOM nodes instead'
const code = 'runs a string as code, which script-src blocks'
const styleElement = 'adds a <style> element, which style-src blocks without a nonce; use a package stylesheet or adoptedStyleSheets'

/** Never allowed in library code. Describe content with `view.ts` in @umstack/core instead: every adapter makes nodes from it. */
const unsafeRules = [
  [/\b(?:inner|outer)HTML\]?\s*\+?=(?!=)/g, html],
  [/\bdangerouslySetInnerHTML\s*=/g, html],
  // React and Vue take it from an object, and the renderer of Angular as a name.
  [/(?<=[{,]\s*)['"]?(?:innerHTML|dangerouslySetInnerHTML)['"]?\s*:/g, html],
  [/\bsetProperty\s*\([^;\n]*?['"](?:inner|outer)HTML['"]/g, html],
  [/\b(?:insertAdjacentHTML|createContextualFragment|setHTMLUnsafe|parseHTMLUnsafe|parseFromString)\s*\(/g, html],
  [/\bdocument\.write(?:ln)?\s*\(/g, html],
  [/(?:^|[\s<])v-html\b/g, html],
  [/\{@html\b/g, html],
  [/\bsrcdoc\]?\s*=(?!=)|\bsetAttribute\s*\(\s*['"]srcdoc['"]/gi, html],
  [/(?<![.\w$])eval\s*\(/g, code],
  [/\bnew\s+Function\s*\(/g, code],
  [/\bcreateElement\s*\(\s*['"]style['"]/g, styleElement],
]

// `element.style.x = …`, `setProperty` and `cssText` are allowed under a strict policy. Only the text of a
// style attribute is blocked: written with setAttribute in the browser, or present in HTML from the server.
const inBrowser = 'writes a style attribute, which style-src blocks in the browser; use a class or an element.style API'
const inServerHtml = 'puts a style attribute in server-rendered HTML, which style-src blocks until the browser code runs'

/** `[pattern, kind, message, applies(path)]`, checked against the framework that owns the file. */
const isAngular = path => /(?:^|\/)angular\/|\.component\.ts$/.test(path)
const isRemix = path => /(?:^|\/)remix\//.test(path)
const isMarkup = path => /\.(?:tsx|vue|svelte)$/.test(path)
const styleRules = [
  [/\bsetAttribute(?:NS)?\s*\([^)]*?['"]style['"]/g, 'style-browser', inBrowser, () => true],
  // Angular writes a static style with setAttribute, and a bound one with element.style.
  [/(?<=\s)style="|(?<=[{,]\s*)['"]?style['"]?\s*:\s*['"`]/g, 'style-browser', inBrowser, isAngular],
  [/\[attr\.style\]/g, 'style-browser', inBrowser, isAngular],
  [/\[(?:style(?:\.[\w.%-]+)?|ngStyle)\]|@HostBinding\s*\(\s*['"]style/g, 'style-server', inServerHtml, isAngular],
  // Remix writes a string with setAttribute, and an object with element.style.
  [/(?<=\s)style=(?:["']|\{(?:[^{}\n]*[?:(|&])?\s*[`'"])/g, 'style-browser', inBrowser, isRemix],
  [/(?<=\s)style=\{(?!(?:[^{}\n]*[?:(|&])?\s*[`'"])/g, 'style-server', inServerHtml, isRemix],
  // The other frameworks use element.style in the browser.
  [/(?<=\s)(?::|v-bind:)?style(?:=["'{]|:[\w-]+(?=[=\s/>]))/g, 'style-server', inServerHtml, path => isMarkup(path) && !isRemix(path)],
  [/<style[\s>]/g, 'unsafe', styleElement, path => path.endsWith('.tsx') || isAngular(path)],
  [/(?<=[{,]\s*)styles\s*:\s*[[`'"]/g, 'unsafe', styleElement, isAngular],
]

/**
 * Finds what a strict policy (`style-src` without 'unsafe-inline', `require-trusted-types-for 'script'`) blocks.
 * It reads text, so a style that travels through a variable or a spread object is not seen.
 */
export function findCspProblems(path, source) {
  const explained = explainedLines(source)
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/[^\n]*|<!--[\s\S]*?-->/g, blank)
  const rules = [
    ...unsafeRules.map(([pattern, message]) => [pattern, 'unsafe', message]),
    ...styleRules.filter(([, , , applies]) => applies(path)),
  ]
  return rules
    .flatMap(([pattern, kind, message]) => [...code.matchAll(pattern)]
      .map(match => ({ line: lineAt(code, match.index), kind, message })))
    .filter(problem => !explained.has(problem.line))
    .sort((a, b) => a.line - b.line || a.kind.localeCompare(b.kind))
}

const styleKinds = { browser: 'style-browser', server: 'style-server' }

/**
 * Checks the `src` folder of every package. `exceptions` maps a path to `{ browser?, server?, reason }`: the exact number of
 * known style attributes. A new one fails, and so does a removed one until the number is lowered.
 */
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
  const exceptions = options.exceptions
    ?? JSON.parse(await readFile(new URL('scripts/csp-exceptions.json', root), 'utf8')).styleAttributes

  const failures = []
  const counts = {}
  const unused = new Set(Object.keys(exceptions))
  await Promise.all(files.map(async ({ file, path }) => {
    const problems = findCspProblems(path, await readFile(file, 'utf8'))
    const exception = exceptions[path]
    unused.delete(path)
    if (exception && !exception.reason?.trim()) failures.push(`${path}: the exception needs a reason`)
    for (const problem of problems) {
      if (problem.kind === 'unsafe') failures.push(`${path}:${problem.line}: ${problem.message}`)
    }
    for (const [name, kind] of Object.entries(styleKinds)) {
      const found = problems.filter(problem => problem.kind === kind)
      const allowed = exception?.[name] ?? 0
      if (found.length) (counts[path] ??= {})[name] = found.length
      if (found.length > allowed) {
        for (const { line, message } of found) failures.push(`${path}:${line}: ${message} (${found.length} found, ${allowed} known)`)
      } else if (found.length < allowed) {
        failures.push(`${path}: only ${found.length} of ${allowed} known style attributes (${name}) are left; lower the number in scripts/csp-exceptions.json`)
      }
    }
  }))
  for (const path of unused) failures.push(`${path}: listed in scripts/csp-exceptions.json but not found`)

  const total = name => Object.values(counts).reduce((sum, count) => sum + (count[name] ?? 0), 0)
  return { checked: files.length, counts, browser: total('browser'), server: total('server'), failures: failures.sort() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await checkCsp(new URL('../', import.meta.url))
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2))
  else if (report.failures.length) console.error(`Blocked by a strict Content Security Policy:\n${report.failures.join('\n')}`)
  else {
    console.log(`Checked ${report.checked} source files: no HTML or code from strings. Known style attributes: `
      + `${report.browser} blocked in the browser, ${report.server} blocked only in server-rendered HTML.`)
  }
  if (report.failures.length) process.exitCode = 1
}
