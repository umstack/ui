import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = path => readFileSync(new URL(`../../packages/${path}`, import.meta.url), 'utf8')
const parts = [
  'confirm-popover', 'selection-bar', 'unsaved-changes-bar', 'connection-bar', 'shortcut-sheet',
  'session-warning', 'cookie-consent', 'notification-center', 'swipe-actions', 'pull-to-refresh',
]

/** Top-level option names of an interface in a core source file. */
function options(name) {
  const type = `${name.replaceAll(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase())}Options`
  const body = read(`core/src/${name}.ts`).split(`export interface ${type} {`)[1]?.split('\n}')[0]
  assert.ok(body, `${type} not found`)
  return [...body.matchAll(/^ {2}(\w+)\??: /gm)].map(match => match[1])
}

// React, Remix, Vue and Svelte hand all props to core. These three list them, so a new option is easy to forget.
for (const name of parts) {
  const names = options(name)
  test(`${name}: Web, Angular and Solid pass on every option`, () => {
    assert.ok(names.length > 5)
    const missing = (source, wanted) => wanted.filter(option => !new RegExp(`\\b${option}\\b`).test(source))
    // `default-open` of an element sets `open` once, except where core has to know about it.
    const web = read(`web/src/elements/um-${name}.ts`)
    assert.deepEqual(missing(web.replaceAll("'default-open'", 'defaultOpen'), names), [])
    assert.deepEqual(missing(read(`angular/src/${name}.component.ts`), names), [])
    const solid = read(`solid/src/${name}.tsx`)
    const redrawn = names.filter(option => !/^on[A-Z]/.test(option) && option !== 'defaultOpen')
    assert.deepEqual(redrawn.filter(option => !solid.includes(`props.${option}`)), [])
  })
}
