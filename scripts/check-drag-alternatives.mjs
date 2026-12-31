#!/usr/bin/env node
/**
 * Check that every component with dragging has a single-pointer button/control
 * alternative (WCAG 2.2 SC 2.5.7) or an explicit reason in docs/accessibility/exceptions.json.
 *
 * Scans every source file under packages/<pkg>/src/ automatically so newly added components
 * cannot introduce drag-only interactions unnoticed.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))

const testFile = 'packages/core/src/__tests__/drag-alternatives.test.ts'
const uploadAlternative = {
  component: 'file-upload',
  alternative: 'A button opens the file window.',
  alternativeUk: 'Кнопка відкриває вікно вибору файлів.',
  test: 'UploadController selects files through the native file input change without drag-and-drop',
}

/** Files with dragging, the button that does the same work, and the test in `testFile` that proves it. */
export const verifiedDragAlternatives = new Map([
  ['packages/core/src/kanban.ts', {
    component: 'kanban',
    alternative: 'The “Move” button of a card opens a menu with every place it can go.',
    alternativeUk: 'Кнопка переміщення картки відкриває меню з усіма доступними місцями.',
    test: 'Kanban exposes single-click menu move targets for every valid move without dragging',
  }],
  ['packages/core/src/carousel.ts', {
    component: 'carousel',
    alternative: 'The arrow buttons and dots change the slide.',
    alternativeUk: 'Кнопки-стрілки та крапки змінюють слайд.',
    test: 'Carousel advances and selects slides with single button clicks without pointer drag',
  }],
  ['packages/core/src/file-viewer.ts', {
    component: 'file-viewer',
    alternative: 'Buttons zoom and rotate the page, and scrollbars move it.',
    alternativeUk: 'Кнопки масштабують і повертають сторінку, а смуги прокручування рухають її.',
    test: 'FileViewer exposes zoom, rotate, and navigation tools as single-click buttons without mouse drag',
  }],
  ['packages/core/src/signature-pad.ts', {
    component: 'signature-pad',
    alternative: 'A person can type the name instead of drawing it.',
    alternativeUk: 'Ім’я можна ввести текстом, а не малювати.',
    test: 'SignaturePad allows completing a required signature by typing a name without drawing strokes',
  }],
  ['packages/core/src/image-compare.ts', {
    component: 'image-compare',
    alternative: 'A click or tap on the picture moves the divider there.',
    alternativeUk: 'Клацання або дотик на зображенні переносить туди роздільник.',
    test: 'ImageCompare moves the divider to the place of a single tap without dragging',
  }],
  ['packages/core/src/upload.ts', uploadAlternative],
  ['packages/react/src/upload.tsx', uploadAlternative],
  ['packages/solid/src/upload.tsx', uploadAlternative],
])

/** A renamed, removed or skipped test is no proof any more. */
function runningTests(root) {
  const file = join(root, testFile)
  if (!existsSync(file)) return new Set()
  const source = readFileSync(file, 'utf8')
  if (/\bdescribe\.(?:skip|todo)\b/.test(source)) return new Set()
  return new Set([...source.matchAll(/^\s*(?:it|test)\(\s*'([^']+)'/gm)].map(match => match[1]))
}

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

  const tests = options.tests ?? runningTests(root)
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
      if (!tests.has(entry.test)) {
        findings.push({ file: rel, signals, message: `Its proof does not run: no active test "${entry.test}" in ${testFile}.` })
        continue
      }
      covered.push({ file: rel, signals, status: 'verified', ...entry, test: `${testFile}: ${entry.test}` })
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
    console.error('Drag alternative check failed:')
    for (const finding of result.findings) {
      console.error(`  - ${finding.file}: ${finding.message}`)
    }
    process.exit(1)
  }
  console.log(`Drag alternative check passed: ${result.covered.length} files accounted for.`)
}
