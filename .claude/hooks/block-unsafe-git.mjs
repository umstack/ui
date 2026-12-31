import { readHookInput } from './read-input.mjs'

const HOOK = 'block-unsafe-git'
const payload = readHookInput(HOOK)
if (!payload) process.exit(0)

const command = payload.tool_input?.command
if (typeof command !== 'string' || !command.trim()) process.exit(0)

const GIT_GLOBAL_VALUE_FLAGS = new Set([
  '-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env', '--attr-source', '--shallow-file',
])
const COMMIT_LONG_VALUE_FLAGS = new Set([
  '--message', '--file', '--reuse-message', '--reedit-message', '--fixup', '--squash',
  '--template', '--author', '--date', '--cleanup', '--untracked-files', '--trailer', '--pathspec-from-file',
])
const COMMIT_SHORT_VALUE_FLAGS = new Set(['m', 'F', 'C', 'c', 't'])
// Words that may stand before the program of a simple command.
const WRAPPER_COMMANDS = new Set([
  'env', 'command', 'time', 'noglob', 'nohup', 'exec', '!', '{', 'if', 'elif', 'then', 'else', 'while', 'until', 'do',
])
const SHELL = /(?:^|\/)(?:ba|z|da|k)?sh$/
// The current directory, a parent, the repository root or everything in it: `.`, `./.`, `..`, `:/`, `*`.
const WHOLE_TREE = /^(?=.)(?::\/|:\(top\))?(?:[.*]\/*)*$/

// A heredoc with a quoted delimiter: the line before `<<`, the delimiter, the rest of the line. Its body is plain text.
const QUOTED_HEREDOC = /^([^\n]*?)<<-?[ \t]*(['"])(\w+)\2([^\n]*)\n(?:[\s\S]*?\n)??[ \t]*\3(?=\s|$)/gm
const READS_COMMANDS = /(?:^|[\s/;|&(])(?:(?:ba|z|da|k)?sh|eval|source)(?=[\s;|&)]|$)/

/** Drop the bodies of quoted heredocs (a document, a commit message), except those a shell on the same line reads. */
function dropHeredocText(input) {
  return input.replace(QUOTED_HEREDOC, (text, before, _quote, _delimiter, after) =>
    READS_COMMANDS.test(`${before} ${after}`) ? text : before + after)
}

/**
 * Split a shell command into individual simple-command token arrays,
 * also extracting commands nested inside $(...), <(...) and `...` substitutions outside single quotes.
 * Redirections (`2>&1`, `&> file`) may stand anywhere in a command and are left out of its tokens.
 */
function parseShellCommands(input) {
  const commands = []
  let tokens = []
  let current = ''
  let hasToken = false
  let quote = null
  let isRedirectTarget = false

  const pushToken = () => {
    if (hasToken) {
      if (!isRedirectTarget) tokens.push(current)
      isRedirectTarget = false
      current = ''
      hasToken = false
    }
  }
  const pushCommand = () => {
    pushToken()
    isRedirectTarget = false
    if (tokens.length > 0) {
      commands.push(tokens)
      tokens = []
    }
  }

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    const next = input[i + 1]

    if (quote === "'") {
      if (ch === "'") quote = null
      else current += ch
      continue
    }

    if (quote === '"') {
      if (ch === '\\' && next !== undefined) {
        current += next
        i++
      } else if (ch === '"') {
        quote = null
      } else if (ch === '$' && next === '(') {
        const end = findCommandSubstitutionEnd(input, i + 2)
        if (end !== -1) {
          commands.push(...parseShellCommands(input.slice(i + 2, end)))
          i = end
        }
        hasToken = true
      } else if (ch === '`') {
        const end = findBacktickEnd(input, i + 1)
        if (end !== -1) {
          commands.push(...parseShellCommands(input.slice(i + 1, end)))
          i = end
        }
        hasToken = true
      } else {
        current += ch
      }
      continue
    }

    if (ch === '\\' && next !== undefined) {
      if (next !== '\n') {
        current += next
        hasToken = true
      }
      i++
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      hasToken = true
      continue
    }
    if (ch === '#' && !hasToken) {
      while (i < input.length && input[i] !== '\n') i++
      pushCommand()
      continue
    }
    if ((ch === '$' || ch === '<' || ch === '>') && next === '(') {
      const end = findCommandSubstitutionEnd(input, i + 2)
      if (end !== -1) {
        commands.push(...parseShellCommands(input.slice(i + 2, end)))
        i = end
      }
      hasToken = true
      continue
    }
    if (ch === '<' || ch === '>' || (ch === '&' && next === '>')) {
      if (/^(?:\d+|\{\w+\})$/.test(current)) {
        current = ''
        hasToken = false
      }
      pushToken()
      i += /^(?:&>>?|<<<|<<-?|[<>][<>&|]?)/.exec(input.slice(i, i + 3))[0].length - 1
      isRedirectTarget = true
      continue
    }
    if (ch === '`') {
      const end = findBacktickEnd(input, i + 1)
      if (end !== -1) {
        commands.push(...parseShellCommands(input.slice(i + 1, end)))
        i = end
      }
      hasToken = true
      continue
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      pushToken()
      continue
    }
    if (ch === '\n' || ch === ';' || ch === '(' || ch === ')') {
      pushCommand()
      continue
    }
    if (ch === '&' || ch === '|') {
      pushCommand()
      if (next === ch) i++
      continue
    }

    current += ch
    hasToken = true
  }
  pushCommand()
  return commands
}

function findCommandSubstitutionEnd(input, start) {
  let depth = 1
  let quote = null
  for (let i = start; i < input.length; i++) {
    const ch = input[i]
    if (quote === "'") {
      if (ch === "'") quote = null
      continue
    }
    if (ch === '\\') { i++; continue }
    if (quote === '"') {
      if (ch === '"') quote = null
      continue
    }
    if (ch === "'" || ch === '"') { quote = ch; continue }
    if (ch === '(') depth++
    else if (ch === ')' && --depth === 0) return i
  }
  return -1
}

function findBacktickEnd(input, start) {
  for (let i = start; i < input.length; i++) {
    if (input[i] === '\\') { i++; continue }
    if (input[i] === '`') return i
  }
  return -1
}

function checkGitCommand(tokens) {
  let idx = 0
  while (idx < tokens.length) {
    const token = tokens[idx]
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token) || WRAPPER_COMMANDS.has(token)) {
      idx++
      continue
    }
    break
  }
  if (idx >= tokens.length) return null
  const bin = tokens[idx]
  if (SHELL.test(bin)) return checkShellBody(tokens.slice(idx + 1))
  if (bin !== 'git' && !bin.endsWith('/git')) return null
  idx++

  // Skip git global options before the subcommand.
  while (idx < tokens.length && tokens[idx].startsWith('-')) {
    const flag = tokens[idx]
    idx++
    if (GIT_GLOBAL_VALUE_FLAGS.has(flag) && idx < tokens.length) idx++
  }
  if (idx >= tokens.length) return null

  const subcommand = tokens[idx++]
  const args = tokens.slice(idx)

  if (subcommand === 'add') {
    let afterDoubleDash = false
    let isUpdate = false
    let hasPath = false
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]
      if (!afterDoubleDash && arg === '--') {
        afterDoubleDash = true
        continue
      }
      if (!afterDoubleDash) {
        if (arg === '--all') {
          return 'Blocked: `git add --all` can stage unrelated or other agents\' files. Stage explicit paths instead (e.g., `git add path/to/file`).'
        }
        if (arg === '--pathspec-from-file') {
          i++
          hasPath = true
          continue
        }
        if (arg === '--update') isUpdate = true
        if (/^-[a-zA-Z]+$/.test(arg)) {
          if (arg.includes('A')) {
            return 'Blocked: `git add -A` can stage unrelated or other agents\' files. Stage explicit paths instead (e.g., `git add path/to/file`).'
          }
          if (arg.includes('u')) isUpdate = true
          continue
        }
        if (arg.startsWith('-')) continue
      }
      hasPath = true
      if (WHOLE_TREE.test(arg)) {
        return 'Blocked: `git add .` can stage unrelated or other agents\' files. Stage explicit paths instead (e.g., `git add path/to/file`).'
      }
    }
    if (isUpdate && !hasPath) {
      return 'Blocked: `git add -u` stages every tracked modification, including unrelated work. Stage explicit paths instead (e.g., `git add path/to/file`).'
    }
  }

  if (subcommand === 'commit') {
    let afterDoubleDash = false
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]
      if ((afterDoubleDash || !arg.startsWith('-')) && WHOLE_TREE.test(arg)) {
        return 'Blocked: `git commit .` takes every tracked modification, including unrelated work. Name explicit paths instead (e.g., `git commit -m "..." -- path/to/file`).'
      }
      if (arg === '--') afterDoubleDash = true
      if (afterDoubleDash) continue
      if (arg === '--all') {
        return 'Blocked: `git commit --all` stages every tracked modification, including unrelated work. Stage explicit paths with `git add <path>` before committing.'
      }
      if (COMMIT_LONG_VALUE_FLAGS.has(arg)) {
        i++
        continue
      }
      if (arg.startsWith('--')) continue
      if (/^-[a-zA-Z]+/.test(arg)) {
        const flags = arg.slice(1)
        for (let j = 0; j < flags.length; j++) {
          const f = flags[j]
          if (f === 'a') {
            return 'Blocked: `git commit -a` stages every tracked modification, including unrelated work. Stage explicit paths with `git add <path>` before committing.'
          }
          if (COMMIT_SHORT_VALUE_FLAGS.has(f)) {
            if (j === flags.length - 1) i++
            break
          }
        }
      }
    }
  }

  return null
}

/** Check the body of `bash -c '<body>'`: the first word after the options, when one of them is `-c`. */
function checkShellBody(args) {
  let takesBody = false
  let idx = 0
  while (idx < args.length && /^[-+]./.test(args[idx])) {
    const option = args[idx++]
    if (option === '--') break
    if (/^[-+][a-zA-Z]*c[a-zA-Z]*$/.test(option)) takesBody = true
    if (/^[-+][a-zA-Z]*o$/i.test(option)) idx++
  }
  return takesBody && idx < args.length ? checkCommandLine(args[idx]) : null
}

function checkCommandLine(input) {
  for (const tokens of parseShellCommands(input)) {
    const reason = checkGitCommand(tokens)
    if (reason) return reason
  }
  return null
}

const reason = checkCommandLine(dropHeredocText(command))
if (reason) {
  process.stderr.write(`${reason}\n`)
  process.exit(2)
}

process.exit(0)
