import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { componentSlug, readComponentExports, resolveComponentModule } from './component-exports.ts'

export const FRAMEWORK_IDS = ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']

const DEFAULT_ROOT = fileURLToPath(new URL('../', import.meta.url))
const ACCESSIBILITY_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'aria-describedby']

// Skip inherited DOM HTML attribute interfaces so component manifests highlight
// umstack's own API rather than hundreds of standard HTML/ARIA globals.
const IGNORED_BASE_TYPES = new Set([
  'HTMLAttributes', 'ButtonHTMLAttributes', 'AnchorHTMLAttributes', 'InputHTMLAttributes',
  'TextareaHTMLAttributes', 'SelectHTMLAttributes', 'FormHTMLAttributes', 'LabelHTMLAttributes',
  'ImgHTMLAttributes', 'DialogHTMLAttributes', 'TableHTMLAttributes', 'ThHTMLAttributes',
  'TdHTMLAttributes', 'OlHTMLAttributes', 'LiHTMLAttributes', 'FieldsetHTMLAttributes',
  'DetailsHTMLAttributes', 'SVGAttributes', 'AriaAttributes', 'DOMAttributes',
  'ParentProps', 'ComponentProps', 'JSX.HTMLAttributes', 'JSX.ButtonHTMLAttributes',
  'JSX.InputHTMLAttributes', 'JSX.AnchorHTMLAttributes', 'JSX.TextareaHTMLAttributes',
  'JSX.SelectHTMLAttributes', 'JSX.FormHTMLAttributes', 'JSX.DialogHTMLAttributes',
  'NativeButtonAttributes', 'NativeAnchorAttributes', 'NativeInputAttributes',
  'NativeTextareaAttributes', 'NativeSelectAttributes', 'NativeFormAttributes',
  'NativeDialogAttributes', 'NativeLabelAttributes', 'NativeDivAttributes',
])

const SKIPPED_PROP_NAMES = new Set(['children', 'class', 'className', 'style', 'ref', 'key', 'mix'])

/** Strip single-line and multi-line comments while preserving string literals. */
export function stripComments(source) {
  let out = ''
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      out += ch
      i++
      while (i < source.length) {
        const c = source[i]
        out += c
        i++
        if (c === '\\' && i < source.length) {
          out += source[i]
          i++
          continue
        }
        if (c === quote) break
      }
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n'
        i++
      }
      i += 2
      continue
    }
    out += ch
    i++
  }
  return out
}

/** Find matching closing delimiter starting at `openIndex`. */
function findMatching(source, openIndex, openChar, closeChar) {
  let depth = 0
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      i++
      while (i < source.length) {
        if (source[i] === '\\') { i += 2; continue }
        if (source[i] === quote) break
        i++
      }
      continue
    }
    // Avoid treating `=>` arrow function as closing `>`
    if (openChar === '<' && ch === '>' && source[i - 1] === '=') continue
    if (ch === openChar) depth++
    else if (ch === closeChar) {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

/** Split a string on a single-character separator at top-level nesting depth 0. */
function splitTopLevel(text, separators) {
  const sepSet = new Set(Array.isArray(separators) ? separators : [separators])
  const parts = []
  let start = 0
  let paren = 0
  let brace = 0
  let bracket = 0
  let angle = 0

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      i++
      while (i < text.length) {
        if (text[i] === '\\') { i += 2; continue }
        if (text[i] === quote) break
        i++
      }
      continue
    }
    if (ch === '(') paren++
    else if (ch === ')') paren = Math.max(0, paren - 1)
    else if (ch === '{') brace++
    else if (ch === '}') brace = Math.max(0, brace - 1)
    else if (ch === '[') bracket++
    else if (ch === ']') bracket = Math.max(0, bracket - 1)
    else if (ch === '<') angle++
    else if (ch === '>' && text[i - 1] !== '=') angle = Math.max(0, angle - 1)
    else if (paren === 0 && brace === 0 && bracket === 0 && angle === 0 && sepSet.has(ch)) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts
}

function normalizeWhitespace(text) {
  return text.replace(/\s+/g, ' ').trim()
}

/** Extract string literal union values if the type is a pure union of string literals. */
export function extractStringLiterals(typeExpr) {
  const cleaned = normalizeWhitespace(typeExpr).replace(/^\|\s*/, '')
  if (!cleaned) return undefined
  const parts = splitTopLevel(cleaned, '|').map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) return undefined
  const values = []
  for (const part of parts) {
    if (part === 'undefined' || part === 'null') continue
    const match = /^(['"])([^'"]+)\1$/.exec(part)
    if (!match) return undefined
    values.push(match[2])
  }
  return values.length > 0 ? [...new Set(values)] : undefined
}

/** Parse properties from an object/interface body `{ a?: string; b: number }`. */
function parseObjectBody(body) {
  const props = []
  let i = 0
  while (i < body.length) {
    // Skip whitespace and semicolons/commas
    while (i < body.length && /[\s;,]/.test(body[i])) i++
    if (i >= body.length) break

    // Skip index signatures like `[key: string]: unknown`
    if (body[i] === '[') {
      const closeBracket = findMatching(body, i, '[', ']')
      if (closeBracket === -1) break
      i = advancePastPropertyValue(body, closeBracket + 1)
      continue
    }

    // Optional `readonly`
    if (body.startsWith('readonly', i) && /\s/.test(body[i + 8] ?? '')) {
      i += 8
      while (i < body.length && /\s/.test(body[i])) i++
    }

    // Property name: quoted or identifier
    let name = ''
    if (body[i] === "'" || body[i] === '"') {
      const quote = body[i]
      let j = i + 1
      while (j < body.length && body[j] !== quote) j++
      name = body.slice(i + 1, j)
      i = j + 1
    } else {
      const match = /^([A-Za-z_$][\w$-]*)/.exec(body.slice(i))
      if (!match) {
        // Advance to next line to recover from call signatures or unexpected syntax
        const nl = body.indexOf('\n', i)
        i = nl === -1 ? body.length : nl + 1
        continue
      }
      name = match[1]
      i += name.length
    }

    while (i < body.length && /\s/.test(body[i])) i++
    let optional = false
    if (body[i] === '?') {
      optional = true
      i++
      while (i < body.length && /\s/.test(body[i])) i++
    }

    // Method signature `foo(x: number): void`
    if (body[i] === '(') {
      const closeParen = findMatching(body, i, '(', ')')
      if (closeParen === -1) break
      const valStart = i
      const end = advancePastPropertyValue(body, closeParen + 1)
      const rawType = normalizeWhitespace(body.slice(valStart, end).replace(/[;,]\s*$/, ''))
      props.push({ name, type: rawType, required: !optional })
      i = end
      continue
    }

    if (body[i] !== ':') {
      const nl = body.indexOf('\n', i)
      i = nl === -1 ? body.length : nl + 1
      continue
    }

    i++ // skip ':'
    while (i < body.length && /\s/.test(body[i])) i++
    const valStart = i
    const end = advancePastPropertyValue(body, i)
    const rawType = normalizeWhitespace(body.slice(valStart, end).replace(/[;,]\s*$/, ''))
    if (name && rawType) {
      props.push({ name, type: rawType, required: !optional })
    }
    i = end
  }
  return props
}

function advancePastPropertyValue(body, start) {
  let paren = 0
  let brace = 0
  let bracket = 0
  let angle = 0
  for (let i = start; i < body.length; i++) {
    const ch = body[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      i++
      while (i < body.length) {
        if (body[i] === '\\') { i += 2; continue }
        if (body[i] === quote) break
        i++
      }
      continue
    }
    if (ch === '(') paren++
    else if (ch === ')') paren = Math.max(0, paren - 1)
    else if (ch === '{') brace++
    else if (ch === '}') brace = Math.max(0, brace - 1)
    else if (ch === '[') bracket++
    else if (ch === ']') bracket = Math.max(0, bracket - 1)
    else if (ch === '<') angle++
    else if (ch === '>' && body[i - 1] !== '=') angle = Math.max(0, angle - 1)
    else if (paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
      if (ch === ';' || ch === ',') return i + 1
      if (ch === '\n') {
        // Peek ahead: if next non-empty line continues a union/intersection (`|`, `&`, `=>`), keep scanning.
        const rest = body.slice(i + 1)
        const nextLine = rest.match(/^\s*([^\n]*)/)?.[1] ?? ''
        const trimmedNext = nextLine.trim()
        if (!trimmedNext || trimmedNext.startsWith('|') || trimmedNext.startsWith('&') || trimmedNext.startsWith('?')) {
          continue
        }
        // Also check if current line ended with `|`, `&`, `=>`, `?`, `:`
        const prev = body.slice(start, i).trimEnd()
        if (prev.endsWith('|') || prev.endsWith('&') || prev.endsWith('=>') || prev.endsWith(':')) {
          continue
        }
        return i + 1
      }
    }
  }
  return body.length
}

/** Collect all `interface` and `type` declarations from a TS source string. */
function parseTypeDeclarations(rawSource) {
  const source = stripComments(rawSource)
  const interfaces = new Map()
  const aliases = new Map()

  // Interfaces: `[export] interface Name [<T>] [extends A, B] { ... }`
  const ifaceRe = /(?:^|\n)\s*(?:export\s+)?interface\s+([A-Za-z_$]\w*)/g
  for (const match of source.matchAll(ifaceRe)) {
    const name = match[1]
    let pos = match.index + match[0].length
    while (pos < source.length && /\s/.test(source[pos])) pos++
    if (source[pos] === '<') {
      const close = findMatching(source, pos, '<', '>')
      if (close === -1) continue
      pos = close + 1
    }
    const headerStart = pos
    const braceStart = source.indexOf('{', pos)
    if (braceStart === -1) continue
    const braceEnd = findMatching(source, braceStart, '{', '}')
    if (braceEnd === -1) continue
    const header = source.slice(headerStart, braceStart).trim()
    const extendsClause = header.startsWith('extends') ? header.slice('extends'.length).trim() : ''
    const bases = extendsClause ? splitTopLevel(extendsClause, ',').map(b => b.trim()).filter(Boolean) : []
    const body = source.slice(braceStart + 1, braceEnd)
    interfaces.set(name, { bases, props: parseObjectBody(body) })
  }

  // Type aliases: `[export] type Name [<T>] = <expr>`
  const typeRe = /(?:^|\n)\s*(?:export\s+)?type\s+([A-Za-z_$]\w*)\s*(?:<[^>]*>)?\s*=/g
  for (const match of source.matchAll(typeRe)) {
    const name = match[1]
    const exprStart = match.index + match[0].length
    const exprEnd = findTypeAliasEnd(source, exprStart)
    const expr = normalizeWhitespace(source.slice(exprStart, exprEnd))
    if (expr) aliases.set(name, expr)
  }

  return { interfaces, aliases }
}

function findTypeAliasEnd(source, start) {
  let paren = 0
  let brace = 0
  let bracket = 0
  let angle = 0
  for (let i = start; i < source.length; i++) {
    const ch = source[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch
      i++
      while (i < source.length) {
        if (source[i] === '\\') { i += 2; continue }
        if (source[i] === quote) break
        i++
      }
      continue
    }
    if (ch === '(') paren++
    else if (ch === ')') paren = Math.max(0, paren - 1)
    else if (ch === '{') brace++
    else if (ch === '}') brace = Math.max(0, brace - 1)
    else if (ch === '[') bracket++
    else if (ch === ']') bracket = Math.max(0, bracket - 1)
    else if (ch === '<') angle++
    else if (ch === '>' && source[i - 1] !== '=') angle = Math.max(0, angle - 1)
    else if (paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
      if (ch === ';') return i
      if (ch === '\n') {
        const rest = source.slice(i + 1)
        if (/^\s*(?:export\b|import\b|const\b|let\b|var\b|function\b|class\b|interface\b|type\b|@\w)/.test(rest)) {
          return i
        }
        const trimmedLine = rest.match(/^\s*([^\n]*)/)?.[1]?.trim() ?? ''
        const prev = source.slice(start, i).trimEnd()
        if (trimmedLine && !trimmedLine.startsWith('|') && !trimmedLine.startsWith('&')
          && !prev.endsWith('|') && !prev.endsWith('&') && !prev.endsWith('=') && !prev.endsWith(',')) {
          return i
        }
      }
    }
  }
  return source.length
}

/** Resolve a type expression (identifier, `{ ... }`, `Omit<...>`, `Pick<...>`, `Partial<...>`, `A & B`) to props. */
function resolveTypeToProps(expr, env, seen = new Set()) {
  const trimmed = expr.trim()
  if (!trimmed || trimmed === '{}' || trimmed === 'Record<string, never>') return []

  // Strip wrapping parentheses
  if (trimmed.startsWith('(') && findMatching(trimmed, 0, '(', ')') === trimmed.length - 1) {
    return resolveTypeToProps(trimmed.slice(1, -1), env, seen)
  }

  // Intersection `A & B & { ... }`
  const intersectionParts = splitTopLevel(trimmed, '&')
  if (intersectionParts.length > 1) {
    const merged = new Map()
    for (const part of intersectionParts) {
      for (const prop of resolveTypeToProps(part, env, new Set(seen))) {
        merged.set(prop.name, prop)
      }
    }
    return [...merged.values()]
  }

  // Inline object `{ ... }`
  if (trimmed.startsWith('{') && findMatching(trimmed, 0, '{', '}') === trimmed.length - 1) {
    return parseObjectBody(trimmed.slice(1, -1))
  }

  // Utility types: Omit<T, K>, Pick<T, K>, Partial<T>, Required<T>, Readonly<T>
  const genericMatch = /^([A-Za-z_$][\w$.]*)\s*</.exec(trimmed)
  if (genericMatch) {
    const baseName = genericMatch[1]
    const openIdx = trimmed.indexOf('<')
    const closeIdx = findMatching(trimmed, openIdx, '<', '>')
    if (closeIdx === trimmed.length - 1) {
      const inner = trimmed.slice(openIdx + 1, closeIdx)
      const args = splitTopLevel(inner, ',').map(a => a.trim())
      if (baseName === 'Omit' && args.length >= 2) {
        const omitKeys = new Set(extractStringLiterals(args[1]) ?? [])
        return resolveTypeToProps(args[0], env, seen).filter(p => !omitKeys.has(p.name))
      }
      if (baseName === 'Pick' && args.length >= 2) {
        const pickKeys = new Set(extractStringLiterals(args[1]) ?? [])
        return resolveTypeToProps(args[0], env, seen).filter(p => pickKeys.has(p.name))
      }
      if (baseName === 'Partial' && args.length >= 1) {
        return resolveTypeToProps(args[0], env, seen).map(p => ({ ...p, required: false }))
      }
      if (baseName === 'Required' && args.length >= 1) {
        return resolveTypeToProps(args[0], env, seen).map(p => ({ ...p, required: true }))
      }
      if (baseName === 'Readonly' && args.length >= 1) {
        return resolveTypeToProps(args[0], env, seen)
      }
      if (IGNORED_BASE_TYPES.has(baseName)) return []
      return resolveTypeToProps(baseName, env, seen)
    }
  }

  // Named interface or type alias
  const ident = /^[A-Za-z_$][\w$.]*$/.exec(trimmed)?.[0]
  if (!ident || IGNORED_BASE_TYPES.has(ident) || seen.has(ident)) return []
  seen.add(ident)

  const iface = env.interfaces.get(ident)
  if (iface) {
    const merged = new Map()
    for (const base of iface.bases) {
      for (const prop of resolveTypeToProps(base, env, new Set(seen))) {
        merged.set(prop.name, prop)
      }
    }
    for (const prop of iface.props) {
      merged.set(prop.name, prop)
    }
    return [...merged.values()]
  }

  const alias = env.aliases.get(ident)
  if (alias) {
    return resolveTypeToProps(alias, env, seen)
  }

  return []
}

/** Collect type declarations from a file and its local relative imports, layered over core types. */
async function buildTypeEnv(filePath, coreEnv, fileCache) {
  const interfaces = new Map(coreEnv.interfaces)
  const aliases = new Map(coreEnv.aliases)
  const visited = new Set()
  const queue = [filePath]

  for (const current of queue) {
    if (visited.has(current)) continue
    visited.add(current)
    let raw = fileCache.get(current)
    if (raw === undefined) {
      try {
        raw = await readFile(current, 'utf8')
      } catch {
        continue
      }
      fileCache.set(current, raw)
    }
    const scriptText = current.endsWith('.vue') || current.endsWith('.svelte')
      ? extractScriptBlocks(raw)
      : raw
    const parsed = parseTypeDeclarations(scriptText)
    for (const [k, v] of parsed.interfaces) {
      if (!interfaces.has(k) || current === filePath) interfaces.set(k, v)
    }
    for (const [k, v] of parsed.aliases) {
      if (!aliases.has(k) || current === filePath) aliases.set(k, v)
    }
    for (const match of stripComments(scriptText).matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const specifier = match[1]
      if (!specifier || specifier.endsWith('.css') || specifier.endsWith('.vue') || specifier.endsWith('.svelte')) continue
      try {
        const resolved = await resolveComponentModule(current, specifier)
        if (!visited.has(resolved)) queue.push(resolved)
      } catch {
        // Ignore unresolvable relative imports
      }
    }
  }
  return { interfaces, aliases }
}

function extractScriptBlocks(sfc) {
  const blocks = []
  for (const match of sfc.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    blocks.push(match[1])
  }
  return blocks.join('\n')
}

function extractTemplateBlock(sfc) {
  const match = /<template\b[^>]*>([\s\S]*)<\/template>/.exec(sfc)
  return match ? match[1] : ''
}

/** Resolve string literal union values from a prop's type expression using the type env. */
function resolveUnionValues(typeExpr, env, depth = 0) {
  if (depth > 4) return undefined
  const direct = extractStringLiterals(typeExpr)
  if (direct) return direct

  // Check if it's a union containing known alias identifiers (e.g. `Size | undefined`)
  const parts = splitTopLevel(typeExpr, '|').map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) return undefined
  const values = []
  let resolvedAny = false
  for (const part of parts) {
    if (part === 'undefined' || part === 'null') continue
    const lit = /^(['"])([^'"]+)\1$/.exec(part)
    if (lit) {
      values.push(lit[2])
      resolvedAny = true
      continue
    }
    const alias = env.aliases.get(part)
    if (alias) {
      const sub = resolveUnionValues(alias, env, depth + 1)
      if (!sub) return undefined
      values.push(...sub)
      resolvedAny = true
      continue
    }
    return undefined
  }
  return resolvedAny && values.length > 0 ? [...new Set(values)] : undefined
}

/** Parse destructured default values like `{ size = 'md', loading = false }`. */
function parseDestructuringDefaults(block) {
  const defaults = new Map()
  for (const part of splitTopLevel(block, ',')) {
    const trimmed = part.trim()
    if (!trimmed || trimmed.startsWith('...')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const lhs = trimmed.slice(0, eqIdx).trim()
    const rhs = trimmed.slice(eqIdx + 1).trim()
    // Handle renamed prop `'aria-label': ariaLabel = 'x'` or `class: className = ''`
    const colonIdx = lhs.indexOf(':')
    const rawKey = (colonIdx === -1 ? lhs : lhs.slice(0, colonIdx)).trim().replace(/^['"]|['"]$/g, '')
    if (!rawKey) continue
    const bindableMatch = /^\$bindable\(([\s\S]*)\)$/.exec(rhs)
    if (bindableMatch) {
      const val = bindableMatch[1].trim()
      defaults.set(rawKey, { defaultValue: val || undefined, bindable: true })
    } else {
      defaults.set(rawKey, { defaultValue: cleanDefaultLiteral(rhs), bindable: false })
    }
  }
  return defaults
}

function cleanDefaultLiteral(raw) {
  const trimmed = normalizeWhitespace(raw)
  if (!trimmed || trimmed === 'undefined') return undefined
  if (/^(?:'[^']*'|"[^"]*"|-?\d+(?:\.\d+)?|true|false|null|\[\])$/.test(trimmed)) {
    return trimmed
  }
  return undefined
}

function parseObjectDefaults(objectLiteral) {
  const defaults = new Map()
  for (const part of splitTopLevel(objectLiteral, ',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const colonIdx = trimmed.indexOf(':')
    if (colonIdx === -1) continue
    const key = trimmed.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '')
    const val = cleanDefaultLiteral(trimmed.slice(colonIdx + 1))
    if (key && val !== undefined) defaults.set(key, val)
  }
  return defaults
}

function finalizeProp(rawProp, env, extra = {}) {
  const values = resolveUnionValues(rawProp.type, env)
  const entry = {
    name: rawProp.name,
    type: rawProp.type,
    required: Boolean(rawProp.required),
  }
  if (values) entry.values = values
  if (extra.defaultValue !== undefined) entry.defaultValue = extra.defaultValue
  if (extra.stage) entry.stage = extra.stage
  if (extra.bindable) entry.bindable = true
  return entry
}

function extractJsxFunctionDefaults(cleanSource, exportName) {
  const fnRe = new RegExp(`export\\s+function\\s+${exportName}\\s*\\(`)
  const match = fnRe.exec(cleanSource)
  if (!match) return { paramType: undefined, defaults: new Map() }
  const openParen = match.index + match[0].length - 1
  const closeParen = findMatching(cleanSource, openParen, '(', ')')
  if (closeParen === -1) return { paramType: undefined, defaults: new Map() }
  const params = cleanSource.slice(openParen + 1, closeParen).trim()
  const defaults = new Map()

  let paramType
  if (params.startsWith('{')) {
    const closeBrace = findMatching(params, 0, '{', '}')
    if (closeBrace !== -1) {
      for (const [k, v] of parseDestructuringDefaults(params.slice(1, closeBrace))) {
        if (v.defaultValue !== undefined) defaults.set(k, v.defaultValue)
      }
      const after = params.slice(closeBrace + 1).trim()
      if (after.startsWith(':')) {
        paramType = after.slice(1).split('=')[0].trim()
      }
    }
  } else {
    const colon = params.indexOf(':')
    if (colon !== -1) {
      paramType = params.slice(colon + 1).split('=')[0].trim()
    }
  }
  return { paramType, defaults }
}

/** Extract props for React and Solid components. */
function extractReactOrSolid(rawSource, exportName, env) {
  const clean = stripComments(rawSource)
  const { paramType, defaults } = extractJsxFunctionDefaults(clean, exportName)
  const typeExpr = paramType || `${exportName}Props`
  let rawProps = resolveTypeToProps(typeExpr, env)
  if (rawProps.length === 0 && env.interfaces.has(`${exportName}Props`)) {
    rawProps = resolveTypeToProps(`${exportName}Props`, env)
  }

  const events = []
  const props = []
  for (const p of rawProps) {
    if (SKIPPED_PROP_NAMES.has(p.name)) continue
    if (/^on[A-Z]/.test(p.name)) events.push(p.name)
    props.push(finalizeProp(p, env, { defaultValue: defaults.get(p.name) }))
  }
  return {
    props: props.sort((a, b) => a.name.localeCompare(b.name)),
    events: [...new Set(events)].sort(),
    slots: [],
  }
}

/** Extract props for Remix 3 components (`Handle<Props & { setup?: Setup }>`). */
function extractRemix(rawSource, exportName, env) {
  const clean = stripComments(rawSource)
  const fnRe = new RegExp(`export\\s+function\\s+${exportName}\\s*\\([^:)]*:\\s*Handle\\s*<`)
  const match = fnRe.exec(clean)
  let renderExpr = `${exportName}Props`
  let setupExpr = `${exportName}Setup`
  let hasExplicitSetup = false

  if (match) {
    const openAngle = clean.indexOf('<', match.index)
    const closeAngle = findMatching(clean, openAngle, '<', '>')
    if (closeAngle !== -1) {
      const handleArgs = splitTopLevel(clean.slice(openAngle + 1, closeAngle), ',')
      const firstArg = handleArgs[0]?.trim() ?? ''
      // Split intersection parts to find `{ setup?: SomeSetup }` vs render props
      const parts = splitTopLevel(firstArg, '&').map(p => p.trim()).filter(Boolean)
      const renderParts = []
      for (const part of parts) {
        const setupInline = /^\{\s*setup\??\s*:\s*([^}]+)\}$/.exec(part)
        if (setupInline) {
          setupExpr = setupInline[1].trim()
          hasExplicitSetup = setupExpr !== '{}'
        } else {
          renderParts.push(part)
        }
      }
      if (renderParts.length > 0) renderExpr = renderParts.join(' & ')
    }
  }

  const renderRaw = resolveTypeToProps(renderExpr, env)
  const setupRaw = (hasExplicitSetup || env.interfaces.has(setupExpr) || env.aliases.has(setupExpr))
    ? resolveTypeToProps(setupExpr, env)
    : []

  const renderMap = new Map(renderRaw.filter(p => !SKIPPED_PROP_NAMES.has(p.name) && p.name !== 'setup').map(p => [p.name, p]))
  const setupMap = new Map(setupRaw.filter(p => !SKIPPED_PROP_NAMES.has(p.name)).map(p => [p.name, p]))

  // Also check inline setup prop on renderMap if setup wasn't in intersection
  const merged = new Map()
  const events = []

  for (const [name, p] of setupMap) {
    const inRender = renderMap.has(name)
    merged.set(name, finalizeProp(p, env, { stage: inRender ? 'both' : 'setup' }))
    if (/^on[A-Z]/.test(name)) events.push(name)
  }
  for (const [name, p] of renderMap) {
    if (merged.has(name)) continue
    merged.set(name, finalizeProp(p, env, { stage: 'render' }))
    if (/^on[A-Z]/.test(name)) events.push(name)
  }

  return {
    props: [...merged.values()].sort((a, b) => a.name.localeCompare(b.name)),
    events: [...new Set(events)].sort(),
    slots: [],
  }
}

/** Extract props, models, emits, and named slots for Vue 3 SFCs. */
function extractVue(rawSource, env) {
  const script = stripComments(extractScriptBlocks(rawSource))
  const template = extractTemplateBlock(rawSource)
  const defaults = new Map()
  let propsTypeExpr = ''

  // `withDefaults(defineProps<...>(), { ... })` or `defineProps<...>()`
  const definePropsIdx = script.indexOf('defineProps<')
  if (definePropsIdx !== -1) {
    const openAngle = script.indexOf('<', definePropsIdx)
    const closeAngle = findMatching(script, openAngle, '<', '>')
    if (closeAngle !== -1) {
      propsTypeExpr = script.slice(openAngle + 1, closeAngle).trim()
    }
  }

  const withDefaultsIdx = script.indexOf('withDefaults(')
  if (withDefaultsIdx !== -1) {
    const openParen = script.indexOf('(', withDefaultsIdx)
    const closeParen = findMatching(script, openParen, '(', ')')
    if (closeParen !== -1) {
      const inner = script.slice(openParen + 1, closeParen)
      const args = splitTopLevel(inner, ',')
      if (args.length >= 2) {
        const defArg = args[1].trim()
        if (defArg.startsWith('{') && defArg.endsWith('}')) {
          for (const [k, v] of parseObjectDefaults(defArg.slice(1, -1))) {
            defaults.set(k, v)
          }
        }
      }
    }
  }

  const propMap = new Map()
  if (propsTypeExpr) {
    for (const p of resolveTypeToProps(propsTypeExpr, env)) {
      if (SKIPPED_PROP_NAMES.has(p.name)) continue
      propMap.set(p.name, finalizeProp(p, env, { defaultValue: defaults.get(p.name) }))
    }
  }

  const events = new Set()

  // `defineModel<T>('name', { default: ... })` or `defineModel<T>()`
  for (const match of script.matchAll(/defineModel\s*(?:<([^>]+)>)?\s*\(([^)]*)\)/g)) {
    const typeStr = normalizeWhitespace(match[1] ?? 'unknown')
    const args = splitTopLevel(match[2] ?? '', ',').map(a => a.trim()).filter(Boolean)
    let modelName = 'modelValue'
    let optsStr = ''
    if (args[0] && /^['"][^'"]+['"]$/.test(args[0])) {
      modelName = args[0].slice(1, -1)
      optsStr = args[1] ?? ''
    } else {
      optsStr = args[0] ?? ''
    }
    const defMatch = /default\s*:\s*([^,}]+)/.exec(optsStr)
    const defaultValue = defMatch ? cleanDefaultLiteral(defMatch[1]) : undefined
    propMap.set(modelName, finalizeProp({ name: modelName, type: typeStr, required: false }, env, {
      defaultValue,
      bindable: true,
    }))
    events.add(`update:${modelName}`)
  }

  // `defineEmits<{ ... }>()`
  const emitsIdx = script.indexOf('defineEmits<')
  if (emitsIdx !== -1) {
    const openAngle = script.indexOf('<', emitsIdx)
    const closeAngle = findMatching(script, openAngle, '<', '>')
    if (closeAngle !== -1) {
      const emitsBody = script.slice(openAngle + 1, closeAngle).trim()
      if (emitsBody.startsWith('{') && emitsBody.endsWith('}')) {
        for (const p of parseObjectBody(emitsBody.slice(1, -1))) {
          events.add(p.name)
        }
      }
    }
  }

  // Named slots `<slot name="spinner">`
  const slots = new Set()
  for (const match of template.matchAll(/<slot\b[^>]*\bname=["']([^"']+)["']/g)) {
    slots.add(match[1])
  }

  return {
    props: [...propMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
    events: [...events].sort(),
    slots: [...slots].sort(),
  }
}

/** Extract props, `$bindable` flags, events, and `Snippet` slots for Svelte 5 components. */
function extractSvelte(rawSource, env) {
  const script = stripComments(extractScriptBlocks(rawSource))
  const defaults = new Map()
  const bindables = new Set()
  let propsTypeExpr = ''

  // Find `= $props()`
  const propsCallIdx = script.search(/=\s*\$props\s*(?:<[^>]+>)?\s*\(\s*\)/)
  if (propsCallIdx !== -1) {
    // Check generic `$props<Props>()`
    const genericAfter = /=\s*\$props\s*<([^>]+)>\s*\(\s*\)/.exec(script.slice(propsCallIdx))
    if (genericAfter) propsTypeExpr = genericAfter[1].trim()

    // Look backwards for `let { ... }: Type` or `let props: Type`
    const before = script.slice(0, propsCallIdx)
    const letIdx = Math.max(before.lastIndexOf('let '), before.lastIndexOf('const '))
    if (letIdx !== -1) {
      const decl = before.slice(letIdx).trim()
      const braceStart = decl.indexOf('{')
      if (braceStart !== -1) {
        const braceEnd = findMatching(decl, braceStart, '{', '}')
        if (braceEnd !== -1) {
          for (const [k, info] of parseDestructuringDefaults(decl.slice(braceStart + 1, braceEnd))) {
            if (info.defaultValue !== undefined) defaults.set(k, info.defaultValue)
            if (info.bindable) bindables.add(k)
          }
          const afterBrace = decl.slice(braceEnd + 1).trim()
          if (afterBrace.startsWith(':')) {
            propsTypeExpr = afterBrace.slice(1).trim()
          }
        }
      } else {
        const colon = decl.indexOf(':')
        if (colon !== -1) propsTypeExpr = decl.slice(colon + 1).trim()
      }
    }
  }

  if (!propsTypeExpr && (env.interfaces.has('Props') || env.aliases.has('Props'))) {
    propsTypeExpr = 'Props'
  }

  const rawProps = propsTypeExpr ? resolveTypeToProps(propsTypeExpr, env) : []
  const props = []
  const events = []
  const slots = []

  for (const p of rawProps) {
    if (SKIPPED_PROP_NAMES.has(p.name)) continue
    if (/\bSnippet\b/.test(p.type)) {
      slots.push(p.name)
      continue
    }
    if (/^on[A-Za-z]/.test(p.name)) events.push(p.name)
    props.push(finalizeProp(p, env, {
      defaultValue: defaults.get(p.name),
      bindable: bindables.has(p.name),
    }))
  }

  return {
    props: props.sort((a, b) => a.name.localeCompare(b.name)),
    events: [...new Set(events)].sort(),
    slots: [...new Set(slots)].sort(),
  }
}

/** Extract Angular signal `input()`, `model()`, `output()`, `@Component` selector, and `<ng-content>` slots. */
function extractAngular(rawSource, exportName, env) {
  const clean = stripComments(rawSource)
  const classRe = new RegExp(`export\\s+class\\s+${exportName}\\b[^{]*\\{`)
  const classMatch = classRe.exec(clean)
  if (!classMatch) return { props: [], events: [], slots: [] }

  // Find the `@Component({ ... })` decorator immediately preceding this class
  const beforeClass = clean.slice(0, classMatch.index)
  const compIdx = beforeClass.lastIndexOf('@Component(')
  let selector
  const slots = new Set()
  if (compIdx !== -1) {
    const openParen = beforeClass.indexOf('(', compIdx)
    const closeParen = findMatching(beforeClass, openParen, '(', ')')
    if (closeParen !== -1) {
      const meta = beforeClass.slice(openParen + 1, closeParen)
      const selMatch = /\bselector\s*:\s*['"]([^'"]+)['"]/.exec(meta)
      if (selMatch) selector = selMatch[1]
      for (const slotMatch of meta.matchAll(/<ng-content\b[^>]*\bselect=["']([^"']+)["']/g)) {
        slots.add(slotMatch[1])
      }
    }
  }

  const classOpen = classMatch.index + classMatch[0].length - 1
  const classClose = findMatching(clean, classOpen, '{', '}')
  const body = classClose === -1 ? '' : clean.slice(classOpen + 1, classClose)

  const props = []
  const events = new Set()

  // Match class member declarations: `[readonly] fieldName = input[.required]<T>(...) | model[.required]<T>(...) | output<T>(...)`
  const memberRe = /(?:^|\n)\s*(?:public\s+)?(?:readonly\s+)?([A-Za-z_$]\w*)\s*=\s*(input|model|output)(\.required)?\s*(?:<([\s\S]*?)>)?\s*\(/g
  for (const match of body.matchAll(memberRe)) {
    const fieldName = match[1]
    const kind = match[2]
    const required = Boolean(match[3])
    const explicitType = match[4] ? normalizeWhitespace(match[4]) : undefined
    const openParen = match.index + match[0].length - 1
    const closeParen = findMatching(body, openParen, '(', ')')
    const rawArgs = closeParen === -1 ? '' : body.slice(openParen + 1, closeParen)
    const args = splitTopLevel(rawArgs, ',').map(a => a.trim()).filter(Boolean)

    // Look for `{ alias: '...' }` in arguments
    let alias
    for (const arg of args) {
      const aliasMatch = /alias\s*:\s*['"]([^'"]+)['"]/.exec(arg)
      if (aliasMatch) alias = aliasMatch[1]
    }
    const publicName = alias || fieldName

    if (kind === 'output') {
      events.add(publicName)
      continue
    }

    const firstArg = !required && args[0] && !args[0].startsWith('{') ? args[0] : undefined
    const defaultValue = firstArg ? cleanDefaultLiteral(firstArg) : undefined
    let inferredType = explicitType
    if (!inferredType) {
      if (defaultValue === 'true' || defaultValue === 'false') inferredType = 'boolean'
      else if (defaultValue && /^-?\d/.test(defaultValue)) inferredType = 'number'
      else if (defaultValue && /^['"]/.test(defaultValue)) inferredType = 'string'
      else inferredType = 'unknown'
    }

    props.push(finalizeProp({ name: publicName, type: inferredType, required }, env, {
      defaultValue,
      bindable: kind === 'model',
    }))
    if (kind === 'model') events.add(`${publicName}Change`)
  }

  // Also capture aliased OutputRef properties like `readonly openChange: OutputRef<boolean> = this.open`
  for (const outRef of body.matchAll(/(?:^|\n)\s*(?:public\s+)?(?:readonly\s+)?([A-Za-z_$]\w*)\s*:\s*OutputRef\b/g)) {
    events.add(outRef[1])
  }

  return {
    tagName: selector,
    props: props.sort((a, b) => a.name.localeCompare(b.name)),
    events: [...events].sort(),
    slots: [...slots].sort(),
  }
}

/** Extract Web Component `observedAttributes`, public getters/setters, tag name, and dispatched `um-*` events, following base class inheritance. */
function extractWeb(rawSource, exportName, tagName, helperSources, env) {
  const allSources = [rawSource, ...helperSources].map(stripComments)

  // Collect local string arrays across all related files (for `...ATTRS` spreads)
  const localArrays = new Map([['accessibilityAttributes', ACCESSIBILITY_ATTRIBUTES]])
  for (const src of allSources) {
    for (const arrMatch of src.matchAll(/(?:export\s+)?const\s+([A-Za-z_$]\w*)\s*(?::[^=]+)?=\s*\[([^\]]*)\]/g)) {
      const items = [...arrMatch[2].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1])
      if (items.length > 0 && !localArrays.has(arrMatch[1])) localArrays.set(arrMatch[1], items)
    }
  }

  // Locate a class definition across the component file and its local helpers
  function findClass(className) {
    const re = new RegExp(`(?:export\\s+)?(?:abstract\\s+)?class\\s+${className}\\b(?:\\s+extends\\s+([A-Za-z_$]\\w*))?[^{]*\\{`)
    for (const src of allSources) {
      const match = re.exec(src)
      if (!match) continue
      const openBrace = match.index + match[0].length - 1
      const closeBrace = findMatching(src, openBrace, '{', '}')
      if (closeBrace === -1) continue
      return { baseClass: match[1], body: src.slice(openBrace + 1, closeBrace) }
    }
    return null
  }

  const propMap = new Map()
  const visitedClasses = new Set()

  function visitClass(className) {
    if (!className || className === 'HTMLElement' || visitedClasses.has(className)) return
    visitedClasses.add(className)
    const found = findClass(className)
    if (!found) return

    // Visit base class first so subclass getters/setters refine inherited entries
    if (found.baseClass) visitClass(found.baseClass)

    const { body } = found
    const obsMatch = /static\s+(?:readonly\s+)?(?:get\s+)?observedAttributes\s*(?:=\s*\[|\(\)\s*\{\s*return\s*\[)/.exec(body)
    if (obsMatch) {
      const openBracket = body.indexOf('[', obsMatch.index)
      const closeBracket = findMatching(body, openBracket, '[', ']')
      if (closeBracket !== -1) {
        const inner = body.slice(openBracket + 1, closeBracket)
        for (const token of splitTopLevel(inner, ',')) {
          const trimmed = token.trim()
          if (!trimmed) continue
          if (trimmed.startsWith('...')) {
            const refName = trimmed.slice(3).trim()
            for (const attr of localArrays.get(refName) ?? []) {
              if (!propMap.has(attr)) propMap.set(attr, { name: attr, type: 'string', required: false })
            }
            continue
          }
          const lit = /^['"]([^'"]+)['"]$/.exec(trimmed)
          if (lit && !propMap.has(lit[1])) {
            propMap.set(lit[1], { name: lit[1], type: 'string', required: false })
          }
        }
      }
    }

    // Public getters and setters (skip `_private` and `protected` members)
    for (const acc of body.matchAll(/(?:^|\n)\s*(?:(public|protected|private)\s+)?(?:override\s+)?(?:get|set)\s+([a-zA-Z]\w*)\s*\(([^)]*)\)\s*(?::\s*([^\n{]+))?/g)) {
      const visibility = acc[1]
      const name = acc[2]
      if (visibility === 'private' || visibility === 'protected' || name.startsWith('_')) continue
      let typeStr = acc[4] ? normalizeWhitespace(acc[4]) : undefined
      if (!typeStr && acc[3]) {
        const colon = acc[3].indexOf(':')
        if (colon !== -1) typeStr = normalizeWhitespace(acc[3].slice(colon + 1))
      }
      const existing = propMap.get(name)
      if (existing) {
        if (typeStr && existing.type === 'string') existing.type = typeStr
      } else {
        propMap.set(name, { name, type: typeStr || 'unknown', required: false })
      }
    }
  }

  visitClass(exportName)

  // Dispatched `um-*` custom events in this file and local helpers
  const events = new Set()
  for (const src of allSources) {
    for (const ev of src.matchAll(/new\s+CustomEvent\s*(?:<[^>]*>)?\s*\(\s*['"](um-[a-z0-9-]+)['"]/g)) {
      events.add(ev[1])
    }
  }

  // Named slots checked via `getAttribute('slot') === 'name'`
  const slots = new Set()
  for (const src of allSources) {
    for (const slotMatch of src.matchAll(/getAttribute\(\s*['"]slot['"]\s*\)\s*===?\s*['"]([^'"]+)['"]/g)) {
      slots.add(slotMatch[1])
    }
  }

  return {
    tagName,
    props: [...propMap.values()].map(p => finalizeProp(p, env)).sort((a, b) => a.name.localeCompare(b.name)),
    events: [...events].sort(),
    slots: [...slots].sort(),
  }
}

/** Collect exported shared core type declarations across `packages/core/src/*.ts`. */
async function loadCoreTypeEnv(root) {
  const coreSrc = resolve(root, 'packages/core/src')
  const entries = (await readdir(coreSrc, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))
  const interfaces = new Map()
  const aliases = new Map()

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.ts') || entry.name.endsWith('.d.ts')) continue
    const raw = await readFile(resolve(coreSrc, entry.name), 'utf8')
    const parsed = parseTypeDeclarations(raw)
    for (const [k, v] of parsed.interfaces) interfaces.set(k, v)
    for (const [k, v] of parsed.aliases) aliases.set(k, v)
  }

  // Collect public string-literal union types for top-level manifest `types` index
  const unionTypes = {}
  for (const [name, expr] of [...aliases.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const values = extractStringLiterals(expr)
    if (values && values.length >= 2) {
      unionTypes[name] = values
    }
  }

  return { env: { interfaces, aliases }, unionTypes }
}

/** Parse `customElements.define('um-...', UmClass)` from `packages/web/src/register.ts`. */
async function loadWebTagNames(root) {
  const registerText = await readFile(resolve(root, 'packages/web/src/register.ts'), 'utf8')
  const map = new Map()
  for (const match of registerText.matchAll(/customElements\.define\(\s*['"]([^'"]+)['"]\s*,\s*([A-Za-z_$]\w*)\s*\)/g)) {
    map.set(match[2], match[1])
  }
  return map
}

/** Read component descriptions/categories from `playground/src/registry.ts` as plain text (no TS runtime needed). */
async function loadRegistryMetadata(root) {
  const map = new Map()
  try {
    const { registry } = await import(new URL('../playground/src/registry.ts', import.meta.url))
    for (const entry of registry) {
      map.set(entry.slug, { name: entry.name, description: entry.description, category: entry.category, status: entry.status })
    }
  } catch {
    // Fallback if run outside workspace
    const raw = await readFile(resolve(root, 'playground/src/registry.ts'), 'utf8')
    for (const match of raw.matchAll(/slug:\s*'([^']+)'[\s\S]*?category:\s*'([^']+)'[\s\S]*?description:\s*'([^']+)'/g)) {
      map.set(match[1], { category: match[2], description: match[3] })
    }
  }
  return map
}

/** Build the complete machine-readable props manifest across all 7 adapters from TypeScript sources. */
export async function buildPropsManifest(root = DEFAULT_ROOT) {
  const { env: coreEnv, unionTypes } = await loadCoreTypeEnv(root)
  const webTags = await loadWebTagNames(root)
  const registryMeta = await loadRegistryMetadata(root)
  const fileCache = new Map()
  const components = new Map()
  const frameworkPackages = {}

  for (const id of FRAMEWORK_IDS) {
    const pkgDir = resolve(root, 'packages', id)
    const manifest = JSON.parse(await readFile(resolve(pkgDir, 'package.json'), 'utf8'))
    const publicExports = Object.keys(manifest.exports).map(key => key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`)
    frameworkPackages[id] = { packageName: manifest.name, version: manifest.version }

    const barrel = resolve(pkgDir, 'src/index.ts')
    for (const { exportName, file } of await readComponentExports(barrel)) {
      let targetFile = file
      let rawSource = await readFile(targetFile, 'utf8')

      // Vue & Svelte barrels re-export default from `.vue` / `.svelte` SFCs
      if ((id === 'vue' || id === 'svelte') && targetFile.endsWith('.ts')) {
        const re = new RegExp(`export\\s+\\{\\s*default\\s+as\\s+${exportName}\\s*\\}\\s+from\\s+['"]([^'"]+)['"]`)
        const m = re.exec(rawSource)
        if (m) {
          targetFile = await resolveComponentModule(targetFile, m[1])
          rawSource = await readFile(targetFile, 'utf8')
        }
      }

      fileCache.set(targetFile, rawSource)
      const env = await buildTypeEnv(targetFile, coreEnv, fileCache)

      let extracted
      if (id === 'react' || id === 'solid') {
        extracted = extractReactOrSolid(rawSource, exportName, env)
      } else if (id === 'remix') {
        extracted = extractRemix(rawSource, exportName, env)
      } else if (id === 'vue') {
        extracted = extractVue(rawSource, env)
      } else if (id === 'svelte') {
        extracted = extractSvelte(rawSource, env)
      } else if (id === 'angular') {
        extracted = extractAngular(rawSource, exportName, env)
      } else {
        const helperSources = []
        for (const imp of stripComments(rawSource).matchAll(/from\s+['"](\.\/[^'"]+)['"]/g)) {
          if (imp[1] === './dom.js' || imp[1] === '../icons.js') continue
          try {
            const helperPath = await resolveComponentModule(targetFile, imp[1])
            helperSources.push(await readFile(helperPath, 'utf8'))
          } catch {
            // ignore
          }
        }
        extracted = extractWeb(rawSource, exportName, webTags.get(exportName), helperSources, env)
      }

      const slug = componentSlug(exportName)
      const meta = registryMeta.get(slug)
      const entry = components.get(slug) ?? {
        slug,
        name: exportName.replace(/^Um(?=[A-Z])/, ''),
        category: meta?.category ?? 'Related components',
        description: meta?.description ?? `${exportName.replace(/^Um(?=[A-Z])/, '')} public component export.`,
        frameworks: {},
      }

      const moduleName = file.split(sep).at(-1).replace(/\.(tsx?|vue|svelte)$/, '').replace(/\.component$/, '').replace(/^um-/, '')
      const subpath = `${manifest.name}/${moduleName}`
      const fwEntry = {
        exportName,
        importPath: publicExports.includes(subpath) ? subpath : manifest.name,
        sourceFile: relative(root, targetFile).split(sep).join('/'),
        ...(extracted.tagName ? { tagName: extracted.tagName } : {}),
        props: extracted.props,
        ...(extracted.events.length > 0 ? { events: extracted.events } : {}),
        ...(extracted.slots.length > 0 ? { slots: extracted.slots } : {}),
      }
      entry.frameworks[id] = fwEntry
      components.set(slug, entry)
    }
  }

  const sortedComponents = [...components.values()].sort((a, b) => a.slug.localeCompare(b.slug))
  let totalProps = 0
  for (const comp of sortedComponents) {
    for (const fw of Object.values(comp.frameworks)) {
      totalProps += fw.props.length
    }
  }

  return {
    schemaVersion: 1,
    version: frameworkPackages.react?.version ?? '0.1.0',
    stats: {
      componentCount: sortedComponents.length,
      frameworkCount: FRAMEWORK_IDS.length,
      propCount: totalProps,
      sharedTypeCount: Object.keys(unionTypes).length,
    },
    frameworks: frameworkPackages,
    types: unionTypes,
    components: sortedComponents,
  }
}

/** Format manifest deterministically with each prop on one line so diffs stay readable and compact. */
export function serializePropsManifest(manifest) {
  const lines = [
    '{',
    `  "schemaVersion": ${JSON.stringify(manifest.schemaVersion)},`,
    `  "version": ${JSON.stringify(manifest.version)},`,
    `  "stats": ${JSON.stringify(manifest.stats)},`,
    '  "frameworks": {',
  ]
  const fwKeys = Object.keys(manifest.frameworks)
  fwKeys.forEach((id, idx) => {
    const comma = idx < fwKeys.length - 1 ? ',' : ''
    lines.push(`    ${JSON.stringify(id)}: ${JSON.stringify(manifest.frameworks[id])}${comma}`)
  })
  lines.push('  },', '  "types": {')
  const typeKeys = Object.keys(manifest.types)
  typeKeys.forEach((name, idx) => {
    const comma = idx < typeKeys.length - 1 ? ',' : ''
    lines.push(`    ${JSON.stringify(name)}: ${JSON.stringify(manifest.types[name])}${comma}`)
  })
  lines.push('  },', '  "components": [')
  manifest.components.forEach((comp, cIdx) => {
    lines.push(
      '    {',
      `      "slug": ${JSON.stringify(comp.slug)},`,
      `      "name": ${JSON.stringify(comp.name)},`,
      `      "category": ${JSON.stringify(comp.category)},`,
      `      "description": ${JSON.stringify(comp.description)},`,
      '      "frameworks": {',
    )
    const compFwKeys = Object.keys(comp.frameworks)
    compFwKeys.forEach((fwId, fIdx) => {
      const fw = comp.frameworks[fwId]
      const fComma = fIdx < compFwKeys.length - 1 ? ',' : ''
      lines.push(
        `        ${JSON.stringify(fwId)}: {`,
        `          "exportName": ${JSON.stringify(fw.exportName)},`,
        `          "importPath": ${JSON.stringify(fw.importPath)},`,
        `          "sourceFile": ${JSON.stringify(fw.sourceFile)},`,
      )
      if (fw.tagName) lines.push(`          "tagName": ${JSON.stringify(fw.tagName)},`)
      if (fw.events) lines.push(`          "events": ${JSON.stringify(fw.events)},`)
      if (fw.slots) lines.push(`          "slots": ${JSON.stringify(fw.slots)},`)
      if (fw.props.length === 0) {
        lines.push('          "props": []')
      } else {
        lines.push('          "props": [')
        fw.props.forEach((p, pIdx) => {
          const pComma = pIdx < fw.props.length - 1 ? ',' : ''
          lines.push(`            ${JSON.stringify(p)}${pComma}`)
        })
        lines.push('          ]')
      }
      lines.push(`        }${fComma}`)
    })
    const cComma = cIdx < manifest.components.length - 1 ? ',' : ''
    lines.push('      }', `    }${cComma}`)
  })
  lines.push('  ]', '}', '')
  return lines.join('\n')
}
