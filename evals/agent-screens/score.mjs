import { readFile, stat } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compiledFrameworks, compileExamples } from '../../scripts/compile-examples.mjs'
import { unmetRequirements } from './requirements.mjs'
import { checkCode, readScreen } from './source-checker.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const TASKS_PATH = resolve(root, 'evals/agent-screens/tasks.json')
const MANIFEST_PATH = resolve(root, 'docs/props-manifest.json')
const EXTENSIONS = ['.tsx', '.ts', '.vue', '.svelte', '.html', '.jsx']

export async function loadTasks(path = TASKS_PATH) {
  return JSON.parse(await readFile(path, 'utf8'))
}

export async function loadPropsManifest(path = MANIFEST_PATH) {
  return JSON.parse(await readFile(path, 'utf8'))
}

function hasPublicImport(code, framework) {
  const name = `@umstack/${framework}(?:/[^'"]+)?`
  return new RegExp(`(?:from|import)\\s*['"]${name}['"]`).test(code)
    || (framework === 'web' && /<script\b[^>]*\bsrc\s*=\s*["'][^"']*@umstack\/web/.test(code))
}

const hasCssImport = code => /@?import\s*(?:url\()?['"]@umstack\/core\/css(?:\/[a-z0-9-]+)?['"]/.test(code)

const penalties = {
  api: {
    'no-internal-imports': 10, 'no-react-in-remix': 10, 'no-solid1-in-solid': 10, 'wrong-adapter': 10, 'unknown-component': 10,
    'missing-import': 8, 'missing-prop': 8, 'unknown-prop': 8, 'invalid-prop-value': 8, 'remix-setup-prop': 8,
  },
  accessibility: {
    'button-accessible-name': 10, 'field-accessible-name': 10, 'dialog-accessible-name': 10, 'dialog-open-change': 10,
    'no-nested-interactive': 10, 'form-submit-button': 8,
  },
  domain: { 'money-no-parsefloat': 6, 'phone-no-masked-input': 6, 'no-direct-color': 4 },
}
const deduct = (points, issues, costs) => Math.max(0, issues.reduce((left, { rule }) => left - (costs[rule] ?? 0), points))

/**
 * Score one screen on a 100-point rubric. `compileErrors` is the output of the framework's compiler:
 * an empty string when the screen compiles, undefined when it was not compiled.
 */
export function scoreScreen(task, code, framework, manifest, compileErrors) {
  const check = checkCode(code, framework, manifest)
  const detected = new Set(check.detectedComponents)
  const screen = { ...readScreen(code, framework, manifest), framework }

  const missingGroups = task.requiredGroups.filter(group => !group.some(slug => detected.has(slug)))
  const forbiddenUsed = (task.forbiddenComponents ?? []).filter(slug => detected.has(slug))
  const unmet = unmetRequirements(task.requirements, screen).map(({ why }) => why)
  const publicImportPresent = hasPublicImport(screen.code, framework)
  const cssPresent = !task.requireCssImport || hasCssImport(screen.code)

  const breakdown = {
    componentChoice: Math.max(0, Math.round((1 - missingGroups.length / task.requiredGroups.length) * 20) - forbiddenUsed.length * 10),
    behavior: Math.round((1 - unmet.length / task.requirements.length) * 30),
    apiAndProps: compileErrors ? 0 : deduct(publicImportPresent ? 20 : 10, check.issues, penalties.api),
    accessibility: deduct(20, check.issues, penalties.accessibility),
    stylingAndDomain: deduct(cssPresent ? 10 : 5, check.issues, penalties.domain),
  }

  return {
    taskId: task.id,
    title: task.title,
    framework,
    passed: check.errorCount === 0 && !compileErrors && missingGroups.length === 0 && forbiddenUsed.length === 0
      && unmet.length === 0 && publicImportPresent && cssPresent,
    totalScore: Object.values(breakdown).reduce((sum, points) => sum + points, 0),
    breakdown,
    detectedComponents: check.detectedComponents,
    missingGroups,
    forbiddenUsed,
    unmetRequirements: unmet,
    publicImportPresent,
    cssPresent,
    compiles: compileErrors === undefined ? null : compileErrors === '',
    ...(compileErrors ? { compileErrors } : {}),
    errorCount: check.errorCount,
    warningCount: check.warningCount,
    issues: check.issues,
  }
}

async function resolveTaskFile(dir, task) {
  const candidates = task.fileExtension
    ? [task.fileExtension, ...EXTENSIONS.filter(ext => ext !== task.fileExtension)]
    : EXTENSIONS
  for (const ext of candidates) {
    const filePath = resolve(dir, `${task.id}${ext}`)
    try {
      const info = await stat(filePath)
      if (info.isFile()) return filePath
    } catch {
      // try next extension
    }
  }
  return null
}

/** Score a directory of agent-generated screens against the ten tasks. `compile: false` skips the framework compilers. */
export async function scoreDirectory(submissionsDir, options = {}) {
  const tasks = await loadTasks()
  const manifest = await loadPropsManifest()
  const selected = options.taskId
    ? tasks.filter(t => t.id === options.taskId)
    : tasks

  if (selected.length === 0) {
    throw new Error(`Unknown task id: ${options.taskId}`)
  }

  const scoreTask = async task => {
    const framework = options.framework ?? task.framework
    const file = await resolveTaskFile(submissionsDir, task)
    const code = file ? await readFile(file, 'utf8') : ''
    const compiled = file && options.compile !== false && compiledFrameworks.includes(framework)
      ? await compileExamples(framework, [{ name: basename(file), code }])
      : undefined
    const scored = scoreScreen(task, code, framework, manifest, compiled)
    if (file) return { ...scored, file }
    const breakdown = Object.fromEntries(Object.keys(scored.breakdown).map(key => [key, 0]))
    const message = `Missing file ${task.id}${task.fileExtension} in ${submissionsDir}.`
    return { ...scored, file: null, totalScore: 0, breakdown, errorCount: 1, issues: [{ rule: 'missing-submission', severity: 'error', line: 1, column: 1, message }] }
  }
  // Three compilers at a time, so that a run does not take over the computer.
  const results = []
  for (let i = 0; i < selected.length; i += 3) results.push(...await Promise.all(selected.slice(i, i + 3).map(scoreTask)))

  const passedCount = results.filter(r => r.passed).length
  const averageScore = results.length > 0
    ? Math.round((results.reduce((sum, r) => sum + r.totalScore, 0) / results.length) * 10) / 10
    : 0

  return {
    directory: submissionsDir,
    taskCount: results.length,
    passedCount,
    failedCount: results.length - passedCount,
    averageScore,
    allPassed: passedCount === results.length,
    results,
  }
}

function formatTable(report) {
  const lines = [
    `Agent Screen Eval: ${report.passedCount}/${report.taskCount} passed (average ${report.averageScore}/100)`,
    '',
    'Task                          Framework  Score  Status  Errors  Warnings',
    '----------------------------  ---------  -----  ------  ------  --------',
  ]
  for (const r of report.results) {
    const id = r.taskId.padEnd(28)
    const fw = r.framework.padEnd(9)
    const sc = String(r.totalScore).padStart(5)
    const st = (r.passed ? 'PASS' : 'FAIL').padEnd(6)
    const err = String(r.errorCount).padStart(6)
    const warn = String(r.warningCount).padStart(8)
    lines.push(`${id}  ${fw}  ${sc}  ${st}  ${err}  ${warn}`)
    if (!r.passed) {
      for (const group of r.missingGroups) {
        lines.push(`  - missing component from: ${group.join(' | ')}`)
      }
      for (const forbidden of r.forbiddenUsed) {
        lines.push(`  - forbidden component used: ${forbidden}`)
      }
      for (const requirement of r.unmetRequirements) lines.push(`  - not done: ${requirement}`)
      if (!r.publicImportPresent) lines.push(`  - no import from @umstack/${r.framework}`)
      if (!r.cssPresent) lines.push('  - @umstack/core/css is not imported')
      if (r.compileErrors) lines.push('  - does not compile:', ...r.compileErrors.split('\n').map(line => `      ${line}`))
      for (const issue of r.issues) {
        lines.push(`  - [${issue.severity}] ${issue.rule} (L${issue.line}): ${issue.message}`)
      }
    }
  }
  return lines.join('\n')
}

// CLI entrypoint
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  let dir
  let framework
  let taskId
  let json = false
  let compile = true

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--json') json = true
    else if (arg === '--no-compile') compile = false
    else if (arg === '--framework') framework = args[++i]
    else if (arg === '--task') taskId = args[++i]
    else if (!arg.startsWith('-')) dir = arg
  }

  if (!dir) {
    console.error('Usage: node evals/agent-screens/score.mjs <submissions-dir> [--framework <fw>] [--task <id>] [--no-compile] [--json]')
    process.exit(2)
  }

  const resolvedDir = resolve(process.cwd(), dir)
  const report = await scoreDirectory(resolvedDir, { framework, taskId, compile })
  if (json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(formatTable(report))
  }
  process.exit(report.allPassed ? 0 : 1)
}
