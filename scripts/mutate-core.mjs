// Mutation testing runner for `@umstack/core` (on-demand only; never part of `pnpm test`).
// Usage:
//   node scripts/mutate-core.mjs --file packages/core/src/progress.ts [--file ...] [--workers 2]
//   node scripts/mutate-core.mjs --changed [baseRef] [--workers 2] [--threshold 80] [--dry-run] [--json]

import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify, stripVTControlCharacters } from 'node:util'
import { Script } from 'node:vm'

const execFileAsync = promisify(execFile)
const repoRoot = resolve(import.meta.dirname, '..')
const coreDir = resolve(repoRoot, 'packages/core')
const coreSrcDir = resolve(coreDir, 'src')
const mutateConfigPath = resolve(import.meta.dirname, 'mutate-vitest.config.mjs')

const coreRequire = createRequire(resolve(coreDir, 'package.json'))
const ts = coreRequire('typescript')
const vitestBin = resolve(coreDir, 'node_modules/.bin/vitest')

const BINARY_MUTATIONS = new Map([
  [ts.SyntaxKind.LessThanToken, ['<=', '>=']],
  [ts.SyntaxKind.LessThanEqualsToken, ['<', '>']],
  [ts.SyntaxKind.GreaterThanToken, ['>=', '<=']],
  [ts.SyntaxKind.GreaterThanEqualsToken, ['>', '<']],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, ['!==']],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, ['===']],
  [ts.SyntaxKind.EqualsEqualsToken, ['!=']],
  [ts.SyntaxKind.ExclamationEqualsToken, ['==']],
  [ts.SyntaxKind.AmpersandAmpersandToken, ['||']],
  [ts.SyntaxKind.BarBarToken, ['&&']],
  [ts.SyntaxKind.QuestionQuestionToken, ['||']],
  [ts.SyntaxKind.MinusToken, ['+']],
  [ts.SyntaxKind.AsteriskToken, ['/']],
  [ts.SyntaxKind.SlashToken, ['*']],
])

function isStringLike(node) {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)
}

function isInTypeContext(node) {
  let cur = node.parent
  while (cur) {
    if (
      ts.isTypeNode(cur) ||
      ts.isTypeAliasDeclaration(cur) ||
      ts.isInterfaceDeclaration(cur) ||
      ts.isTypeParameterDeclaration(cur) ||
      ts.isImportDeclaration(cur) ||
      ts.isExportDeclaration(cur)
    ) {
      return true
    }
    cur = cur.parent
  }
  return false
}

/** TypeScript only reports some syntax errors when it also checks types, so let the engine read the code. */
function isValidCode(source) {
  const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.CommonJS } })
  try {
    new Script(outputText)
    return true
  } catch {
    return false
  }
}

/** Generate non-overlapping AST mutants for a TypeScript source string. */
export function generateMutants(source, fileName = 'target.ts') {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const mutants = []
  let nextId = 1

  const addMutant = (kind, start, end, replacement) => {
    const original = source.slice(start, end)
    if (original === replacement) return
    // `a ?? b || c` is not valid code. It would fail every test and count as found.
    const changed = applyMutant(source, { start, end, replacement })
    if (!isValidCode(changed)) return
    const { line, character } = sf.getLineAndCharacterOfPosition(start)
    mutants.push({
      id: nextId++,
      kind,
      line: line + 1,
      column: character + 1,
      start,
      end,
      original,
      replacement,
    })
  }

  function visit(node) {
    if (isInTypeContext(node)) return

    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken
      const start = op.getStart(sf)
      const end = op.getEnd()
      if (op.kind === ts.SyntaxKind.PlusToken) {
        if (!isStringLike(node.left) && !isStringLike(node.right)) {
          addMutant('arithmetic', start, end, '-')
        }
      } else {
        const replacements = BINARY_MUTATIONS.get(op.kind)
        if (replacements) {
          for (const rep of replacements) {
            addMutant('binary-op', start, end, rep)
          }
        }
      }
    } else if (node.kind === ts.SyntaxKind.TrueKeyword) {
      addMutant('boolean', node.getStart(sf), node.getEnd(), 'false')
    } else if (node.kind === ts.SyntaxKind.FalseKeyword) {
      addMutant('boolean', node.getStart(sf), node.getEnd(), 'true')
    } else if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
      const opStart = node.getStart(sf)
      const operandStart = node.operand.getStart(sf)
      addMutant('unary-not', opStart, operandStart, '')
    }

    ts.forEachChild(node, visit)
  }

  visit(sf)
  return mutants
}

export function applyMutant(source, mutant) {
  return source.slice(0, mutant.start) + mutant.replacement + source.slice(mutant.end)
}

/** The tests that import a core source file, and those named after it. */
export async function resolveCoreTestsForFile(targetFile) {
  const stem = basename(targetFile, '.ts')
  const testDir = resolve(coreSrcDir, '__tests__')
  const allTests = (await readdir(testDir)).filter(file => file.endsWith('.test.ts')).sort()
  const matched = await Promise.all(allTests.map(async file =>
    file === `${stem}.test.ts` || (await readFile(join(testDir, file), 'utf8')).includes(`from '../${stem}.js'`)))
  return allTests.filter((_, index) => matched[index]).map(file => `src/__tests__/${file}`)
}

/** Discover changed `packages/core/src/*.ts` files relative to `baseRef` (plus uncommitted edits). */
export function discoverChangedCoreFiles(baseRef = 'HEAD') {
  const files = new Set()
  // An unknown `baseRef` has to stop the run: an empty list would look like a pass.
  const runGit = args => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim().split('\n').filter(Boolean)
  for (const line of [
    ...runGit(['diff', '--name-only', '--diff-filter=ACMR', baseRef, '--', 'packages/core/src']),
    ...runGit(['diff', '--name-only', '--diff-filter=ACMR', '--', 'packages/core/src']),
  ]) {
    if (line.endsWith('.ts') && !line.includes('__tests__') && !line.endsWith('.d.ts')) {
      const abs = resolve(repoRoot, line)
      if (existsSync(abs)) files.add(abs)
    }
  }
  return [...files].sort()
}

export function summarizeResults(fileReports) {
  let total = 0
  let killed = 0
  let survived = 0
  let timedOut = 0
  for (const report of fileReports) {
    total += report.total
    killed += report.killed
    survived += report.survived
    timedOut += report.timedOut
  }
  const score = total === 0 ? 100 : Math.round(((killed + timedOut) / total) * 1000) / 10
  return { total, killed, survived, timedOut, score }
}

async function runVitest(testFiles, env = {}, timeoutMs = 20_000) {
  const args = [
    'run',
    '--config', mutateConfigPath,
    '--maxWorkers=1',
    '--bail', '1',
    '--reporter=dot',
    ...testFiles,
  ]
  const started = performance.now()
  try {
    await execFileAsync(vitestBin, args, {
      cwd: coreDir,
      env: { ...process.env, ...env },
      timeout: timeoutMs,
      maxBuffer: 4 * 1024 * 1024,
    })
    return { status: 'survived', durationMs: performance.now() - started }
  } catch (error) {
    if (error && typeof error === 'object' && 'killed' in error && error.killed) {
      return { status: 'timeout' }
    }
    // Only a failed test finds a mutant. A runner that did not start says nothing about it.
    const output = `${error?.stdout ?? ''}${error?.stderr ?? ''}`
    if (!/^\s*Test Files .*\bfailed\b/m.test(stripVTControlCharacters(output))) throw new Error(`Vitest did not run:\n${output || error}`)
    return { status: 'killed' }
  }
}

async function mapConcurrent(items, limit, run) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++
      results[idx] = await run(items[idx], idx)
    }
  }))
  return results
}

export async function mutateFile(targetFile, options = {}) {
  const absTarget = resolve(repoRoot, targetFile)
  const source = await readFile(absTarget, 'utf8')
  const mutants = generateMutants(source, basename(absTarget))
  const testFiles = options.tests?.length ? options.tests : await resolveCoreTestsForFile(absTarget)
  const workers = Math.max(1, Math.min(2, options.workers ?? 2))

  if (options.dryRun) {
    return {
      file: relative(repoRoot, absTarget),
      tests: testFiles,
      total: mutants.length,
      killed: 0,
      survived: 0,
      timedOut: 0,
      score: 100,
      survivors: [],
      mutants,
    }
  }

  if (testFiles.length === 0) {
    throw new Error(`No core tests found for ${relative(repoRoot, absTarget)}. Pass --test <path> explicitly.`)
  }

  const workDir = await mkdtemp(join(tmpdir(), 'umstack-mutate-'))
  const runWith = async (name, content, timeoutMs) => {
    const file = join(workDir, `${name}.ts`)
    await writeFile(file, content, 'utf8')
    return runVitest(testFiles, { UMSTACK_MUTATE_TARGET: absTarget, UMSTACK_MUTATE_FILE: file }, timeoutMs)
  }
  try {
    // The unchanged code goes the same way as a mutant. If it fails, every mutant would look found.
    const baseline = await runWith('unchanged', source)
    if (baseline.status !== 'survived') {
      throw new Error(`The tests fail without a mutant for ${relative(repoRoot, absTarget)} (${testFiles.join(', ')}). Fix them first.`)
    }
    // A busy computer is not an endless loop.
    const timeoutMs = Math.max(20_000, Math.ceil(baseline.durationMs) * 10)
    const outcomes = await mapConcurrent(mutants, workers, async mutant => {
      const { status } = await runWith(`mutant-${mutant.id}`, applyMutant(source, mutant), timeoutMs)
      return { mutant, status }
    })

    const killed = outcomes.filter(o => o.status === 'killed').length
    const timedOut = outcomes.filter(o => o.status === 'timeout').length
    const survivors = outcomes.filter(o => o.status === 'survived').map(o => o.mutant)
    const total = mutants.length
    const score = total === 0 ? 100 : Math.round(((killed + timedOut) / total) * 1000) / 10

    return {
      file: relative(repoRoot, absTarget),
      tests: testFiles,
      total,
      killed,
      survived: survivors.length,
      timedOut,
      score,
      survivors,
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

export function parseArgs(argv) {
  const files = []
  const tests = []
  let changed = false
  let baseRef = 'HEAD'
  let workers = 2
  let threshold = null
  let dryRun = false
  let json = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--file' || arg === '-f') {
      files.push(argv[++i])
    } else if (arg === '--test' || arg === '-t') {
      tests.push(argv[++i])
    } else if (arg === '--changed') {
      changed = true
      if (argv[i + 1] && !argv[i + 1].startsWith('-')) baseRef = argv[++i]
    } else if (arg === '--workers' || arg === '-w') {
      workers = Math.max(1, Math.min(2, Number(argv[++i]) || 1))
    } else if (arg === '--threshold') {
      threshold = Number(argv[++i])
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--json') {
      json = true
    } else if (!arg.startsWith('-')) {
      files.push(arg)
    }
  }
  return { files, tests, changed, baseRef, workers, threshold, dryRun, json }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2))
  const targets = opts.changed ? discoverChangedCoreFiles(opts.baseRef) : opts.files
  if (targets.length === 0) {
    console.log(opts.changed
      ? `No changed files under packages/core/src relative to ${opts.baseRef}.`
      : 'Usage: node scripts/mutate-core.mjs --file packages/core/src/<name>.ts [--workers 2] | --changed [baseRef]')
    process.exit(opts.changed ? 0 : 1)
  }

  const reports = []
  for (const file of targets) {
    const report = await mutateFile(file, {
      tests: opts.tests,
      workers: opts.workers,
      dryRun: opts.dryRun,
    })
    reports.push(report)
  }
  const summary = summarizeResults(reports)

  if (opts.json) {
    console.log(JSON.stringify({ summary, files: reports }, null, 2))
  } else {
    for (const r of reports) {
      console.log(`\n${r.file} (${r.tests.join(', ')})`)
      if (opts.dryRun) {
        console.log(`  Mutants: ${r.total}, not run`)
        continue
      }
      console.log(`  Mutants: ${r.total} | Killed: ${r.killed} | Timeout: ${r.timedOut} | Survived: ${r.survived} | Score: ${r.score}%`)
      for (const s of r.survivors) {
        console.log(`  [SURVIVED] L${s.line}:${s.column} (${s.kind}) ${JSON.stringify(s.original)} -> ${JSON.stringify(s.replacement)}`)
      }
    }
    if (!opts.dryRun) console.log(`\nOverall: ${summary.killed}/${summary.total} killed (${summary.score}%), ${summary.survived} survived, workers=${opts.workers}`)
  }

  if (opts.threshold !== null && summary.score < opts.threshold) {
    console.error(`Mutation score ${summary.score}% is below threshold ${opts.threshold}%.`)
    process.exitCode = 1
  }
}
