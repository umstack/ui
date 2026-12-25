#!/usr/bin/env node
/**
 * Item 659: Check that built-in default error texts stay simple, plain, and actionable
 * (state what is wrong and how to fix it), with any pinned legacy strings listed in
 * docs/accessibility/exceptions.json.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))

const maxErrorLength = 180
const errorCodePattern = /\b(?:ERR_[A-Z0-9_]+|E_[A-Z0-9_]+|HTTP\s*[45]\d\d|[45]\d\d\s+[A-Z][a-z]+|[A-Z]{2,}_[A-Z0-9_]{2,})\b/
const jargonPattern = /\b(?:regex|regexp|null|undefined|nan|syntax error|schema|exception|stack trace|boolean|integer|string|array|object|payload|deserialize|parse error|validation failed|constraint|invalid token|typeerror)\b/i
const bareDeadEndPattern = /^(?:invalid(?:\s+(?:input|value|selection|field|format|entry|data))?|not valid|error|failed|bad request|wrong(?:\s+(?:value|input|format))?|something went wrong|an error occurred|required|missing(?:\s+value)?)\.?$/i

/** Checks a single error message string using the same plain-language rules as @umstack/core. */
export function evaluateErrorText(message) {
  const text = message.trim().replace(/\s+/g, ' ')
  const issues = []
  if (!text) return { ok: false, issues: [{ code: 'empty', detail: 'Error message is empty.' }] }
  if (text.length > maxErrorLength) {
    issues.push({ code: 'too-long', detail: `Message is ${text.length} chars (max ${maxErrorLength}).` })
  }
  const code = errorCodePattern.exec(text)
  if (code) issues.push({ code: 'error-code', detail: `Raw error code "${code[0]}".` })
  const jargon = jargonPattern.exec(text)
  if (jargon) issues.push({ code: 'jargon', detail: `Technical jargon "${jargon[0]}".` })
  if (bareDeadEndPattern.test(text)) {
    issues.push({ code: 'no-guidance', detail: 'Bare error text does not explain how to fix it.' })
  }
  return { ok: issues.length === 0, issues }
}

const errorKeyPattern = /\b(required|invalid|opaque|tooShort|tooLong|unavailable|unknownCountry|error|downloadFailed|unsupported|noPdfViewer|decimals|whole|otherCurrency|negative|min|max|countryRequired)\s*:\s*['"]([^'"]+)['"]/g
const errorFallbackPattern = /\berrorMessage\s*\|\|\s*['"]([^'"]+)['"]/g
const returnErrorPattern = /\breturn\s+(?:options\.required\s*\?\s*)?['"]([^'"]*(?:invalid|unavailable|select|enter|date|must|cannot|allowed|large|many)[^'"]*)['"]/gi

export function extractErrorMessagesFromSource(file, source) {
  const messages = []
  const seen = new Set()
  const add = (key, text) => {
    const clean = text.trim()
    if (!clean) return
    const id = `${key}:${clean}`
    if (seen.has(id)) return
    seen.add(id)
    messages.push({ file, key, text: clean })
  }

  for (const match of source.matchAll(errorKeyPattern)) {
    const [, key, text] = match
    // Skip non-sentence CSS/icon/status tokens like `error: 'error'` or SVG path data.
    if (text === key || /^M\d/.test(text) || !text.includes(' ')) continue
    add(key, text)
  }
  for (const match of source.matchAll(errorFallbackPattern)) {
    add('errorFallback', match[1])
  }
  for (const match of source.matchAll(returnErrorPattern)) {
    const text = match[1]
    if (!text.includes(' ') || text.includes('${')) continue
    add('validationReturn', text)
  }
  return messages
}

export function loadErrorExceptions(root = repoRoot) {
  const data = JSON.parse(readFileSync(join(root, 'docs/accessibility/exceptions.json'), 'utf8'))
  return data.errorMessages ?? []
}

function isExcepted(entry, exceptions) {
  return exceptions.some(exc =>
    exc.target === `${entry.file}:${entry.key}` ||
    exc.target === `${entry.file}:${entry.text}` ||
    (exc.target.startsWith(`${entry.file}:`) && entry.text.includes(exc.target.slice(entry.file.length + 1))),
  )
}

export function scanCoreErrorMessages(root = repoRoot, options = {}) {
  const coreSrc = join(root, 'packages/core/src')
  const files = options.files ?? readdirSync(coreSrc)
    .filter(name => name.endsWith('.ts') && !name.endsWith('.d.ts') && name !== 'error-message.ts')
    .map(name => join(coreSrc, name))
  const exceptions = options.exceptions ?? loadErrorExceptions(root)

  const checked = []
  const findings = []

  for (const fullPath of files) {
    const rel = relative(root, fullPath).replaceAll('\\', '/')
    const source = readFileSync(fullPath, 'utf8')
    for (const item of extractErrorMessagesFromSource(rel, source)) {
      const result = evaluateErrorText(item.text)
      if (result.ok) {
        checked.push({ ...item, status: 'pass' })
      } else if (isExcepted(item, exceptions)) {
        checked.push({ ...item, status: 'exception', issues: result.issues })
      } else {
        findings.push({ ...item, issues: result.issues })
      }
    }
  }

  return { ok: findings.length === 0, checked, findings }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = scanCoreErrorMessages()
  if (!result.ok) {
    console.error('Error text quality check (item 659) failed:')
    for (const finding of result.findings) {
      console.error(`  - ${finding.file} (${finding.key}): "${finding.text}" -> ${finding.issues.map(i => i.detail).join('; ')}`)
    }
    process.exit(1)
  }
  console.log(`Error text quality check (item 659) passed: ${result.checked.length} messages checked.`)
}
