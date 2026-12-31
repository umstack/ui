import cases from 'virtual:umstack-html-parity'
import { beforeEach, expect, it } from 'vitest'
import { normalizeAdapterHtml, prepareParityPage } from '../../../core/test-support/html-parity.js'

beforeEach(() => prepareParityPage())

// A framework moves keyed rows, and a dialog or a portal moves its content. The browser then disconnects and connects
// the same element again, which must not wrap the content once more.
it.each(Object.entries(cases as Record<string, { markup: string; run: () => void }>))('%s keeps its HTML when it moves to another place', async (_, { markup, run }) => {
  const container = document.createElement('div')
  container.innerHTML = markup
  document.body.append(container)
  run()
  await Promise.resolve()
  const before = normalizeAdapterHtml(container)

  const place = document.createElement('div')
  document.body.append(place)
  place.append(...container.childNodes)
  await Promise.resolve()

  expect(normalizeAdapterHtml(place)).toBe(before)
})
