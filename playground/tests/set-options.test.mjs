import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setOptions } from '../src/set-options.ts'

test('options without a property of the element become attributes', () => {
  const attributes = new Map([['zoomable', '']])
  const element = {
    values: undefined,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
  }
  setOptions(element, { label: 'Scores', windowSize: 12, exportable: true, zoomable: false, values: [1, 2] })
  assert.deepEqual(element.values, [1, 2])
  assert.deepEqual([...attributes], [['label', 'Scores'], ['window-size', '12'], ['exportable', '']])
  assert.equal('label' in element, false)
})
