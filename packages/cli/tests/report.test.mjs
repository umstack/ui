import assert from 'node:assert/strict'
import { chmodSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { createProject, run, write } from './support/project.mjs'

function reportJson(root, ...directories) {
  const result = run(root, 'report', ...directories, '--json')
  assert.equal(result.status, 0, result.stderr)
  return JSON.parse(result.stdout)
}

/** Component names with their props, as the report counts them in one file. */
function countIn(t, name, source) {
  const root = createProject(t, { [name]: source })
  return Object.fromEntries(reportJson(root).components.map(item => [item.name, item.props]))
}

test('counts components, props and versions over several applications', (t) => {
  const root = createProject(t, {
    'web/package.json': { name: 'portal-web', dependencies: { '@umstack/core': '^0.1.0', '@umstack/react': '^0.1.0' } },
    'web/src/page.tsx': `import { Button as Save, Input } from '@umstack/react'
import * as Um from '@umstack/react'
import { Card } from './card'
export const Page = () => <Card><Save variant="solid" color="primary" disabled>Save</Save><Um.Button variant="light" /><Input {...{}} label="Email" /></Card>
`,
    'admin/package.json': { name: 'portal-admin', dependencies: { '@umstack/core': '^0.2.0', '@umstack/remix': '^0.2.0' } },
    'admin/index.html': '<um-button variant="bordered">Delete</um-button>\n',
    'admin/src/nav.tsx': "import { Button } from '@umstack/remix'\nexport const Nav = () => <Button setup={{ variant: 'flat' }}>Go</Button>\n",
  })
  const { apps, components, versionDrift } = reportJson(root, 'web', 'admin', './web')
  assert.deepEqual(apps.map(app => app.directory), ['web', 'admin'])
  assert.deepEqual(components, [
    { name: 'Button', total: 4, apps: ['portal-admin', 'portal-web'], props: { variant: 3, color: 1, disabled: 1, setup: 1, 'setup.variant': 1 } },
    { name: 'Input', total: 1, apps: ['portal-web'], props: { '{...}': 1, label: 1 } },
  ])
  assert.deepEqual(versionDrift, [{ package: '@umstack/core', versions: { '^0.1.0': ['portal-web'], '^0.2.0': ['portal-admin'] } }])

  assert.match(run(root, 'report', 'web').stdout, /portal-web \(1 file, 2 components, 3 uses\)[^]*Button +2 +apps: portal-web +props: variant \(2\)/)
  assert.match(run(root, 'report', 'web', 'admin', '--markdown').stdout, /\| `Button` \| 4 \| portal-admin, portal-web \| `variant` \(3\)[^]*## Different versions/)
})

test('counts Vue, Svelte, Angular and plain elements', (t) => {
  assert.deepEqual(countIn(t, 'View.vue', `<script setup lang="ts">
import { Modal, TabList, Button as Save } from '@umstack/vue'
</script>
<template>
  <!-- <Save old /> -->
  <Modal v-model:open="open" :size="a > b ? 'sm' : 'lg'" @close="stop"><template #footer /></Modal>
  <tab-list v-if="open" v-bind="rest" />
  <Save disabled>Save</Save>
</template>
<style>a > b { color: red }</style>
`), { Button: { disabled: 1 }, Modal: { close: 1, open: 1, size: 1 }, TabList: { '{...}': 1 } })

  assert.deepEqual(countIn(t, 'View.svelte', `<script lang="ts">
  import * as Um from '@umstack/svelte'
</script>
<Um.Modal bind:open {size} {...rest} onclose={() => { if (a > b) stop('}') }}>Text</Um.Modal>
`), { Modal: { onclose: 1, open: 1, size: 1, '{...}': 1 } })

  assert.deepEqual(countIn(t, 'view.component.ts', "@Component({ template: `<um-button [disabled]=\"busy\" (click)=\"save()\" [(open)]=\"open\" *ngIf=\"open\">Save</um-button>` })\nexport class View {}\n"),
    { Button: { click: 1, disabled: 1, open: 1 } })

  assert.deepEqual(countIn(t, 'view.tsx', "// <um-button>\nexport const View = () => <um-button onClick={() => a > b} variant=\"flat\" />\n"), { Button: { onClick: 1, variant: 1 } })
})

test('survives props that are named like object members', (t) => {
  assert.deepEqual(countIn(t, 'a.html', '<um-button constructor toString>x</um-button>'), { Button: { constructor: 1, toString: 1 } })
})

test('names the files that are not in the numbers', (t) => {
  const root = createProject(t, {
    'broken.tsx': "import { Button } from '@umstack/react'\nconst = <Button />\n",
    'secret.tsx': "import { Button } from '@umstack/react'\n",
    'fine.html': '<um-button>x</um-button>',
  })
  chmodSync(join(root, 'secret.tsx'), 0o000)
  assert.deepEqual(reportJson(root).apps[0].filesSkipped, ['broken.tsx', 'secret.tsx'])
  assert.match(run(root, 'report').stdout, /not counted, could not be read: broken\.tsx, secret\.tsx/)
  assert.match(run(root, 'report', '--markdown').stdout, /`broken\.tsx`, `secret\.tsx`/)
})

test('shows no secrets, no place on this computer and nothing from outside the folder', (t) => {
  const outside = createProject(t, { 'private.html': '<um-button data-token="1">x</um-button>' })
  const root = createProject(t, {
    'node_modules/@umstack/core/package.json': { version: '9.9.9' },
    'app/package.json': { dependencies: { '@umstack/react': 'git+https://user:s3cret@example.com/react.git', '@umstack/core': '^0.1.0' } },
    'app/.env': 'KEY=s3cret',
    'app/view.html': '<um-chip title="s3cret">x</um-chip>',
  })
  symlinkSync(outside, join(root, 'app/linked'))
  symlinkSync(join(outside, 'private.html'), join(root, 'app/linked.html'))
  for (const options of [[], ['--json'], ['--markdown']]) {
    const { stdout } = run(root, 'report', 'app', ...options)
    assert.match(stdout, /Chip/)
    assert.doesNotMatch(stdout, /s3cret|example\.com|data-token|9\.9\.9/)
    assert.ok(!stdout.includes(root) && !stdout.includes(outside))
  }
})

test('keeps Markdown tables whole', (t) => {
  const root = createProject(t, { 'package.json': { name: 'a|b', dependencies: { '@umstack/core': '^0.1.0 || ^0.2.0' } }, 'a.html': '<um-button>x</um-button>' })
  const rows = run(root, 'report', '--markdown').stdout.split('\n').filter(line => line.startsWith('| a'))
  assert.deepEqual(rows, ['| a\\|b | `@umstack/core@^0.1.0 \\|\\| ^0.2.0` | 1 | 1 |'])
})

test('tells two applications with one name apart', (t) => {
  const root = createProject(t, {})
  for (const name of ['one', 'two']) write(root, { [`${name}/package.json`]: { name: 'app' }, [`${name}/a.html`]: '<um-button>x</um-button>' })
  assert.deepEqual(reportJson(root, 'one', 'two').components[0].apps, ['app (one)', 'app (two)'])
})

test('explains wrong input', (t) => {
  const root = createProject(t, {})
  assert.match(run(root, 'report', 'missing').stderr, /Not a directory: missing/)
  assert.match(run(root, 'report', '--cvs').stderr, /Unknown option: --cvs/)
})
