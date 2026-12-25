#!/usr/bin/env node
/**
 * Builds playground/src/accessibility-evidence.json from real test files, drag-alternative
 * verification, exceptions, and manual results. Never invents browser or human test runs.
 *
 * Usage:
 *   node scripts/generate-a11y-evidence.mjs          # write file
 *   node scripts/generate-a11y-evidence.mjs --check  # verify file is up to date
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanDragAlternatives } from './check-drag-alternatives.mjs'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const outputPath = join(repoRoot, 'playground/src/accessibility-evidence.json')

/** Map registry slugs whose test filename differs from the slug. */
const slugFileAliases = {
  'icon-button': ['button'],
  toggle: ['toggle-button'],
  'button-group': ['button-group'],
  'file-upload': ['upload'],
  'scroll-area': ['scroll-shadow'],
  'line-chart': ['chart'],
  'bar-chart': ['chart'],
  'donut-chart': ['chart'],
  sparkline: ['small-charts'],
  heatmap: ['small-charts'],
  'calendar-heatmap': ['small-charts'],
  breadcrumb: ['breadcrumbs'],
  'feature-hint': ['product-tour'],
  'multi-autocomplete': ['autocomplete'],
  list: ['listbox'],
  radio: ['radio'],
  tag: ['chip'],
  counter: ['badge'],
  hooks: ['media-query', 'hotkey', 'stored-preference'],
}

function readRegistrySlugs(root) {
  const source = readFileSync(join(root, 'playground/src/registry.ts'), 'utf8')
  return [...source.matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map(match => match[1])
}

function collectTestFiles(root) {
  const webTestsDir = join(root, 'packages/web/src/__tests__')
  const coreTestsDir = join(root, 'packages/core/src/__tests__')
  const contractDir = join(root, 'packages/core/test-support')

  const webTests = existsSync(webTestsDir) ? readdirSync(webTestsDir) : []
  const coreTests = existsSync(coreTestsDir) ? readdirSync(coreTestsDir) : []
  const contracts = existsSync(contractDir) ? readdirSync(contractDir) : []
  return { webTests, coreTests, contracts }
}

function findUnitEvidenceForSlug(slug, tests) {
  const candidates = [slug, ...(slugFileAliases[slug] ?? [])]
  const matched = []
  for (const name of candidates) {
    for (const file of tests.webTests) {
      if (file === `um-${name}.test.ts` || file === `${name}.test.ts`) {
        matched.push(`packages/web/src/__tests__/${file}`)
      }
    }
    for (const file of tests.coreTests) {
      if (file === `${name}.test.ts` || file === `${name}-css.test.ts`) {
        matched.push(`packages/core/src/__tests__/${file}`)
      }
    }
    for (const file of tests.contracts) {
      if (file === `${name}-contract.ts`) {
        matched.push(`packages/core/test-support/${file}`)
      }
    }
  }
  return [...new Set(matched)].sort()
}

export function buildAccessibilityEvidence(root = repoRoot) {
  const slugs = readRegistrySlugs(root)
  const tests = collectTestFiles(root)
  const dragScan = scanDragAlternatives(root)
  const exceptions = JSON.parse(readFileSync(join(root, 'docs/accessibility/exceptions.json'), 'utf8'))
  const manualResults = JSON.parse(readFileSync(join(root, 'docs/accessibility/manual-results.json'), 'utf8'))

  const dragByComponent = new Map()
  for (const item of dragScan.covered) {
    if (item.component) {
      dragByComponent.set(item.component, {
        status: 'verified',
        alternative: item.alternative,
        evidence: item.evidence,
      })
    } else if (item.file === 'packages/core/src/signature-pad.ts') {
      dragByComponent.set('signature-pad', {
        status: 'verified',
        alternative: 'Typed-name text input completes the signature without canvas drawing.',
        evidence: 'packages/core/src/__tests__/drag-alternatives.test.ts',
      })
    }
  }

  const reflowExceptions = new Map()
  for (const entry of exceptions.reflow ?? []) {
    reflowExceptions.set(entry.target, entry.reason)
  }

  const components = {}
  for (const slug of slugs) {
    const unitTests = findUnitEvidenceForSlug(slug, tests)
    const drag = dragByComponent.get(slug) ?? null
    const reflowException = reflowExceptions.get(slug) ?? null
    components[slug] = {
      unitTests,
      drag,
      reflowException,
    }
  }

  return {
    generatedBy: 'scripts/generate-a11y-evidence.mjs',
    browserChecksExecuted: false,
    visualChecksExecuted: false,
    manualResults: {
      voiceControl: manualResults.voiceControl,
      oneSwitchPhone: manualResults.oneSwitchPhone,
    },
    components,
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  const next = `${JSON.stringify(buildAccessibilityEvidence(), null, 2)}\n`
  if (check) {
    const current = existsSync(outputPath) ? readFileSync(outputPath, 'utf8') : ''
    if (current !== next) {
      console.error('playground/src/accessibility-evidence.json is out of date. Run `node scripts/generate-a11y-evidence.mjs`.')
      process.exit(1)
    }
    console.log('playground/src/accessibility-evidence.json is up to date.')
  } else {
    writeFileSync(outputPath, next)
    console.log(`Wrote ${outputPath}`)
  }
}
