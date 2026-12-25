import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkGoodBadExamples } from '../check-good-bad-examples.mjs'

test('good/bad examples check passes for every component in the playground registry', async () => {
  const result = await checkGoodBadExamples()
  assert.ok(result.total >= 50)
  assert.deepEqual(result.missing, [])
})
