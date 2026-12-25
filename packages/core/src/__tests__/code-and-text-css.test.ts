// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it.each(['code-block', 'log-viewer'])('keeps line numbers of %s out of a selection, also in Safari', name => {
  const css = readFileSync(new URL(`../css/${name}.css`, import.meta.url), 'utf8')
  const rule = new RegExp(`\\.${name}(?:-line)?-number \\{([^}]*)\\}`).exec(css)![1]
  expect(rule).toContain('-webkit-user-select: none;')
  expect(rule).toMatch(/\s user-select: none;/)
})
