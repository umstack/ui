import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildSandboxRuntime } from '../sandbox-runtime.ts'
import { runSandboxFrame } from './support/sandbox-frame.mjs'

const { registry } = await import('../src/registry.ts')
const { parseComponentGuide, resolveDocSlug } = await import('../src/component-docs.ts')
const { extractEditableHtml } = await import('../src/live-sandbox-model.ts')

test('the Web example of every component runs in the preview without errors', async () => {
  // Parsing the full styles for each frame takes most of the time and does not change the result.
  const runtime = { ...await buildSandboxRuntime(), runtimeCss: '' }
  const failures = []
  const entries = registry.filter(entry => entry.example)
  assert.ok(entries.length > 80)
  for (const entry of entries) {
    const slug = resolveDocSlug(entry.slug)
    const guide = slug && parseComponentGuide(readFileSync(new URL(`../../docs/components/${slug}/AGENTS.md`, import.meta.url), 'utf8')).web?.code
    const { frame, problems } = await runSandboxFrame(extractEditableHtml(guide ?? entry.example, entry.name), runtime)
    if (problems.length > 0) failures.push([entry.slug, ...problems.map(problem => problem.detail)])
    if (!frame.document.querySelector('#sandbox-root > *')) failures.push([entry.slug, 'shows nothing'])
    frame.close()
  }
  assert.deepEqual(failures, [])
})
