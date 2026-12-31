import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { scanDragAlternatives } from '../check-drag-alternatives.mjs'

test('every dragging handler in packages/*/src has a verified button alternative or documented exception', () => {
  const result = scanDragAlternatives()
  assert.equal(result.ok, true, `Unexpected drag-only files: ${JSON.stringify(result.findings, null, 2)}`)
  const files = new Set(result.covered.map(item => item.file))
  assert.ok(files.has('packages/core/src/kanban.ts'))
  assert.ok(files.has('packages/core/src/carousel.ts'))
  assert.ok(files.has('packages/core/src/upload.ts'))
  assert.ok(files.has('packages/core/src/signature-pad.ts'))
  assert.ok(files.has('packages/core/src/file-viewer.ts'))
})

/** Runs the scan on a small package tree. `files` maps paths to source text. */
function scan(files, verified = new Map()) {
  const dir = mkdtempSync(join(tmpdir(), 'umstack-drag-check-'))
  try {
    for (const [path, source] of Object.entries({ 'docs/accessibility/exceptions.json': '{"dragAlternatives":[]}', ...files })) {
      mkdirSync(join(dir, path, '..'), { recursive: true })
      writeFileSync(join(dir, path), source)
    }
    return scanDragAlternatives(dir, { verified })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('dragging without an alternative fails in core code and in every template syntax', () => {
  const { ok, findings } = scan({
    'packages/core/src/sortable-list.ts': 'export function init(el) { el.addEventListener("dragstart", () => {}) }',
    'packages/react/src/sortable.tsx': 'export const Row = () => <li onDrop={() => {}} />',
    'packages/vue/src/Sortable.vue': '<template><li @dragstart="start" /></template>',
    'packages/svelte/src/Sortable.svelte': '<li ondragstart={start}></li>',
    'packages/angular/src/sortable.component.ts': 'const template = `<li (dragover)="over($event)"></li>`',
    'packages/core/src/button.ts': 'export function init(el) { el.addEventListener("click", () => {}) }',
  })
  assert.equal(ok, false)
  assert.deepEqual(findings.map(item => item.file).sort(), [
    'packages/angular/src/sortable.component.ts', 'packages/core/src/sortable-list.ts', 'packages/react/src/sortable.tsx',
    'packages/svelte/src/Sortable.svelte', 'packages/vue/src/Sortable.vue',
  ])
})

test('an alternative counts only while its test runs and its file still drags', () => {
  const file = 'packages/core/src/board.ts'
  const proof = 'packages/core/src/__tests__/drag-alternatives.test.ts'
  const verified = new Map([[file, { component: 'board', test: 'Board moves with a button' }]])
  const drags = { [file]: 'el.addEventListener("dragstart", () => {})' }
  assert.equal(scan({ ...drags, [proof]: "it('Board moves with a button', () => {})" }, verified).ok, true)
  assert.match(scan({ ...drags, [proof]: "it.skip('Board moves with a button', () => {})" }, verified).findings[0].message, /does not run/)
  assert.match(scan(drags, verified).findings[0].message, /does not run/)
  assert.match(scan({ [file]: '', [proof]: "it('Board moves with a button', () => {})" }, verified).findings[0].message, /no dragging handler/)
})
