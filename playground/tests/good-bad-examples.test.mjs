import assert from 'node:assert/strict'
import { test } from 'node:test'
import './support/source-modules.mjs'

const { registry } = await import('../src/registry.ts')
const { findMissingGoodBadExamples, goodBadExamples } = await import('../src/good-bad-examples.ts')

test('every component in registry has complete English and Ukrainian good and bad examples', () => {
  const missing = findMissingGoodBadExamples(registry, goodBadExamples)
  assert.deepEqual(missing, [], `Missing or incomplete good/bad examples: ${JSON.stringify(missing, null, 2)}`)
})

test('coverage check names components missing a good and bad example', () => {
  const augmented = [
    ...registry,
    { slug: 'future-widget', name: 'FutureWidget' },
  ]
  const missing = findMissingGoodBadExamples(augmented, goodBadExamples)
  assert.equal(missing.length, 1)
  assert.equal(missing[0].slug, 'future-widget')
  assert.match(missing[0].issues[0], /missing good and bad example/i)
})

test('coverage check catches empty Ukrainian text and identical good/bad snippets', () => {
  const badData = {
    broken: {
      good: {
        title: { en: 'Good', uk: '' },
        reason: { en: 'Because', uk: 'Тому що' },
        code: '<um-button>Same</um-button>',
      },
      bad: {
        title: { en: 'Bad', uk: 'Погано' },
        reason: { en: 'Reason', uk: '' },
        code: '<um-button>Same</um-button>',
      },
    },
  }
  const issues = findMissingGoodBadExamples([{ slug: 'broken', name: 'Broken' }], badData)
  assert.equal(issues.length, 1)
  assert.ok(issues[0].issues.includes('good.title.uk is empty'))
  assert.ok(issues[0].issues.includes('bad.reason.uk is empty'))
  assert.ok(issues[0].issues.includes('good.code and bad.code must differ'))
})
