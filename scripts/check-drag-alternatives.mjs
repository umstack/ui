#!/usr/bin/env node
/**
 * Item 657: Check that every component with dragging has a single-pointer button/control
 * alternative (WCAG 2.2 SC 2.5.7) or an explicit reason in docs/accessibility/exceptions.json.
 *
 * Scans every source file under packages/<pkg>/src/ automatically so newly added components
 * cannot introduce drag-only interactions unnoticed.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))

/** Files whose single-pointer button/control alternative is verified by code and tests. */
export const verifiedDragAlternatives = new Map([
  ['packages/core/src/kanban.ts', {
    component: 'kanban',
    alternative: 'Per-card move menu button (data-kanban-menu-button) with single-click move targets, plus keyboard card moves.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
  ['packages/core/src/carousel.ts', {
    component: 'carousel',
    alternative: 'Previous/Next slide buttons and slide picker buttons move slides with a single click.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
  ['packages/core/src/file-viewer.ts', {
    component: 'file-viewer',
    alternative: 'Native scrollbars, Zoom in/out/reset and Rotate buttons, and keyboard scrolling operate without dragging.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
  ['packages/core/src/upload.ts', {
    component: 'file-upload',
    alternative: 'Native file input and browse button select files with a single click.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
  ['packages/react/src/upload.tsx', {
    component: 'file-upload',
    alternative: 'Native file input and browse button select files with a single click.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
  ['packages/solid/src/upload.tsx', {
    component: 'file-upload',
    alternative: 'Native file input and browse button select files with a single click.',
    evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
  }],
])

const dragSignalPattern =
  /\bdraggable\s*[:=]\s*["']?true\b|(?:addEventListener|listen)\(\s*['"](?:dragstart|dragover|drop|pointermove|touchmove)['"]|\bon(?:DragStart|DragOver|Drop|PointerMove|TouchMove)\b|(?:@|\bon|\()(?:dragstart|dragover|drop|pointermove|touchmove)(?:\.\w+)*\)?\s*=|\bsetPointerCapture\(/g

const ignoredDirs = new Set(['node_modules', 'dist', '__tests__', 'tests', 'benchmarks', '.angular-build', '.svelte-kit'])

function walkSourceFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (ignoredDirs.has(entry.name)) continue
      walkSourceFiles(full, out)
    } else if (
      /\.(ts|tsx|js|mjs|vue|svelte)$/.test(entry.name) &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.includes('.test.') &&
      !entry.name.includes('.spec.')
    ) {
      out.push(full)
    }
  }
  return out
}

export function loadDragExceptions(root = repoRoot) {
  const data = JSON.parse(readFileSync(join(root, 'docs/accessibility/exceptions.json'), 'utf8'))
  const map = new Map()
  for (const entry of data.dragAlternatives ?? []) {
    map.set(entry.target, entry)
  }
  return map
}

export function scanDragAlternatives(root = repoRoot, options = {}) {
  const packagesDir = join(root, 'packages')
  const files = options.files ?? walkSourceFiles(packagesDir)
  const exceptions = options.exceptions ?? loadDragExceptions(root)
  const verified = options.verified ?? verifiedDragAlternatives

  const findings = []
  const covered = []
  const unused = new Set([...verified.keys(), ...exceptions.keys()])

  for (const fullPath of files) {
    const rel = relative(root, fullPath).replaceAll('\\', '/')
    const source = readFileSync(fullPath, 'utf8')
    const signals = [...new Set([...source.matchAll(dragSignalPattern)].map(match => match[0]))]
    if (signals.length === 0) continue
    unused.delete(rel)

    const entry = verified.get(rel)
    if (entry) {
      covered.push({ file: rel, signals, status: 'verified', ...entry })
      continue
    }
    const exception = exceptions.get(rel)
    if (exception) {
      covered.push({ file: rel, signals, status: 'exception', kind: exception.kind, reason: exception.reason })
      continue
    }
    findings.push({
      file: rel,
      signals,
      message: `Dragging handler (${signals.join(', ')}) has no verified button alternative or documented WCAG 2.5.7 exception.`,
    })
  }

  for (const file of unused) {
    findings.push({ file, signals: [], message: 'Listed as a drag source, but the file has no dragging handler. Remove the entry.' })
  }
  return { ok: findings.length === 0, covered, findings }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = scanDragAlternatives()
  if (!result.ok) {
    console.error('Drag alternative check (item 657) failed:')
    for (const finding of result.findings) {
      console.error(`  - ${finding.file}: ${finding.message}`)
    }
    process.exit(1)
  }
  console.log(`Drag alternative check (item 657) passed: ${result.covered.length} files accounted for.`)
}
