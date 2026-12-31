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

const defaultTestFile = 'packages/core/src/__tests__/drag-alternatives.test.ts'
const uploadAlternative = {
  component: 'file-upload',
  alternative: 'A button opens the file window.',
  alternativeUk: 'Кнопка відкриває вікно вибору файлів.',
  test: 'UploadController selects files through the native file input change without drag-and-drop',
}

/** Files with dragging, the button that does the same work, and the test that proves it: in `testFile`, or in the default one. */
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
  ['packages/core/src/dialog-move.ts', {
    component: 'modal',
    alternative: 'Clicks on the “Move window” button put the window at each side and back.',
    alternativeUk: 'Кнопка переміщення ставить вікно ліворуч, праворуч і повертає на місце.',
    test: 'moves to each side and back with single clicks, for people who cannot drag',
    testFile: 'packages/core/src/__tests__/dialog-overlays.test.ts',
  }],
  ['packages/core/src/tab-bar.ts', {
    component: 'tab-bar',
    alternative: 'Two buttons move the current tab earlier or later.',
    alternativeUk: 'Дві кнопки пересувають поточну вкладку ближче до початку або до кінця.',
    test: 'moves the current tab with two buttons, and not past the pinned tabs or the end',
    testFile: 'packages/core/test-support/tab-bar-contract.ts',
  }],
  ['packages/core/src/swipe-actions.ts', {
    component: 'swipe-actions',
    alternative: 'A button opens a menu with the same actions.',
    alternativeUk: 'Кнопка відкриває меню з тими самими діями.',
    test: 'offers the same actions in a menu with a name, and gives focus back after one',
    testFile: 'packages/core/src/__tests__/swipe-actions.test.ts',
  }],
  ['packages/core/src/pull-to-refresh.ts', {
    component: 'pull-to-refresh',
    alternative: 'The refresh button does the same as the pull.',
    alternativeUk: 'Кнопка оновлення робить те саме, що й потягування.',
    test: 'offers a button that keeps focus while it works',
    testFile: 'packages/core/src/__tests__/pull-to-refresh.test.ts',
  }],
  ['packages/core/src/schedule-controller.ts', {
    component: 'event-calendar',
    alternative: 'The menu button of an event lists the moves, such as later or to the next day.',
    alternativeUk: 'Кнопка меню події пропонує переміщення, наприклад пізніше або на наступний день.',
    test: 'supports rescheduling via both keyboard lift/arrows/drop and action menu buttons',
    testFile: 'packages/core/test-support/event-calendar-contract.ts',
  }],
  ['packages/core/src/chart-zoom.ts', {
    component: 'chart-zoom',
    alternative: 'The zoom buttons zoom around the chosen point, so a click on a point and a button reach every part.',
    alternativeUk: 'Кнопки масштабу наближають обрану точку, тож до будь-якої частини можна дістатися без перетягування.',
    test: 'zooms around the point that is being read and keeps it',
    testFile: 'packages/core/src/__tests__/chart-shape-controller.test.ts',
  }],
  ['packages/core/src/image-cropper.ts', {
    component: 'image-cropper',
    alternative: 'A click on the picture moves the frame there, and sliders change its size.',
    alternativeUk: 'Клацання на зображенні переносить туди рамку, а повзунки змінюють її розмір.',
    test: 'moves the frame to a click on the picture, for people who cannot drag',
    testFile: 'packages/core/test-support/image-cropper-contract.ts',
  }],
  ['packages/core/src/image-annotator.ts', {
    component: 'image-annotator',
    alternative: 'A tap puts an arrow, a box or a note at that place.',
    alternativeUk: 'Дотик ставить у цьому місці стрілку, рамку або нотатку.',
    test: 'puts a shape where the person taps, for people who cannot drag',
    testFile: 'packages/core/test-support/image-annotator-contract.ts',
  }],
  ['packages/core/src/range-slider.ts', {
    component: 'range-slider',
    alternative: 'A press on the line moves the nearest handle there.',
    alternativeUk: 'Натискання на лінію переносить туди найближчий повзунок.',
    test: 'moves the nearest handle to a press and drags it, also from right to left',
    testFile: 'packages/core/test-support/area-controls-contract.ts',
  }],
  ['packages/core/src/splitter.ts', {
    component: 'splitter',
    alternative: 'A press on the border goes on to the next size, or closes and opens a collapsible panel.',
    alternativeUk: 'Натискання на межу вмикає наступний розмір або закриває й відкриває згортувану панель.',
    test: 'needs no drag: a press goes on to the next size',
    testFile: 'packages/core/test-support/area-controls-contract.ts',
  }],
  ['packages/core/src/upload.ts', uploadAlternative],
  ['packages/react/src/upload.tsx', uploadAlternative],
  ['packages/solid/src/upload.tsx', uploadAlternative],
])

/** A renamed, removed or skipped test is no proof any more. */
function runningTests(root, testFile) {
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

  const proofs = new Map()
  const testsOf = testFile => proofs.get(testFile) ?? proofs.set(testFile, options.tests ?? runningTests(root, testFile)).get(testFile)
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
      const { testFile = defaultTestFile, ...proof } = entry
      if (!testsOf(testFile).has(entry.test)) {
        findings.push({ file: rel, signals, message: `Its proof does not run: no active test "${entry.test}" in ${testFile}.` })
        continue
      }
      covered.push({ file: rel, signals, status: 'verified', ...proof, test: `${testFile}: ${entry.test}` })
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
