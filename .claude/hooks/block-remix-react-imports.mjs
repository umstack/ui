import { normalizePath, readHookInput } from './read-input.mjs'

const HOOK = 'block-remix-react-imports'
const payload = readHookInput(HOOK)
if (!payload) process.exit(0)

const filePath = payload.tool_input?.file_path
if (typeof filePath !== 'string' || !filePath.trim()) process.exit(0)

const normalized = normalizePath(filePath)
if (!/(^|\/)packages\/remix\//.test(normalized)) process.exit(0)
if (!/\.(?:[cm]?[jt]sx?)$/.test(normalized)) process.exit(0)

const content = payload.tool_name === 'Write'
  ? payload.tool_input?.content
  : payload.tool_input?.new_string ?? payload.tool_input?.content
if (typeof content !== 'string' || !content) process.exit(0)

/** Remove JS/TS line and block comments while keeping string literals intact. */
function stripComments(source) {
  let out = ''
  let quote = null
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    const next = source[i + 1]
    if (quote) {
      out += ch
      if (ch === '\\' && next !== undefined) {
        out += next
        i++
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      out += ch
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++
      out += '\n'
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++
      i++
      out += ' '
      continue
    }
    out += ch
  }
  return out
}

const code = stripComments(content)
const staticImport = /\b(?:from|import)\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/
const dynamicImport = /\b(?:import|require)\s*\(\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]\s*\)/

if (staticImport.test(code) || dynamicImport.test(code)) {
  process.stderr.write(
    'Blocked: Remix 3 (packages/remix/) is not React. Never import `react` or `react-dom` here; use `@remix-run/component` (`Handle`, `mix`, `on`, `ref`, `handle.update()`).\n',
  )
  process.exit(2)
}

process.exit(0)
