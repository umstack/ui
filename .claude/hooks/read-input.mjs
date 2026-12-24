import { readFileSync } from 'node:fs'

/**
 * Read and parse Claude Code hook JSON from stdin.
 * Fails open (returns null after writing a diagnostic to stderr) on empty or malformed input.
 */
export function readHookInput(hookName) {
  let raw
  try {
    raw = readFileSync(0, 'utf8')
  } catch (error) {
    process.stderr.write(`[${hookName}] Ignoring unreadable stdin (${error.message}); allowing tool call.\n`)
    return null
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    process.stderr.write(`[${hookName}] Ignoring empty hook input; allowing tool call.\n`)
    return null
  }
  let parsed
  try {
    parsed = JSON.parse(trimmed)
  } catch (error) {
    process.stderr.write(`[${hookName}] Ignoring malformed JSON input (${error.message}); allowing tool call.\n`)
    return null
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    process.stderr.write(`[${hookName}] Ignoring non-object hook input; allowing tool call.\n`)
    return null
  }
  return parsed
}

/** Normalize Windows backslashes and repeated separators to forward slashes. */
export function normalizePath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/\/+/g, '/')
}
