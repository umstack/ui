#!/usr/bin/env node
/**
 * Error texts that people read must be plain and say how to fix the problem. The rules are `checkErrorMessage`
 * from @umstack/core. This script finds the texts: defaults in core and every adapter, and the English and
 * Ukrainian examples in the playground. Real exceptions are listed in docs/accessibility/exceptions.json.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkErrorMessage } from '../packages/core/src/error-message.ts'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const packages = ['core', 'web', 'react', 'vue', 'svelte', 'solid', 'angular', 'remix'].map(name => `packages/${name}/src`)
const playground = 'playground/src'

const literal = String.raw`'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|` + '`((?:[^`\\\\]|\\\\.)*)`'
const literals = new RegExp(literal, 'g')
/** Names that always hold an error text, as a property, a default value or a fallback. */
const errorNames = /^(?:required|invalid|opaque|tooShort|tooLong|tooMany|unavailable|unknownCountry|countryRequired|error|errorMessage|errorText|errorLabel|errorContent|loadError|unsupported|noPdfViewer|decimals|whole|otherCurrency|negative|min|max|.*(?:Failed|LoadError|AdapterError|FailedAnnouncement))$/
const named = new RegExp(String.raw`(?:['"]?([\w.]+)['"]?(?:\s*(?::|\?\?|\|\|)\s*|\s+=\s+)(?:(?:${literal})|pick\(\s*(?:${literal})\s*,\s*(?:${literal})\)))`, 'g')
const attributes = /\berror-(?:message|content|label)="([^"]*)"|\b(?:errorMessage|errorLabel|errorContent)="([^"]*)"/g
const problemWords = /\b(?:not valid|invalid|unavailable|not (?:allowed|accepted|supported)|too (?:large|long|short|many|few|small)|could not|cannot|failed|(?:is|are) (?:required|missing)|must be|unable to|went wrong)\b/i
const problemStart = /^(?:could not|cannot|unable to|failed to|something went wrong|clipboard unavailable|не вдалося|неможливо|помилка\s|щось пішло не так)/i

const first = values => values.find(value => value !== undefined)
/** Values inserted at run time read like a word. */
const plain = text => text.replace(/\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, 'X').replace(/\\(['"`])/g, '$1').replace(/\s+/g, ' ').trim()

export function extractErrorMessagesFromSource(file, source) {
  const messages = new Map()
  const inPackage = file.startsWith('packages/')
  const add = (key, raw) => {
    const text = plain(raw)
    // One word is an icon, a state or a slot name. A text that is only a placeholder is checked where it is defined.
    if (/\s/.test(text) && !/^M\d/.test(text) && !messages.has(text)) messages.set(text, { file, key, text })
  }
  for (const match of source.matchAll(named)) {
    const key = match[1].split('.').at(-1)
    if (!errorNames.test(key)) continue
    const texts = [first(match.slice(2, 8)), first(match.slice(8, 11))].filter(text => text !== undefined)
    // In the examples, `error` and `decimals` are also headings of sections, such as "With error".
    for (const text of texts) if (inPackage || /^error[A-Z]|Failed$/.test(key) || /[.!?…]$/.test(text)) add(key, text)
  }
  for (const match of source.matchAll(attributes)) if (!/^\$\{|^\{/.test(first(match.slice(1)))) add('attribute', first(match.slice(1)))
  for (const match of source.matchAll(literals)) {
    const text = plain(first(match.slice(1)))
    const lineStart = source.slice(source.lastIndexOf('\n', match.index) + 1, match.index)
    const returned = inPackage && text.endsWith('.') && /\breturn\b/.test(lineStart)
    if (!/^[\p{Lu}]/u.test(text) || !(returned || (inPackage ? problemWords : problemStart).test(text))) continue
    // Messages for developers, and comments.
    if (/(?:throw new|new \w*Error\(|console\.\w+\()[^\n]{0,60}$/.test(source.slice(Math.max(0, match.index - 80), match.index))) continue
    if (/^\s*(?:\/\/|\/?\*)/.test(lineStart)) continue
    add('text', first(match.slice(1)))
  }
  return [...messages.values()]
}

function* sourceFiles(directory) {
  if (!existsSync(directory)) return
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') yield* sourceFiles(path)
    } else if (/\.(?:ts|tsx|vue|svelte)$/.test(entry.name) && !/\.(?:d|test)\.ts$/.test(entry.name)) yield path
  }
}

/** `checkErrorMessage` knows English and Ukrainian. Other translations follow the English text. */
const otherLanguage = /\/(?:ui-)?locales\/(?!en\.|uk\.)[\w-]+\.ts$/

/** The rules themselves, and texts about components that only describe an error. */
const skipped = new Set([
  'packages/core/src/error-message.ts',
  'playground/src/registry.ts',
  'playground/src/catalog-uk.ts',
])

export function scanErrorMessages(root = repoRoot) {
  const exceptions = JSON.parse(readFileSync(join(root, 'docs/accessibility/exceptions.json'), 'utf8')).errorMessages ?? []
  const unused = new Set(exceptions.map(exception => exception.target))
  const checked = []
  const findings = []
  for (const directory of [...packages, playground]) {
    for (const path of sourceFiles(join(root, directory))) {
      const file = relative(root, path).replaceAll('\\', '/')
      if (skipped.has(file) || otherLanguage.test(file)) continue
      for (const message of extractErrorMessagesFromSource(file, readFileSync(path, 'utf8'))) {
        checked.push(message)
        const { ok, issues } = checkErrorMessage(message.text)
        if (!ok && !unused.delete(`${file}:${message.text}`)) findings.push({ ...message, issues })
      }
    }
  }
  return { ok: !findings.length && !unused.size, checked, findings, unusedExceptions: [...unused] }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { ok, checked, findings, unusedExceptions } = scanErrorMessages()
  for (const { file, key, text, issues } of findings) {
    console.error(`${file} (${key}): "${text}"\n  ${issues.map(issue => issue.detail).join(' ')}`)
  }
  for (const target of unusedExceptions) console.error(`docs/accessibility/exceptions.json: "${target}" is no longer needed. Remove it.`)
  if (!ok) process.exit(1)
  console.log(`Error texts are plain and say how to fix the problem: ${checked.length} checked.`)
}
