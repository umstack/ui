import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkCode } from '../../packages/mcp/src/code-checker.ts'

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

function hasPublicPackageUsage(code, framework) {
  if (framework === 'web') {
    return /@umstack\/web/.test(code) || /<um-[a-z][a-z0-9-]*\b/.test(code)
  }
  return new RegExp(`['"]@umstack/${framework}(?:/[^'"]+)?['"]`).test(code)
}

function hasCssImport(code, framework) {
  if (framework === 'web') return true
  return /@umstack\/core\/css(?:\/[a-z0-9-]+)?/.test(code)
}

/** Score a single screen submission on a 100-point rubric. */
export function scoreScreen(task, code, framework, manifest) {
  const check = checkCode(code, framework, manifest)
  const detected = new Set(check.detectedComponents)

  // 1. Component choice (30 points)
  const missingGroups = []
  let satisfiedGroups = 0
  for (const group of task.requiredGroups) {
    if (group.some(slug => detected.has(slug))) {
      satisfiedGroups++
    } else {
      missingGroups.push(group)
    }
  }
  const forbiddenUsed = (task.forbiddenComponents ?? []).filter(slug => detected.has(slug))
  const groupRatio = task.requiredGroups.length > 0 ? satisfiedGroups / task.requiredGroups.length : 1
  const componentChoiceScore = Math.max(0, Math.round(groupRatio * 30) - forbiddenUsed.length * 10)

  // 2. Public API & props validity (25 points)
  let apiScore = 25
  const publicImportPresent = hasPublicPackageUsage(code, framework)
  if (!publicImportPresent) apiScore -= 10
  for (const issue of check.issues) {
    if (issue.rule === 'no-internal-imports' || issue.rule === 'no-react-in-remix' || issue.rule === 'no-solid1-in-solid') {
      apiScore -= 10
    } else if (issue.rule === 'unknown-prop' || issue.rule === 'invalid-prop-value' || issue.rule === 'remix-setup-prop') {
      apiScore -= 8
    }
  }
  apiScore = Math.max(0, apiScore)

  // 3. Accessibility & interaction rules (30 points)
  let a11yScore = 30
  for (const issue of check.issues) {
    if (
      issue.rule === 'button-accessible-name'
      || issue.rule === 'field-accessible-name'
      || issue.rule === 'dialog-accessible-name'
      || issue.rule === 'dialog-open-change'
      || issue.rule === 'no-nested-interactive'
    ) {
      a11yScore -= 10
    } else if (issue.rule === 'form-submit-button') {
      a11yScore -= 8
    }
  }
  a11yScore = Math.max(0, a11yScore)

  // 4. Styling & domain rules (15 points)
  let domainScore = 15
  const cssPresent = !task.requireCssImport || hasCssImport(code, framework)
  if (!cssPresent) domainScore -= 5
  for (const issue of check.issues) {
    if (issue.rule === 'money-no-parsefloat' || issue.rule === 'phone-no-masked-input') {
      domainScore -= 8
    } else if (issue.rule === 'no-direct-color') {
      domainScore -= 5
    }
  }
  domainScore = Math.max(0, domainScore)

  const totalScore = componentChoiceScore + apiScore + a11yScore + domainScore
  const passed = totalScore >= 80 && check.errorCount === 0 && missingGroups.length === 0 && forbiddenUsed.length === 0 && publicImportPresent

  return {
    taskId: task.id,
    title: task.title,
    framework,
    passed,
    totalScore,
    breakdown: {
      componentChoice: componentChoiceScore,
      apiAndProps: apiScore,
      accessibility: a11yScore,
      stylingAndDomain: domainScore,
    },
    detectedComponents: check.detectedComponents,
    missingGroups,
    forbiddenUsed,
    publicImportPresent,
    cssPresent,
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

/** Score a directory of agent-generated screens against the 10-task benchmark. */
export async function scoreDirectory(submissionsDir, options = {}) {
  const tasks = await loadTasks()
  const manifest = await loadPropsManifest()
  const selected = options.taskId
    ? tasks.filter(t => t.id === options.taskId)
    : tasks

  if (selected.length === 0) {
    throw new Error(`Unknown task id: ${options.taskId}`)
  }

  const results = []
  for (const task of selected) {
    const framework = options.framework ?? task.framework
    const filePath = await resolveTaskFile(submissionsDir, task)
    if (!filePath) {
      results.push({
        taskId: task.id,
        title: task.title,
        framework,
        file: null,
        passed: false,
        totalScore: 0,
        breakdown: { componentChoice: 0, apiAndProps: 0, accessibility: 0, stylingAndDomain: 0 },
        detectedComponents: [],
        missingGroups: task.requiredGroups,
        forbiddenUsed: [],
        publicImportPresent: false,
        cssPresent: false,
        errorCount: 1,
        warningCount: 0,
        issues: [{
          rule: 'missing-submission',
          severity: 'error',
          line: 1,
          column: 1,
          message: `Missing file ${task.id}${task.fileExtension ?? '.tsx'} in ${submissionsDir}.`,
        }],
      })
      continue
    }
    const code = await readFile(filePath, 'utf8')
    const scored = scoreScreen(task, code, framework, manifest)
    results.push({ ...scored, file: filePath })
  }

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

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--json') json = true
    else if (arg === '--framework') framework = args[++i]
    else if (arg === '--task') taskId = args[++i]
    else if (!arg.startsWith('-')) dir = arg
  }

  if (!dir) {
    console.error('Usage: node evals/agent-screens/score.mjs <submissions-dir> [--framework <fw>] [--task <id>] [--json]')
    process.exit(2)
  }

  const resolvedDir = resolve(process.cwd(), dir)
  const report = await scoreDirectory(resolvedDir, { framework, taskId })
  if (json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(formatTable(report))
  }
  process.exit(report.allPassed ? 0 : 1)
}
