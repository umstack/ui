import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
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
    assert.ok(task.requirements.length >= 3, `${task.id}: too few requirements`)
    for (const { component, inside, outside, why } of task.requirements) {
      assert.ok(why, task.id)
      for (const slug of [component, inside, outside].flat().filter(Boolean)) {
        assert.ok(knownSlugs.has(slug), `${task.id}: unknown component slug "${slug}" in a requirement`)
      }
    }
  }
})

test('all ten good sample screens pass with high scores and zero errors', async () => {
  const report = await scoreDirectory(goodDir, { compile: false })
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
  const report = await scoreDirectory(badDir, { compile: false })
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
  const goodRun = spawnSync(process.execPath, [scoreScript, goodDir, '--no-compile', '--json'], { cwd: root, encoding: 'utf8' })
  assert.equal(goodRun.status, 0, goodRun.stderr)
  const goodJson = JSON.parse(goodRun.stdout)
  assert.equal(goodJson.passedCount, 10)

  const badRun = spawnSync(process.execPath, [scoreScript, badDir, '--task', '02-delete-confirmation', '--no-compile', '--json'], { cwd: root, encoding: 'utf8' })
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

const tasks = await loadTasks()
const manifest = await loadPropsManifest()
const taskOf = id => tasks.find(task => task.id.startsWith(id))
const goodCode = id => readFileSync(resolve(goodDir, readdirSync(goodDir).find(file => file.startsWith(id))), 'utf8')
const scoreAs = (id, code, framework = taskOf(id).framework, compileErrors) => scoreScreen(taskOf(id), code, framework, manifest, compileErrors)

test('a screen that only names the right components fails every task', () => {
  for (const task of tasks) {
    const components = [...new Set([...task.requiredGroups.map(([slug]) => slug), ...task.requirements.flatMap(({ component }) => component ? [component].flat()[0] : [])])]
      .map(slug => manifest.components.find(component => component.slug === slug).frameworks.react.exportName)
    const code = `
      import { ${components.join(', ')} } from '@umstack/react'
      import '@umstack/core/css'
      export const Screen = props => <main>${components.map(name => `<${name} {...props} />`).join('')}</main>
    `
    const result = scoreScreen(task, code, 'react', manifest)
    assert.deepEqual(result.missingGroups, [], task.id)
    assert.equal(result.errorCount, 0, `${task.id}: ${JSON.stringify(result.issues)}`)
    assert.ok(result.unmetRequirements.length > 0 && !result.passed, `${task.id} passed without any behaviour`)
  }
})

// One mistake in an otherwise good screen, which the component names alone would not show.
for (const [id, mistake, from, to] of [
  ['01', 'the error is always visible', "{error ? <Alert color=\"danger\" variant=\"flat\" title=\"Sign in failed\">{error}</Alert> : null}", '<Alert color="danger" title="Sign in failed">Error</Alert>'],
  ['01', 'the password is readable', 'type="password"', 'type="text"'],
  ['01', 'nothing handles the form', '<form onSubmit={handleSubmit}>', '<form>'],
  ['02', 'the dialog cannot be opened', ' onClick={() => setOpen(true)}', ''],
  ['02', 'the footer buttons do nothing', / onClick=\{\(\) => setOpen\(false\)\}/g, ''],
  ['03', 'the picker has no people', '        items={directory}\n', ''],
  ['04', 'the amount is not converted', "toMinorUnits(amount, 'UAH')", 'amount'],
  ['04', 'another currency', 'currency="UAH"', 'currency="USD"'],
  ['05', 'the search text filters nothing', '.includes(query.value.trim().toLowerCase())', ".includes('')"],
  ['05', 'the page changes nothing', 'matching.value.slice((page.value - 1) * pageSize, page.value * pageSize)', 'matching.value'],
  ['05', 'the empty state is always visible', '<EmptyState v-else', '<EmptyState'],
  ['06', 'the switch does not change', ' onValueChange={(next) => { notifications = next }}', ''],
  ['07', 'a stepper with one step', '        <StepperItem value="date" title="Start date" />\n', ''],
  ['08', 'the menu has one action', '        <um-menu-item value="archive">Archive</um-menu-item>\n', ''],
  ['09', 'the chart has no data', ' series={revenueSeries}', ' {...chart}'],
  ['10', 'the diff is empty', /\s+(?:old|new)-text="[^"]*"/g, ''],
  ['10', 'consent is optional', ' required>', '>'],
  ['10', 'the elements are never registered', "import '@umstack/web'", ''],
]) {
  test(`${id}: ${mistake}`, () => {
    const code = goodCode(id)
    const broken = code.replace(from, to)
    assert.notEqual(broken, code, 'the good screen no longer contains this part')
    assert.equal(scoreAs(id, code).passed, true)
    assert.equal(scoreAs(id, broken).passed, false)
  })
}

test('a package name in a comment is not an import', () => {
  const code = goodCode('02').replace("import '@umstack/core/css'", "// import '@umstack/core/css'")
  const result = scoreAs('02', code)
  assert.equal(result.cssPresent, false)
  assert.equal(result.passed, false)
})

test('a screen that does not compile fails', () => {
  assert.equal(scoreAs('02', goodCode('02')).compiles, null)
  assert.equal(scoreAs('02', goodCode('02'), 'react', '').passed, true)
  const result = scoreAs('02', goodCode('02'), 'react', '02-delete-confirmation.tsx(6,1): error TS2322')
  assert.equal(result.compiles, false)
  assert.equal(result.breakdown.apiAndProps, 0)
  assert.equal(result.passed, false)
})

test('a correct screen written in another way passes too', () => {
  const table = scoreAs('05', `
    import { useState } from 'react'
    import { Chip, EmptyState, Pagination, SearchInput, Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react'
    import '@umstack/core/css'

    function UserRow({ user }: { user: User }) {
      return <TableRow><TableCell>{user.name}</TableCell><TableCell>{user.role}</TableCell><TableCell><Chip>{user.status}</Chip></TableCell></TableRow>
    }

    export function Directory({ users }: { users: User[] }) {
      const [search, setSearch] = useState('')
      const [current, setCurrent] = useState(1)
      const found = users.filter(({ name }) => name.includes(search))
      const rows = found.slice(current * 10 - 10, current * 10).map(user => <UserRow key={user.id} user={user} />)
      return (
        <>
          <SearchInput aria-label="Search people" value={search} onValueChange={setSearch} />
          {found.length === 0 && <EmptyState title="Nobody found" />}
          <Table aria-label="People">
            <TableHeader><TableColumn>Name</TableColumn><TableColumn>Role</TableColumn><TableColumn>Status</TableColumn></TableHeader>
            <TableBody>{rows}</TableBody>
          </Table>
          <Pagination total={Math.ceil(found.length / 10)} page={current} onPageChange={setCurrent} />
        </>
      )
    }
  `, 'react')
  assert.deepEqual(table.unmetRequirements, [])
  assert.equal(table.passed, true, JSON.stringify(table.issues))

  const drawer = scoreAs('06', `
    <script setup lang="ts">
    import { ref } from 'vue'
    import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select, Switch } from '@umstack/vue'
    import '@umstack/core/css'
    const open = ref(false)
    const notify = ref(true)
    const language = ref('uk')
    </script>
    <template>
      <Button @click="open = true">Settings</Button>
      <Drawer v-model:open="open">
        <DrawerHeader>Settings</DrawerHeader>
        <DrawerBody>
          <Switch v-model="notify">Notifications</Switch>
          <Select v-model:value="language" label="Language" :options="[{ value: 'uk', label: 'Українська' }]" />
        </DrawerBody>
        <DrawerFooter><Button @click="open = false">Close</Button></DrawerFooter>
      </Drawer>
    </template>
  `, 'vue')
  assert.deepEqual(drawer.unmetRequirements, [])
})
