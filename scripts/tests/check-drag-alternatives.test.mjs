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

test('scanDragAlternatives fails when a new source file adds dragging without an alternative or exception', () => {
  const dir = mkdtempSync(join(tmpdir(), 'umstack-drag-check-'))
  try {
    mkdirSync(join(dir, 'packages/core/src'), { recursive: true })
    mkdirSync(join(dir, 'docs/accessibility'), { recursive: true })
    writeFileSync(join(dir, 'docs/accessibility/exceptions.json'), JSON.stringify({ dragAlternatives: [] }))
    writeFileSync(
      join(dir, 'packages/core/src/sortable-list.ts'),
      'export function init(el) { el.addEventListener("dragstart", () => {}); }\n',
    )

    const result = scanDragAlternatives(dir, { verified: new Map() })
    assert.equal(result.ok, false)
    assert.equal(result.findings.length, 1)
    assert.equal(result.findings[0].file, 'packages/core/src/sortable-list.ts')
    assert.match(result.findings[0].message, /dragstart/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
