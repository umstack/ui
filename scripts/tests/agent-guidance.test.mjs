import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import { basename, dirname, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { workspacePackages } from '../workspace-packages.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const hooksDir = resolve(root, '.claude/hooks')

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.svelte-kit', '.svelte-check', '.angular-build', 'playwright-report', 'test-results'])

async function walkFiles(dir, predicate, results = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) {
      await walkFiles(full, predicate, results)
    } else if (predicate(full, entry.name)) {
      results.push(full)
    }
  }
  return results
}

function isGeneratedComponentGuide(filePath) {
  const rel = relative(root, filePath).replace(/\\/g, '/')
  return /^docs\/components\/[^/]+\/AGENTS\.md$/.test(rel)
}

async function collectGuidanceFiles() {
  const mdFiles = await walkFiles(root, (full, name) => {
    const rel = relative(root, full).replace(/\\/g, '/')
    if (name === 'AGENTS.md' && !isGeneratedComponentGuide(full)) return true
    if (name === 'CLAUDE.md') return true
    if (rel === 'llms.txt') return true
    if (/^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(rel)) return true
    if (/^\.claude\/agents\/[^/]+\.md$/.test(rel)) return true
    if (/^skills\/[^/]+\/SKILL\.md$/.test(rel)) return true
    if (/^skills\/[^/]+\/references\/[^/]+\.md$/.test(rel)) return true
    return false
  })
  return mdFiles.sort()
}

function stripFencedCode(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, '')
}

function stripInlineCode(markdown) {
  return markdown.replace(/`[^`\n]+`/g, '')
}

function parseFrontmatter(content) {
  if (!content.startsWith('---\n')) return null
  const end = content.indexOf('\n---\n', 4)
  if (end === -1) return null
  const block = content.slice(4, end)
  const fields = {}
  let currentKey = null
  for (const line of block.split('\n')) {
    if (!line.trim()) continue
    const match = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line)
    if (match) {
      currentKey = match[1]
      fields[currentKey] = match[2].trim()
    } else if (currentKey && /^\s+/.test(line)) {
      fields[currentKey] = `${fields[currentKey]} ${line.trim()}`.trim()
    } else {
      return { error: `Invalid frontmatter line: ${line}` }
    }
  }
  return { fields }
}

async function existsOnDisk(targetPath) {
  try {
    await stat(targetPath)
    return true
  } catch {
    return false
  }
}

function runHook(hookFile, input) {
  const result = spawnSync(process.execPath, [resolve(hooksDir, hookFile)], {
    input,
    encoding: 'utf8',
    timeout: 5000,
  })
  assert.equal(result.error, undefined, `${hookFile} failed to execute: ${result.error?.message}`)
  return result
}

test('every non-root hand-authored AGENTS.md has a @AGENTS.md CLAUDE.md shim and is linked from root AGENTS.md', async () => {
  const agentsFiles = await walkFiles(
    root,
    (full, name) => name === 'AGENTS.md' && !isGeneratedComponentGuide(full),
  )
  const rootAgents = await readFile(resolve(root, 'AGENTS.md'), 'utf8')
  const nonRoot = agentsFiles
    .map(file => relative(root, file).replace(/\\/g, '/'))
    .filter(rel => rel !== 'AGENTS.md')
    .sort()

  assert.ok(nonRoot.length >= 18, `Expected at least 18 area/package AGENTS.md files, found ${nonRoot.length}`)

  for (const rel of nonRoot) {
    assert.ok(rootAgents.includes(`(${rel})`), `Root AGENTS.md must link to ${rel}`)
    const siblingClaude = resolve(root, dirname(rel), 'CLAUDE.md')
    assert.equal(await existsOnDisk(siblingClaude), true, `Missing sibling CLAUDE.md for ${rel}`)
    const content = (await readFile(siblingClaude, 'utf8')).trim()
    assert.equal(content, '@AGENTS.md', `${relative(root, siblingClaude)} must contain only @AGENTS.md`)
  }
})

test('llms.txt follows the llmstxt.org format and all its relative links resolve', async () => {
  const llmsPath = resolve(root, 'llms.txt')
  const content = await readFile(llmsPath, 'utf8')
  const lines = content.split('\n')
  assert.match(lines[0], /^# .+/, 'llms.txt must start with an H1 title')
  const firstNonEmptyAfterTitle = lines.slice(1).find(line => line.trim().length > 0)
  assert.match(firstNonEmptyAfterTitle ?? '', /^> .+/, 'llms.txt must have a summary blockquote after H1')
  assert.match(content, /^## /m, 'llms.txt must include at least one H2 section')

  const links = [...content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
  assert.ok(links.length >= 15, 'llms.txt should link to core workspace and package guides')
  for (const [, target] of links) {
    if (/^(?:https?:|mailto:|#)/.test(target)) continue
    const clean = target.split('#')[0]
    assert.equal(await existsOnDisk(resolve(root, clean)), true, `Broken link in llms.txt: ${target}`)
  }
})

test('all relative markdown links, @imports, and concrete file paths in guidance files resolve', async () => {
  const files = await collectGuidanceFiles()
  const missing = []
  const concreteRepoRoots = /^(?:packages|playground|docs|scripts|e2e|skills|\.github|\.claude)\//
  const generatedOrPlaceholder = /(?:[*<>{}]|\.\.\.|(?:^|\/)(?:dist|node_modules|\.svelte-kit|\.svelte-check|\.angular-build|playwright-report|test-results|ui-demos)(?:\/|$)|YYYY-MM-DD|\/tmp\/)/

  for (const file of files) {
    const relFile = relative(root, file).replace(/\\/g, '/')
    const raw = await readFile(file, 'utf8')
    const prose = stripFencedCode(raw)

    // Markdown links outside fenced code blocks.
    for (const match of prose.matchAll(/\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1]
      if (/^(?:https?:|mailto:|#)/.test(target)) continue
      const clean = target.split('#')[0]
      if (!clean) continue
      const resolved = resolve(dirname(file), clean)
      if (!(await existsOnDisk(resolved))) {
        missing.push(`${relFile}: broken link (${target})`)
      }
    }

    // @path imports in CLAUDE.md files (outside code spans and fences).
    if (basename(file) === 'CLAUDE.md') {
      const bare = stripInlineCode(prose)
      for (const match of bare.matchAll(/(?:^|\s)@([A-Za-z0-9._/-]+)/g)) {
        const importPath = match[1]
        if (importPath.startsWith('umstack/') || importPath.startsWith('remix-run/') || importPath.startsWith('angular/') || importPath.startsWith('solidjs/') || importPath.startsWith('heroui/') || importPath.startsWith('typescript/')) {
          continue
        }
        const resolved = resolve(dirname(file), importPath)
        if (!(await existsOnDisk(resolved))) {
          missing.push(`${relFile}: broken @import (@${importPath})`)
        }
      }
    }

    // Concrete repo-relative paths inside inline backticks (skip consumer skills which describe consuming apps).
    if (!relFile.startsWith('skills/umstack-')) {
      for (const match of prose.matchAll(/`([^`\n]+)`/g)) {
        const token = match[1].trim()
        if (/\s/.test(token)) continue
        if (!concreteRepoRoots.test(token)) continue
        if (generatedOrPlaceholder.test(token)) continue
        const clean = token.split('#')[0]
        const existsAtRoot = await existsOnDisk(resolve(root, clean))
        const existsRelative = await existsOnDisk(resolve(dirname(file), clean))
        if (!existsAtRoot && !existsRelative) {
          missing.push(`${relFile}: missing backticked path \`${token}\``)
        }
      }
    }
  }

  assert.deepEqual(missing, [])
})

test('all pnpm scripts and --filter package names referenced in guidance files exist', async () => {
  const rootManifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
  const rootScripts = new Set(Object.keys(rootManifest.scripts ?? {}))

  const packages = new Map()
  for (const { manifest } of await workspacePackages()) {
    packages.set(manifest.name, new Set(Object.keys(manifest.scripts ?? {})))
  }
  const playgroundManifest = JSON.parse(await readFile(resolve(root, 'playground/package.json'), 'utf8'))
  packages.set(playgroundManifest.name, new Set(Object.keys(playgroundManifest.scripts ?? {})))

  const pnpmBuiltins = new Set([
    'install', 'i', 'add', 'remove', 'dlx', 'exec', 'run', 'outdated', 'audit',
    'peers', 'pack', 'publish', 'approve', 'update', 'why', 'ls', 'list',
  ])

  const files = await collectGuidanceFiles()
  const errors = []

  for (const file of files) {
    const relFile = relative(root, file).replace(/\\/g, '/')
    if (relFile.startsWith('skills/umstack-')) continue
    const content = await readFile(file, 'utf8')
    const codeSnippets = [
      ...[...content.matchAll(/^```(?:sh|bash|zsh|shell)?\n([\s\S]*?)^```/gm)].map(m => m[1]),
      ...[...stripFencedCode(content).matchAll(/`([^`\n]+)`/g)].map(m => m[1]),
    ]

    for (const snippet of codeSnippets) {
      // Match `pnpm --filter <pkg> <cmd>`
      for (const match of snippet.matchAll(/\bpnpm\s+--filter\s+(['"]?)([^\s'"`]+)\1\s+([a-zA-Z0-9:_-]+)/g)) {
        const pkg = match[2]
        const cmd = match[3]
        if (pkg.includes('<') || pkg.startsWith('./')) continue
        const pkgScripts = packages.get(pkg)
        if (!pkgScripts) {
          errors.push(`${relFile}: unknown --filter package "${pkg}"`)
        } else if (!pkgScripts.has(cmd) && !pnpmBuiltins.has(cmd)) {
          errors.push(`${relFile}: unknown script "${cmd}" for package "${pkg}"`)
        }
      }

      // Match root `pnpm <cmd>` (excluding flags like `-r` or `--filter`)
      for (const match of snippet.matchAll(/\bpnpm\s+([a-zA-Z][a-zA-Z0-9:_-]*)/g)) {
        const cmd = match[1]
        if (pnpmBuiltins.has(cmd) || rootScripts.has(cmd)) continue
        errors.push(`${relFile}: unknown root pnpm script "${cmd}"`)
      }
    }
  }

  assert.deepEqual(errors, [])
})

test('skills and subagents have valid frontmatter and read-only reviewer tool restrictions', async () => {
  const allowedSkillKeys = new Set([
    'name', 'description', 'when_to_use', 'argument-hint', 'arguments',
    'disable-model-invocation', 'user-invocable', 'allowed-tools', 'disallowed-tools',
    'model', 'context', 'agent', 'hooks', 'paths', 'license', 'compatibility', 'metadata',
  ])
  const skillFiles = await walkFiles(
    root,
    full => /^(?:\.claude\/)?skills\/[^/]+\/SKILL\.md$/.test(relative(root, full).replace(/\\/g, '/')),
  )
  assert.ok(skillFiles.length >= 8, `Expected contributor + consumer skills, found ${skillFiles.length}`)

  for (const file of skillFiles) {
    const rel = relative(root, file).replace(/\\/g, '/')
    const parsed = parseFrontmatter(await readFile(file, 'utf8'))
    assert.ok(parsed && !parsed.error, `${rel}: invalid YAML frontmatter (${parsed?.error ?? 'missing'})`)
    const { fields } = parsed
    const dirName = basename(dirname(file))
    assert.equal(fields.name, dirName, `${rel}: frontmatter name must match folder "${dirName}"`)
    assert.match(fields.name, /^[a-z0-9-]+$/, `${rel}: name must be lowercase kebab-case`)
    assert.ok(fields.name.length <= 64, `${rel}: name exceeds 64 chars`)
    assert.ok(fields.description && fields.description.length > 10, `${rel}: missing description`)
    assert.ok(fields.description.length <= 1024, `${rel}: description exceeds 1024 chars`)
    for (const key of Object.keys(fields)) {
      assert.ok(allowedSkillKeys.has(key), `${rel}: unrecognized skill frontmatter key "${key}"`)
    }
  }

  const allowedAgentKeys = new Set([
    'name', 'description', 'tools', 'disallowedTools', 'model', 'permissionMode',
    'maxTurns', 'autoCompactWindow', 'skills', 'initialPrompt', 'memory',
    'effort', 'background', 'omitClaudeMd', 'isolation', 'hooks', 'mcpServers',
  ])
  const writeTools = new Set(['Edit', 'Write', 'Bash', 'NotebookEdit', 'MultiEdit'])
  const agentFiles = await walkFiles(
    root,
    full => /^\.claude\/agents\/[^/]+\.md$/.test(relative(root, full).replace(/\\/g, '/')),
  )
  assert.ok(agentFiles.length >= 3, `Expected at least 3 reviewer subagents, found ${agentFiles.length}`)

  for (const file of agentFiles) {
    const rel = relative(root, file).replace(/\\/g, '/')
    const parsed = parseFrontmatter(await readFile(file, 'utf8'))
    assert.ok(parsed && !parsed.error, `${rel}: invalid YAML frontmatter (${parsed?.error ?? 'missing'})`)
    const { fields } = parsed
    assert.match(fields.name ?? '', /^[a-z0-9-]+$/, `${rel}: valid kebab-case name required`)
    assert.ok(fields.description && fields.description.length > 10, `${rel}: description required`)
    assert.equal(fields.model, undefined, `${rel}: reviewer agents must not pin a model`)
    assert.ok(fields.tools, `${rel}: reviewer agents must declare an explicit read-only tools allowlist`)
    const tools = fields.tools.split(',').map(t => t.trim()).filter(Boolean)
    assert.ok(tools.length > 0, `${rel}: tools list must be non-empty`)
    for (const tool of tools) {
      assert.equal(writeTools.has(tool), false, `${rel}: reviewer must be read-only, found "${tool}"`)
    }
    for (const key of Object.keys(fields)) {
      assert.ok(allowedAgentKeys.has(key), `${rel}: unrecognized agent frontmatter key "${key}"`)
    }
  }
})

test('.claude/settings.json configures only hooks and references existing hook scripts', async () => {
  const settings = JSON.parse(await readFile(resolve(root, '.claude/settings.json'), 'utf8'))
  assert.deepEqual(Object.keys(settings), ['hooks'], '.claude/settings.json must only define hooks (no permissions, env, or mcpServers)')

  for (const [eventName, groups] of Object.entries(settings.hooks)) {
    assert.ok(['PreToolUse', 'PostToolUse'].includes(eventName), `Unexpected hook event: ${eventName}`)
    assert.ok(Array.isArray(groups) && groups.length > 0)
    for (const group of groups) {
      assert.equal(typeof group.matcher, 'string')
      assert.ok(Array.isArray(group.hooks) && group.hooks.length > 0)
      for (const handler of group.hooks) {
        assert.equal(handler.type, 'command')
        assert.equal(handler.command, 'node')
        assert.ok(Array.isArray(handler.args) && handler.args.length === 1)
        const scriptArg = handler.args[0]
        assert.ok(scriptArg.startsWith('${CLAUDE_PROJECT_DIR}/.claude/hooks/'), `Unexpected hook path: ${scriptArg}`)
        const relScript = scriptArg.replace('${CLAUDE_PROJECT_DIR}/', '')
        assert.equal(await existsOnDisk(resolve(root, relScript)), true, `Missing hook script: ${relScript}`)
      }
    }
  }
})

test('hook: block-generated-edits.mjs blocks generated files, allows source, and fails open on malformed input', () => {
  const cases = [
    // Blocked
    { label: 'package dist JS', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/packages/core/dist/index.js' } }), status: 2, match: /dist\// },
    { label: 'playground dist asset', input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/repo/playground/dist/assets/main.js' } }), status: 2, match: /dist\// },
    { label: 'generated component guide', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/docs/components/button/AGENTS.md' } }), status: 2, match: /pnpm docs:components/ },
    { label: 'svelte-kit output', input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/repo/packages/svelte/.svelte-kit/tsconfig.json' } }), status: 2, match: /\.svelte-kit/ },
    { label: 'svelte-check output', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/packages/svelte/.svelte-check/out.ts' } }), status: 2, match: /\.svelte-check/ },
    { label: 'angular-build output', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/packages/angular/.angular-build/index.mjs' } }), status: 2, match: /\.angular-build/ },
    { label: 'Windows backslash dist path', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'C:\\work\\umstack\\packages\\core\\dist\\types.d.ts' } }), status: 2, match: /dist\// },
    { label: 'path with spaces in dist', input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/Users/dev/my repo/packages/web/dist/register.js' } }), status: 2, match: /dist\// },
    // Allowed
    { label: 'normal source file', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/packages/core/src/button.ts' } }), status: 0 },
    { label: 'filename containing dist substring', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/packages/core/src/distance.ts' } }), status: 0 },
    { label: 'decision file containing distributable', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/docs/decisions/2026-11-13-distributable-mcp-and-skills.md' } }), status: 0 },
    { label: 'hand-authored component topic doc', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/docs/components/accessibility.md' } }), status: 0 },
    { label: 'docs/AGENTS.md', input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: '/repo/docs/AGENTS.md' } }), status: 0 },
    { label: 'path with spaces in src', input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/Users/dev/my repo/packages/core/src/types.ts' } }), status: 0 },
    // Malformed / missing -> fail open
    { label: 'empty stdin', input: '', status: 0, stderrMatch: /empty hook input/ },
    { label: 'invalid JSON', input: '{bad json', status: 0, stderrMatch: /malformed JSON/ },
    { label: 'non-object JSON', input: '"just a string"', status: 0, stderrMatch: /non-object/ },
    { label: 'missing file_path', input: JSON.stringify({ tool_name: 'Edit', tool_input: {} }), status: 0 },
  ]

  for (const tc of cases) {
    const res = runHook('block-generated-edits.mjs', tc.input)
    assert.equal(res.status, tc.status, `${tc.label}: unexpected exit code (stderr: ${res.stderr})`)
    if (tc.match) assert.match(res.stderr, tc.match, `${tc.label}: stderr should explain fix`)
    if (tc.stderrMatch) assert.match(res.stderr, tc.stderrMatch, `${tc.label}: stderr should explain fail-open`)
  }
})

test('hook: block-unsafe-git.mjs blocks blanket staging/commits, avoids false positives, and fails open', () => {
  const cases = [
    // Blocked
    { label: 'git add -A', cmd: 'git add -A', status: 2 },
    { label: 'git add --all', cmd: 'git add --all', status: 2 },
    { label: 'git add -vA', cmd: 'git add -vA', status: 2 },
    { label: 'git add .', cmd: 'git add .', status: 2 },
    { label: 'git add ./', cmd: 'git add ./', status: 2 },
    { label: 'git add file and dot', cmd: 'git add README.md .', status: 2 },
    { label: 'git add -- .', cmd: 'git add -- .', status: 2 },
    { label: 'git -C subdir add .', cmd: 'git -C packages/core add .', status: 2 },
    { label: 'git --no-pager add -A', cmd: 'git --no-pager add -A', status: 2 },
    { label: 'chained command with git add .', cmd: 'pnpm test && git add .', status: 2 },
    { label: 'git commit -a -m', cmd: 'git commit -a -m "chore: update"', status: 2 },
    { label: 'git commit --all -m', cmd: 'git commit --all -m "chore: update"', status: 2 },
    { label: 'git commit -am', cmd: 'git commit -am "chore: update"', status: 2 },
    { label: 'git commit -sam', cmd: 'git commit -sam "chore: update"', status: 2 },
    { label: 'git commit -m then -a', cmd: 'git commit -m "chore: update" -a', status: 2 },
    { label: 'command substitution with git add .', cmd: 'echo $(git add .)', status: 2 },
    ...['2>&1', '>&2', '2>&-', '&>f', '&>> f', '>f', '> f', '>|f', '2>f', '<f', '<<<x', '> >(tee f)', '{fd}>f'].flatMap(redirect => [
      { label: `git add ${redirect} .`, cmd: `git add ${redirect} .`, status: 2 },
      { label: `git ${redirect} add -A`, cmd: `git ${redirect} add -A`, status: 2 },
      { label: `${redirect} git add -A`, cmd: `${redirect} git add -A`, status: 2 },
      { label: `git add a.ts ${redirect}`, cmd: `git add a.ts ${redirect}`, status: 0 },
    ]),
    { label: 'background command before git add .', cmd: 'sleep 1 2>&1 & git add .', status: 2 },
    { label: 'redirect joined to a background &', cmd: 'sleep 1 >f& git add .', status: 2 },
    { label: 'git add ./.', cmd: 'git add ./.', status: 2 },
    { label: 'git add ..', cmd: 'git add ..', status: 2 },
    { label: 'git add :/', cmd: 'git add :/', status: 2 },
    { label: "git add '*'", cmd: "git add '*'", status: 2 },
    { label: 'git add -u', cmd: 'git add -u', status: 2 },
    { label: 'git add --update', cmd: 'git add --update', status: 2 },
    { label: 'git commit -- .', cmd: 'git commit --only -m "x" -- .', status: 2 },
    { label: 'git commit .', cmd: 'git commit -m "x" ./', status: 2 },
    { label: 'bash -c', cmd: "bash -c 'git add -A'", status: 2 },
    { label: 'zsh -lc after a wrapper', cmd: 'env CI=1 zsh -lc "cd x && git commit -am y"', status: 2 },
    { label: 'loop body', cmd: 'for f in a; do git add .; done', status: 2 },
    { label: 'condition', cmd: 'if ! git add .; then exit 1; fi', status: 2 },
    { label: 'heredoc fed to a shell', cmd: "bash <<'EOF'\ngit add .\nEOF", status: 2 },
    { label: 'heredoc piped to a shell', cmd: "cat <<'EOF' | sh\ngit add -u\nEOF", status: 2 },
    { label: 'substitution in an unquoted heredoc', cmd: 'cat <<EOF\n$(git add .)\nEOF', status: 2 },
    { label: 'command after a heredoc', cmd: "cat > d.md <<'EOF'\ntext\nEOF\ngit add .", status: 2 },
    { label: 'command on the line of a heredoc', cmd: "cat > d.md <<'EOF' && git add .\ntext\nEOF", status: 2 },
    // Allowed (no false positives)
    { label: 'git add ./file', cmd: 'git add ./AGENTS.md', status: 0 },
    { label: 'git add ./nested/file.ts', cmd: 'git add ./packages/core/src/index.ts', status: 0 },
    { label: 'git add dotfile dir', cmd: 'git add .github/AGENTS.md .claude/settings.json', status: 0 },
    { label: 'git add quoted path with spaces', cmd: 'git add "path with spaces/file.ts"', status: 0 },
    { label: 'git add escaped path with spaces', cmd: 'git add path\\ with\\ spaces/file.ts', status: 0 },
    { label: 'git commit message mentioning blocked commands', cmd: 'git commit -m "block git add -A, git add . and git commit -a"', status: 0 },
    { label: 'git commit single-quoted message', cmd: "git commit -m 'never run git add .'", status: 0 },
    { label: 'echo quoted git add -A', cmd: 'echo "git add -A && git commit -a"', status: 0 },
    { label: 'rg searching for git add .', cmd: 'rg "git add \\." scripts/', status: 0 },
    { label: 'git commit --amend', cmd: 'git commit --amend -m "fix: typo"', status: 0 },
    { label: 'git commit --allow-empty', cmd: 'git commit --allow-empty -m "chore: trigger"', status: 0 },
    { label: 'git add -p explicit file', cmd: 'git add -p packages/core/src/index.ts', status: 0 },
    { label: 'git log --all', cmd: 'git log --all --oneline -n 5', status: 0 },
    { label: 'git status', cmd: 'git status --short', status: 0 },
    { label: 'git add -u with a path', cmd: 'git add -u packages/core', status: 0 },
    { label: 'git add glob in a folder', cmd: 'git add packages/core/*', status: 0 },
    { label: 'git commit with paths', cmd: 'git commit --only -m . -- README.md', status: 0 },
    { label: 'bash -c without staging', cmd: "bash -c 'git status' 'git add .'", status: 0 },
    { label: 'document text in a heredoc', cmd: "cat > d.md <<'EOF'\ngit add -u\nif git commit -a runs\nEOF", status: 0 },
    { label: 'message text in a heredoc', cmd: "git commit -F - -- a.ts <<'EOF'\nfix: x\n\ngit add . is refused\nEOF", status: 0 },
    { label: 'quoted operator', cmd: "git commit -m '2>&1 > .' -- README.md", status: 0 },
    { label: 'redirect into a file named like a flag', cmd: 'git add a.ts > ./.', status: 0 },
    { label: 'single-quoted literal $(git add .)', cmd: "echo '$(git add .)'", status: 0 },
  ]

  for (const tc of cases) {
    const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: tc.cmd } })
    const res = runHook('block-unsafe-git.mjs', input)
    assert.equal(res.status, tc.status, `${tc.label}: unexpected exit code for \`${tc.cmd}\` (stderr: ${res.stderr})`)
    if (tc.status === 2) assert.match(res.stderr, /Blocked:/, `${tc.label}: stderr should explain block`)
  }

  for (const bad of ['', '{oops', '[]', JSON.stringify({ tool_name: 'Bash', tool_input: {} })]) {
    const res = runHook('block-unsafe-git.mjs', bad)
    assert.equal(res.status, 0, `Malformed input should fail open: ${bad}`)
  }
})

test('hook: block-remix-react-imports.mjs blocks React imports in packages/remix and allows valid code', () => {
  const cases = [
    // Blocked
    { label: 'Write importing react', payload: { tool_name: 'Write', tool_input: { file_path: '/repo/packages/remix/src/button.tsx', content: "import { useState } from 'react'\n" } }, status: 2 },
    { label: 'Edit importing react default', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/dialog.ts', new_string: 'import React from "react"' } }, status: 2 },
    { label: 'react-dom/client import', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/modal.tsx', new_string: "import { createRoot } from 'react-dom/client'" } }, status: 2 },
    { label: 'type-only react import', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/input.tsx', new_string: "import type { ReactNode } from 'react'" } }, status: 2 },
    { label: 'dynamic import react', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/card.tsx', new_string: "const r = await import('react')" } }, status: 2 },
    { label: 'require react', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/card.tsx', new_string: "const r = require('react')" } }, status: 2 },
    { label: 'Windows path in remix', payload: { tool_name: 'Write', tool_input: { file_path: 'C:\\repo\\packages\\remix\\src\\chip.tsx', content: "import 'react/jsx-runtime'" } }, status: 2 },
    // Allowed
    { label: 'valid @remix-run/component import', payload: { tool_name: 'Write', tool_input: { file_path: '/repo/packages/remix/src/button.tsx', content: "import { on, type Handle } from '@remix-run/component'\n" } }, status: 0 },
    { label: 'comment mentioning react', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/src/button.tsx', new_string: "// Never import from 'react' here\nexport const x = 'reactive'" } }, status: 0 },
    { label: 'markdown doc in packages/remix', payload: { tool_name: 'Edit', tool_input: { file_path: '/repo/packages/remix/AGENTS.md', new_string: "Never `import 'react'` here." } }, status: 0 },
    { label: 'react import inside packages/react', payload: { tool_name: 'Write', tool_input: { file_path: '/repo/packages/react/src/button.tsx', content: "import { useState } from 'react'\n" } }, status: 0 },
  ]

  for (const tc of cases) {
    const res = runHook('block-remix-react-imports.mjs', JSON.stringify(tc.payload))
    assert.equal(res.status, tc.status, `${tc.label}: unexpected exit code (stderr: ${res.stderr})`)
    if (tc.status === 2) assert.match(res.stderr, /@remix-run\/component/, `${tc.label}: stderr should point to @remix-run/component`)
  }

  for (const bad of ['', '{broken', '42', JSON.stringify({ tool_name: 'Write', tool_input: {} })]) {
    const res = runHook('block-remix-react-imports.mjs', bad)
    assert.equal(res.status, 0, `Malformed input should fail open: ${bad}`)
  }
})

test('hook: remind-component-guides.mjs emits PostToolUse additionalContext only for relevant files', () => {
  const remindCases = [
    { label: 'component examples edit', file_path: '/repo/scripts/component-examples/forms.mjs', match: /pnpm docs:components/ },
    { label: 'Windows component examples edit', file_path: 'C:\\repo\\scripts\\component-examples\\display.mjs', match: /pnpm docs:components/ },
    { label: 'adapter barrel edit', file_path: '/repo/packages/react/src/index.ts', match: /pnpm --filter @umstack\/mcp test/ },
    { label: 'adapter package.json edit', file_path: '/repo/packages/vue/package.json', match: /pnpm peers check/ },
  ]

  for (const tc of remindCases) {
    const input = JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: tc.file_path } })
    const res = runHook('remind-component-guides.mjs', input)
    assert.equal(res.status, 0, `${tc.label}: PostToolUse hook must exit 0`)
    const out = JSON.parse(res.stdout)
    assert.equal(out.hookSpecificOutput.hookEventName, 'PostToolUse')
    assert.match(out.hookSpecificOutput.additionalContext, tc.match)
  }

  for (const silentPath of ['/repo/packages/react/src/button.tsx', '/repo/packages/core/src/types.ts', '/repo/README.md']) {
    const input = JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: silentPath } })
    const res = runHook('remind-component-guides.mjs', input)
    assert.equal(res.status, 0)
    assert.equal(res.stdout, '', `Expected silent output for ${silentPath}`)
  }

  for (const bad of ['', '{bad', 'null']) {
    const res = runHook('remind-component-guides.mjs', bad)
    assert.equal(res.status, 0)
    assert.equal(res.stdout, '')
  }
})
