import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SLAVIC_LOCALES = new Set(['uk', 'pl'])
const SLAVIC_FORMS = ['one', 'few', 'many', 'other']
const BASE_PLURAL_FORMS = ['one', 'other']
const COMPONENT_PACKAGES = ['core', 'web', 'react', 'vue', 'svelte', 'solid', 'angular', 'remix']

const lineAt = (source, index) => source.slice(0, index).split('\n').length
const blank = text => text.replace(/[^\n]/g, ' ')
/** Blank out comments and keep every line number. Strings are matched first, so `'image/*'` does not open a comment. */
const withoutComments = source => source.replace(
  /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/[^\n]*|<!--[\s\S]*?-->/g,
  text => /^['"]/.test(text) ? text : blank(text),
)

/** Parse `LocalizedMessages` in `packages/core/src/i18n/keys.ts` into key -> kind ('string' | 'plural'). */
export function parseMessageKeys(keysSource) {
  const keys = new Map()
  const block = /export interface LocalizedMessages\s*\{([\s\S]*?)\n[ \t]*\}/.exec(keysSource)
  if (!block) throw new Error('Could not locate LocalizedMessages interface in keys.ts')
  for (const match of block[1].matchAll(/readonly\s+['"]([^'"]+)['"]\s*:\s*(string|PluralMessage)\b/g)) {
    keys.set(match[1], match[2] === 'PluralMessage' ? 'plural' : 'string')
  }
  return keys
}

function unescapeJsString(raw) {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\')
}

function extractPlaceholders(text) {
  const names = new Set()
  for (const match of text.matchAll(/\{(\w+)\}/g)) names.add(match[1])
  return names
}

/** Parse a `defineLocale('xx', ...)` file (inline object or referenced `const xxMessages = { ... }`) into `{ locale, entries }`. */
export function parseLocalePack(source) {
  const code = withoutComments(source)
  let locale
  let bodyStart

  const inlineHeader = /defineLocale(?:<[^>]+>)?\(\s*['"]([^'"]+)['"]\s*,\s*\{/.exec(code)
  if (inlineHeader) {
    locale = inlineHeader[1]
    bodyStart = inlineHeader.index + inlineHeader[0].length
  } else {
    const refCall = /defineLocale(?:<[^>]+>)?\(\s*['"]([^'"]+)['"]\s*,\s*(\w+)\s*\)/.exec(code)
    if (!refCall) return null
    locale = refCall[1]
    const varName = refCall[2]
    const decl = new RegExp(`(?:export\\s+)?const\\s+${varName}\\b[^=]*=\\s*\\{`).exec(code)
    if (!decl) return null
    bodyStart = decl.index + decl[0].length
  }

  const body = code.slice(bodyStart)
  const entries = new Map()

  let i = 0
  while (i < body.length) {
    // Skip whitespace & commas
    while (i < body.length && /[\s,]/.test(body[i])) i++
    if (i >= body.length || body[i] === '}') break

    const keyMatch = /^['"]([^'"]+)['"]\s*:\s*/.exec(body.slice(i))
    if (!keyMatch) {
      i++
      continue
    }
    const key = keyMatch[1]
    const line = lineAt(code, bodyStart + i)
    i += keyMatch[0].length

    const rest = body.slice(i)
    if (rest.startsWith("'") || rest.startsWith('"')) {
      const quote = rest[0]
      let end = 1
      while (end < rest.length) {
        if (rest[end] === '\\') { end += 2; continue }
        if (rest[end] === quote) break
        end++
      }
      const value = unescapeJsString(rest.slice(1, end))
      entries.set(key, { kind: 'string', value, line })
      i += end + 1
    } else if (rest.startsWith('{')) {
      let depth = 0
      let end = 0
      let inStr = null
      while (end < rest.length) {
        const ch = rest[end]
        if (inStr) {
          if (ch === '\\') { end += 2; continue }
          if (ch === inStr) inStr = null
        } else if (ch === "'" || ch === '"') {
          inStr = ch
        } else if (ch === '{') {
          depth++
        } else if (ch === '}') {
          depth--
          if (depth === 0) { end++; break }
        }
        end++
      }
      const objText = rest.slice(1, end - 1)
      const forms = new Map()
      for (const formMatch of objText.matchAll(/\b(zero|one|two|few|many|other)\s*:\s*(['"])((?:\\.|(?!\2).)*)\2/g)) {
        forms.set(formMatch[1], unescapeJsString(formMatch[3]))
      }
      entries.set(key, { kind: 'plural', forms, line })
      i += end
    } else {
      i++
    }
  }

  return { locale, entries }
}

/** Validate all built-in locale packs against `LocalizedMessages` and English placeholders. */
export async function checkLocalePacks(root) {
  const keysPath = fileURLToPath(new URL('packages/core/src/i18n/keys.ts', root))
  const keys = parseMessageKeys(await readFile(keysPath, 'utf8'))
  const localesDir = fileURLToPath(new URL('packages/core/src/locales', root))
  const files = (await readdir(localesDir)).filter(name => name.endsWith('.ts')).sort()

  const packs = new Map()
  const failures = []

  for (const file of files) {
    const abs = join(localesDir, file)
    const rel = `packages/core/src/locales/${file}`
    const parsed = parseLocalePack(await readFile(abs, 'utf8'))
    if (!parsed) {
      failures.push(`${rel}:1: could not parse defineLocale(...) catalog`)
      continue
    }
    packs.set(parsed.locale, { rel, ...parsed })
  }

  const english = packs.get('en')
  if (!english) {
    failures.push('packages/core/src/locales/en.ts: missing English base locale pack')
  }

  for (const { rel, locale, entries } of packs.values()) {
    for (const [key, expectedKind] of keys) {
      const entry = entries.get(key)
      if (!entry) {
        failures.push(`${rel}: missing translation for key "${key}"`)
        continue
      }
      if (entry.kind !== expectedKind) {
        failures.push(`${rel}:${entry.line}: key "${key}" must be a ${expectedKind} entry`)
        continue
      }
      if (expectedKind === 'string') {
        if (!entry.value.trim()) {
          failures.push(`${rel}:${entry.line}: key "${key}" has an empty translation`)
        }
        if (english && locale !== 'en') {
          const enEntry = english.entries.get(key)
          if (enEntry?.kind === 'string') {
            const expectedVars = extractPlaceholders(enEntry.value)
            const actualVars = extractPlaceholders(entry.value)
            for (const name of expectedVars) {
              if (!actualVars.has(name)) {
                failures.push(`${rel}:${entry.line}: key "${key}" is missing placeholder "{${name}}"`)
              }
            }
            for (const name of actualVars) {
              if (!expectedVars.has(name)) {
                failures.push(`${rel}:${entry.line}: key "${key}" has unexpected placeholder "{${name}}"`)
              }
            }
          }
        }
      } else {
        const requiredForms = SLAVIC_LOCALES.has(locale) ? SLAVIC_FORMS : BASE_PLURAL_FORMS
        for (const form of requiredForms) {
          const text = entry.forms.get(form)
          if (!text || !text.trim()) {
            failures.push(`${rel}:${entry.line}: key "${key}" is missing plural form "${form}" for locale "${locale}"`)
          }
        }
        if (english && locale !== 'en') {
          const enEntry = english.entries.get(key)
          if (enEntry?.kind === 'plural') {
            const expectedVars = extractPlaceholders(enEntry.forms.get('other') ?? '')
            for (const [form, text] of entry.forms) {
              const actualVars = extractPlaceholders(text)
              for (const name of actualVars) {
                if (!expectedVars.has(name)) {
                  failures.push(`${rel}:${entry.line}: key "${key}.${form}" has unexpected placeholder "{${name}}"`)
                }
              }
            }
          }
        }
      }
    }

    for (const [key, entry] of entries) {
      if (!keys.has(key)) {
        failures.push(`${rel}:${entry.line}: unknown translation key "${key}" (not in LocalizedMessages)`)
      }
    }
  }

  return { localesChecked: packs.size, keysChecked: keys.size, english: english?.entries ?? new Map(), failures }
}

const ENGLISH_WORD = /[A-Za-z]{2,}/
const NON_UI_TOKEN = /^(?:true|false|null|undefined|auto|none|ltr|rtl|horizontal|vertical|dialog|alertdialog|listbox|menu|grid|tree|region|status|group|alert|polite|assertive|off|on|search|text|numeric|decimal|tel|date|time|button|submit|reset|split|unified|single|multiple|native|aria|sm|md|lg|xl|xs|primary|secondary|success|warning|danger|default|solid|bordered|light|flat|faded|shadow|ghost|inside|outside|top|bottom|left|right|start|end|center|normal|manual|both|list|inline|page|step|location|date|blank)$/i

function isLikelyEnglishUiText(text) {
  const trimmed = text.trim()
  if (!trimmed || !ENGLISH_WORD.test(trimmed)) return false
  if (NON_UI_TOKEN.test(trimmed)) return false
  if (/^[\w.-]+$/.test(trimmed) && (trimmed.includes('-') || trimmed.includes('_') || trimmed.includes('.'))) return false
  return true
}

/** Files whose sentences only a developer reads, in a terminal or a design tool. */
const DEVELOPER_FILES = new Set([
  'packages/core/src/error-message.ts',
  'packages/core/src/figma-import.ts',
  'packages/core/src/runtime-theme.ts',
  'packages/core/src/testing.ts',
])

/** An English table may stay next to its lookups: `t('chat.sent', defaultLabels.sent)` or ``t(`kbd.${key}`, labels[key])``. */
function isTranslated(code, key) {
  return new RegExp(String.raw`['"]\w+\.${key}['"]|\bt\([^\n]*abels\w*\.${key}\b|\bt\(\`\w+\.\$\{`).test(code)
}

/**
 * Find hard-coded English UI strings in a component source file:
 * - Static `aria-label="..."` / `aria-roledescription="..."` / `setAttribute('aria-label', '...')`
 * - Static `setCustomValidity('...')`
 * - Unlocalized default fallbacks assigned to UI text labels (`ariaLabel = 'Close'`, `?? 'Dismiss'`, etc.)
 * - Label tables (`const defaultLabels = { open: 'Open menu' }`) with a text that the file never looks up
 * - Sentences in the ready-made objects of core (`label: 'Page not found'`)
 */
export function findHardcodedTexts(filename, source) {
  const code = withoutComments(source)
  const findings = []
  const seen = new Set()

  const record = (index, matchText, text, message) => {
    const line = lineAt(code, index)
    const key = `${line}:${text}`
    if (seen.has(key)) return
    seen.add(key)
    findings.push({ line, text, match: matchText, message })
  }

  // 1. Static JSX / HTML / Vue / Svelte / Angular attribute literals: aria-label="Close" (not :aria-label or [attr.aria-label])
  for (const match of code.matchAll(/(?<![:.\w-])(aria-label|aria-roledescription)\s*=\s*(["'])([^"'${}\n]+)\2/g)) {
    const [, attr, , text] = match
    // Ignore Angular bindings inside template strings like [attr.aria-label]="'...'"? Those are handled below;
    // here `[attr.aria-label]` has `.` before `aria-label`, already excluded by lookbehind.
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index, match[0], text, `hard-coded ${attr}="${text}" — use i18n.t(...)`)
  }

  // 2. Imperative DOM setAttribute('aria-label', 'Close') or setAttribute('aria-roledescription', 'slide')
  for (const match of code.matchAll(/\.setAttribute\(\s*(['"])(aria-label|aria-roledescription)\1\s*,\s*(['"])([^'"\n]+)\3\s*\)/g)) {
    const [, , attr, , text] = match
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index, match[0], text, `hard-coded ${attr} "${text}" — use i18n.t(...)`)
  }

  // 3. Static setCustomValidity('Please ...')
  for (const match of code.matchAll(/\.setCustomValidity\(\s*(['"])([^'"\n]+)\1\s*\)/g)) {
    const text = match[2]
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index, match[0], text, `hard-coded custom validity message "${text}" — use i18n.t(...)`)
  }

  // 4. Hard-coded English fallback literals on common label variables/properties not wrapped in i18n.t(...)
  const labelNames = '(?:closeLabel|dismissLabel|clearLabel|emptyContent|loadingContent|pendingLabel|copiedLabel|errorLabel|previousLabel|nextLabel|doneLabel|skipLabel|toggleLabel)'
  for (const match of code.matchAll(new RegExp(`\\b${labelNames}\\s*(?:=|\\?\\?|\\|\\|)\\s*(['"])([^'"\\n]+)\\1`, 'g'))) {
    const lineStart = code.lastIndexOf('\n', match.index) + 1
    const lineEnd = code.indexOf('\n', match.index)
    const lineText = code.slice(lineStart, lineEnd === -1 ? code.length : lineEnd)
    // Skip lines that call i18n.t(...) or type/JSDoc annotations
    if (/\.t\s*\(/.test(lineText)) continue
    const text = match[2]
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index, match[0], text, `hard-coded default label "${text}" — use i18n.t(...)`)
  }

  // 5. Static fallback strings in `?? 'Clear input'` / `|| 'Notifications'` when assigning aria-label or label props
  for (const match of code.matchAll(/(['"]aria-label['"]|ariaLabel)\s*[:=][^;\n]*?(?:\?\?|\|\|)\s*(['"])([^'"\n]+)\2/g)) {
    const lineStart = code.lastIndexOf('\n', match.index) + 1
    const lineEnd = code.indexOf('\n', match.index)
    const lineText = code.slice(lineStart, lineEnd === -1 ? code.length : lineEnd)
    if (/\.t\s*\(/.test(lineText)) continue
    const text = match[3]
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index, match[0], text, `hard-coded aria-label fallback "${text}" — use i18n.t(...)`)
  }

  // 6. Any other `?? 'Closed'`: a capitalized word or a sentence that is not the end of a `t(...)` call
  for (const match of code.matchAll(/([^;\n]*?)(?:\?\?|\|\|)\s*(['"])([A-Z][a-z][^'"\n]*)\2/g)) {
    if (/\bt\s*\(/.test(match[1])) continue
    const text = match[3]
    if (!isLikelyEnglishUiText(text)) continue
    record(match.index + match[1].length, match[0], text, `hard-coded fallback "${text}" — use i18n.t(...)`)
  }

  // 7. A default for a label prop: `label = 'Panels'`, `label: 'Panels'` in `withDefaults`, `label = input('Panels')`
  if (!filename.startsWith('packages/core/')) {
    for (const match of code.matchAll(/^\s*(?:readonly\s+)?(?:label|\w+Label)\s*[:=]\s*(?:input\()?(['"])([A-Z][a-z][^'"\n]*)\1\)?,?$/gm)) {
      record(match.index + match[0].search(/\S/), match[0], match[2], `hard-coded default label "${match[2]}" — use i18n.t(...)`)
    }
  }

  // 8. A table of default labels with a text that no message lookup of the file mentions
  for (const table of code.matchAll(/\bconst\s+\w*[lL]abels\w*[^=\n]*=\s*\{\n([\s\S]*?)\n\}/g)) {
    const start = table.index + table[0].indexOf('\n') + 1
    for (const match of table[1].matchAll(/^ {2}(\w+):\s*(?:\([^)\n]*\)\s*=>\s*|\w+\s*=>\s*)?(['"`])([A-Z](?:\\.|(?!\2)[^\\\n])*)\2/gm)) {
      const [, key, , text] = match
      if (!isLikelyEnglishUiText(text) || isTranslated(code, key)) continue
      record(start + match.index, match[0], text, `hard-coded label "${text}" — use labelTable(...) and t(...)`)
    }
  }

  // 9. A sentence for a text field of a ready-made object: `label: `At least ${min} characters``, `title: 'Page not found'`
  if (filename.startsWith('packages/core/') && !DEVELOPER_FILES.has(filename)) {
    for (const match of code.matchAll(/^.*?\b(?:label|title|description|message|placeholder|announcement|status)\s*[:=]\s*(['"`])([A-Z][a-z]+ (?:[a-z]|\$\{)(?:\\.|(?!\1)[^\\\n])*)\1/gm)) {
      const [line, , text] = match
      if (/\bt\(|Error\(|\bcase\b/.test(line)) continue
      record(match.index + line.length - text.length - 1, line.trim(), text, `hard-coded text "${text}" — use t(...)`)
    }
  }

  return findings.toSorted((a, b) => a.line - b.line)
}

/** Names of the classes and functions of core whose options take the language of the page as `i18n`. */
export function localizedExports(files) {
  const sources = files.filter(({ path }) => path.startsWith('packages/core/src/')).map(({ source }) => withoutComments(source))
  const declared = sources.flatMap(code => [...code.matchAll(/\b(?:interface\s+(\w+)([^{]*)|type\s+(\w+)([^{\n]*))\{([\s\S]*?)\n\}/g)]
    .map(match => ({ name: match[1] ?? match[3], parents: match[2] ?? match[4], body: match[5] })))
  const options = new Set(['I18nContextValue'])
  for (let size = 0; size !== options.size;) {
    size = options.size
    for (const { name, parents, body } of declared) {
      if (/^ {2}i18n\?: I18nContextValue\b/m.test(body) || (parents.match(/\w+/g) ?? []).some(parent => options.has(parent) && parent !== 'I18nContextValue')) options.add(name)
    }
  }
  const takesLanguage = new RegExp(String.raw`\b(?:${[...options].join('|')})\b`)
  const names = new Set()
  for (const code of sources) {
    for (const match of code.matchAll(/^export (?:abstract )?class (\w+)\b[^\n]*\{\n([\s\S]*?)\n\}/gm)) {
      const signature = /^ {2}constructor\(([\s\S]*?)\) \{/m.exec(match[2])
      if (signature && takesLanguage.test(signature[1])) names.add(match[1])
    }
    for (const match of code.matchAll(/^export function (\w+)([\s\S]*?) \{\n/gm)) {
      if (takesLanguage.test(match[2])) names.add(match[1])
    }
    for (const match of code.matchAll(/^export const (\w+)\b[^\n]*= \(?labelTable\b/gm)) names.add(match[1])
  }
  return names
}

/** Find a component that uses a localized part of core and never passes the language of the page to it. */
export function findMissingLanguage(source, names) {
  const code = withoutComments(source)
  // `useView` of the adapters and the shared base elements of Web pass the language by themselves.
  if (/i18n|\buseView\b|\bextends Um\w+Base\b/i.test(code)) return []
  const imported = new Set([...code.matchAll(/\bimport\s*\{([^}]*)\}\s*from\s*['"]@umstack\/core['"]/g)]
    .flatMap(match => match[1].split(',').map(name => name.trim())))
  const findings = []
  for (const match of code.matchAll(/\b(?:new\s+)?([A-Za-z]\w*)\s*(?:<[^>\n]*>)?\(/g)) {
    if (!names.has(match[1]) || !imported.has(match[1]) || findings.some(({ name }) => name === match[1])) continue
    findings.push({ line: lineAt(code, match.index), name: match[1], message: `${match[1]} gets no \`i18n\`, so its texts stay English — pass the nearest language` })
  }
  return findings
}

const STRING_LITERAL = String.raw`'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"`

/** Compare the English text of every `t('key', 'Text')` call with the English pack, and find keys that nothing reads. */
export function checkMessageUse(english, files) {
  const failures = []
  const used = new Set()
  const prefixes = new Set()
  for (const { path, source } of files) {
    const code = withoutComments(source)
    for (const match of code.matchAll(/['"]([a-z]\w*\.\w+)['"]/g)) used.add(match[1])
    for (const match of code.matchAll(/`([a-z]\w*\.)\$\{/g)) prefixes.add(match[1])
    const call = new RegExp(String.raw`\bt\(\s*['"]([a-z]\w*\.\w+)['"]\s*,\s*(${STRING_LITERAL}|\{[^{}]*(?:\{\w+\}[^{}]*)*\})`, 'g')
    for (const [text, key, fallback] of [...code.matchAll(call)].map(match => [match, match[1], match[2]])) {
      const at = `${path}:${lineAt(code, text.index)}`
      const entry = english.get(key)
      if (!entry) {
        failures.push(`${at}: key "${key}" is not in LocalizedMessages`)
        continue
      }
      const expected = entry.kind === 'string' ? entry.value : JSON.stringify([...entry.forms])
      const forms = [...fallback.matchAll(new RegExp(String.raw`\b(zero|one|two|few|many|other)\s*:\s*(${STRING_LITERAL})`, 'g'))]
      const actual = fallback.startsWith('{')
        ? JSON.stringify(forms.map(([, form, literal]) => [form, unescapeJsString(literal.slice(1, -1))]))
        : unescapeJsString(fallback.slice(1, -1))
      if (actual !== expected) failures.push(`${at}: the English text of "${key}" differs from packages/core/src/locales/en.ts`)
    }
    // `t('key', defaultLabels.close)`: the text is in a table of the same file.
    for (const match of code.matchAll(/\bt\(\s*['"]([a-z]\w*\.\w+)['"]\s*,\s*\w*[lL]abels\w*\.(\w+)\s*[,)]/g)) {
      const entry = english.get(match[1])
      const text = new RegExp(String.raw`^\s*${match[2]}:\s*(${STRING_LITERAL}),?$`, 'm').exec(code)
      if (entry?.kind !== 'string' || !text || unescapeJsString(text[1].slice(1, -1)) === entry.value) continue
      failures.push(`${path}:${lineAt(code, match.index)}: the English text of "${match[1]}" differs from packages/core/src/locales/en.ts`)
    }
  }
  for (const key of english.keys()) {
    if (!used.has(key) && ![...prefixes].some(prefix => key.startsWith(prefix))) {
      failures.push(`packages/core/src/locales/en.ts: key "${key}" is never used`)
    }
  }
  return failures
}

export async function loadExceptions(root) {
  const file = fileURLToPath(new URL('scripts/localization-exceptions.json', root))
  const raw = JSON.parse(await readFile(file, 'utf8'))
  if (!Array.isArray(raw.exceptions)) {
    throw new Error('scripts/localization-exceptions.json must contain an "exceptions" array')
  }
  for (const entry of raw.exceptions) {
    if (!entry.file || !entry.text || !entry.reason || !String(entry.reason).trim()) {
      throw new Error(`Invalid exception in scripts/localization-exceptions.json: ${JSON.stringify(entry)}`)
    }
  }
  return raw.exceptions
}

export async function checkLocalization(root) {
  const packResult = await checkLocalePacks(root)
  const exceptions = await loadExceptions(root)
  const usedExceptions = new Set()

  const listed = await Promise.all(COMPONENT_PACKAGES.map(async name => {
    const directory = new URL(`packages/${name}/src/`, root)
    return readdir(directory, { recursive: true, withFileTypes: true }).catch(() => [])
  }))

  const files = listed.flat().filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .map(file => ({ file, path: relative(fileURLToPath(root), file).replaceAll('\\', '/') }))
    .filter(({ path }) =>
      /\.(?:tsx?|vue|svelte)$/.test(path)
      && !/__tests__|\.test\.|\.d\.ts$/.test(path)
      && !/\/i18n(?:\.svelte)?\.(?:ts|tsx|vue|svelte)$/.test(path)
      && !/\/I18nProvider\.(?:vue|svelte)$/.test(path)
      && !path.endsWith('/um-locale.ts')
      && !/^packages\/core\/src\/(?:i18n|locales)\//.test(path))

  const componentFailures = []
  const sources = []
  await Promise.all(files.map(async ({ file, path }) => {
    const source = await readFile(file, 'utf8')
    sources.push({ path, source })
    for (const finding of findHardcodedTexts(path, source)) {
      const exception = exceptions.find(item => item.file === path && item.text === finding.text)
      if (exception) {
        usedExceptions.add(exception)
        continue
      }
      componentFailures.push(`${path}:${finding.line}: ${finding.message}`)
    }
  }))

  const names = localizedExports(sources)
  for (const { path, source } of sources) {
    // An `-internal.ts` part gets its options, with the language, from the public component.
    if (path.startsWith('packages/core/') || path.endsWith('-internal.ts')) continue
    for (const finding of findMissingLanguage(source, names)) componentFailures.push(`${path}:${finding.line}: ${finding.message}`)
  }
  componentFailures.push(...checkMessageUse(packResult.english, sources))
  for (const { file, text } of exceptions.filter(item => !usedExceptions.has(item))) {
    componentFailures.push(`scripts/localization-exceptions.json: the exception for "${text}" in ${file} is not needed any more`)
  }
  componentFailures.sort()

  return {
    localesChecked: packResult.localesChecked,
    keysChecked: packResult.keysChecked,
    filesChecked: files.length,
    exceptionsUsed: usedExceptions.size,
    failures: [...packResult.failures, ...componentFailures],
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await checkLocalization(new URL('../', import.meta.url))
  if (result.failures.length) {
    console.error(
      `Localization check failed (${result.failures.length} issue${result.failures.length === 1 ? '' : 's'}):\n`
      + `${result.failures.join('\n')}\n\n`
      + 'Fix missing translations in packages/core/src/locales/*.ts, move hard-coded component text to i18n.t(...), '
      + 'or document a justified exception in scripts/localization-exceptions.json.',
    )
    process.exitCode = 1
  } else {
    console.log(
      `Localization check passed: ${result.localesChecked} locales (${result.keysChecked} keys each), `
      + `${result.filesChecked} component files checked (${result.exceptionsUsed} documented exceptions).`,
    )
  }
}
