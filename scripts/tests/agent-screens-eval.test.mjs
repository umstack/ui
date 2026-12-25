import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadPropsManifest, loadTasks, scoreDirectory, scoreScreen } from '../../evals/agent-screens/score.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const scoreScript = resolve(root, 'evals/agent-screens/score.mjs')
const goodDir = resolve(root, 'evals/agent-screens/fixtures/good')
const badDir = resolve(root, 'evals/agent-screens/fixtures/bad')

test('tasks.json defines ten distinct tasks referencing real components in docs/props-manifest.json', async () => {
  const tasks = await loadTasks()
  const manifest = await loadPropsManifest()
  const knownSlugs = new Set(manifest.components.map(c => c.slug))

  assert.equal(tasks.length, 10)
  assert.equal(new Set(tasks.map(t => t.id)).size, 10)

  for (const task of tasks) {
    assert.ok(task.title && task.titleUk && task.prompt, task.id)
    assert.ok(Array.isArray(task.requiredGroups) && task.requiredGroups.length > 0, task.id)
    for (const group of task.requiredGroups) {
      for (const slug of group) {
        assert.ok(knownSlugs.has(slug), `${task.id}: unknown required component slug "${slug}"`)
      }
    }
    for (const slug of task.forbiddenComponents ?? []) {
      assert.ok(knownSlugs.has(slug), `${task.id}: unknown forbidden component slug "${slug}"`)
    }
  }
})

test('all ten good sample screens pass with high scores and zero errors', async () => {
  const report = await scoreDirectory(goodDir)
  assert.equal(report.taskCount, 10)
  assert.equal(report.passedCount, 10, JSON.stringify(report.results.filter(r => !r.passed), null, 2))
  assert.equal(report.allPassed, true)
  assert.ok(report.averageScore >= 95, `Expected >=95 average on good fixtures, got ${report.averageScore}`)
  for (const r of report.results) {
    assert.equal(r.passed, true, `${r.taskId}: ${JSON.stringify(r.issues)}`)
    assert.equal(r.errorCount, 0, r.taskId)
    assert.deepEqual(r.missingGroups, [], r.taskId)
  }
})

test('all ten bad sample screens fail with expected domain, accessibility, and prop diagnostics', async () => {
  const report = await scoreDirectory(badDir)
  assert.equal(report.taskCount, 10)
  assert.equal(report.passedCount, 0)
  assert.equal(report.allPassed, false)
  assert.ok(report.averageScore < 70, `Expected <70 average on bad fixtures, got ${report.averageScore}`)

  const byId = new Map(report.results.map(r => [r.taskId, r]))
  const rulesOf = (id) => new Set(byId.get(id).issues.map(i => i.rule))

  assert.ok(rulesOf('01-sign-in-form').has('field-accessible-name'))
  assert.ok(rulesOf('01-sign-in-form').has('invalid-prop-value'))
  assert.ok(rulesOf('01-sign-in-form').has('unknown-prop'))
  assert.ok(rulesOf('01-sign-in-form').has('form-submit-button'))

  assert.ok(rulesOf('02-delete-confirmation').has('dialog-accessible-name'))
  assert.ok(rulesOf('02-delete-confirmation').has('dialog-open-change'))

  assert.deepEqual(byId.get('03-bulk-member-picker').forbiddenUsed, ['checkbox-group'])
  assert.ok(rulesOf('03-bulk-member-picker').has('unknown-prop'))

  assert.ok(rulesOf('04-invoice-payment-form').has('money-no-parsefloat'))
  assert.ok(rulesOf('04-invoice-payment-form').has('phone-no-masked-input'))

  assert.ok(rulesOf('05-filterable-users-table').has('no-internal-imports'))
  assert.ok(rulesOf('05-filterable-users-table').has('invalid-prop-value'))
  assert.ok(rulesOf('05-filterable-users-table').has('no-direct-color'))

  assert.ok(rulesOf('06-settings-drawer').has('dialog-accessible-name'))
  assert.ok(rulesOf('06-settings-drawer').has('dialog-open-change'))

  assert.ok(rulesOf('07-course-enrollment-stepper').has('no-react-in-remix'))
  assert.ok(rulesOf('07-course-enrollment-stepper').has('remix-setup-prop'))

  assert.ok(rulesOf('08-icon-toolbar-and-menu').has('button-accessible-name'))
  assert.ok(rulesOf('08-icon-toolbar-and-menu').has('no-nested-interactive'))

  assert.ok(rulesOf('09-analytics-overview').has('no-solid1-in-solid'))
  assert.ok(rulesOf('09-analytics-overview').has('unknown-prop'))

  assert.ok(rulesOf('10-contract-approval').has('field-accessible-name'))
  assert.ok(rulesOf('10-contract-approval').has('form-submit-button'))
})

test('CLI exits 0 for good fixtures, 1 for bad fixtures, and supports --json and --task filters', () => {
  const goodRun = spawnSync(process.execPath, [scoreScript, goodDir, '--json'], { cwd: root, encoding: 'utf8' })
  assert.equal(goodRun.status, 0, goodRun.stderr)
  const goodJson = JSON.parse(goodRun.stdout)
  assert.equal(goodJson.passedCount, 10)

  const badRun = spawnSync(process.execPath, [scoreScript, badDir, '--task', '02-delete-confirmation', '--json'], { cwd: root, encoding: 'utf8' })
  assert.equal(badRun.status, 1)
  const badJson = JSON.parse(badRun.stdout)
  assert.equal(badJson.taskCount, 1)
  assert.equal(badJson.results[0].passed, false)
})

test('forbidden component alone fails a screen even when all required groups and rules pass', async () => {
  const tasks = await loadTasks()
  const manifest = await loadPropsManifest()
  const task = tasks.find(t => t.id === '03-bulk-member-picker')
  const code = `
    import { Button, Checkbox, CheckboxGroup, MultiAutocomplete } from '@umstack/react'
    import '@umstack/core/css'
    export function Picker() {
      return (
        <form onSubmit={(e) => e.preventDefault()}>
          <MultiAutocomplete label="Members" items={[]} />
          <CheckboxGroup label="Extra"><Checkbox>A</Checkbox></CheckboxGroup>
          <Button type="submit">Save</Button>
        </form>
      )
    }
  `
  const res = scoreScreen(task, code, 'react', manifest)
  assert.equal(res.errorCount, 0)
  assert.deepEqual(res.missingGroups, [])
  assert.deepEqual(res.forbiddenUsed, ['checkbox-group'])
  assert.equal(res.passed, false)
})
