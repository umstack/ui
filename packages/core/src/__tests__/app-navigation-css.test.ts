import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (name: string) => readFileSync(resolve(import.meta.dirname, `../css/${name}.css`), 'utf8')
const files = [
  'app-frame', 'bottom-nav', 'tab-bar', 'table-of-contents', 'page-header', 'sidebar-nav', 'breadcrumbs',
  'account-switcher', 'navigation-progress', 'mega-menu', 'help-panel',
]

describe('app navigation styles', () => {
  it.each(files)('%s takes its motion from the shared tokens', name => {
    expect(read(name).match(/(?:transition|animation)[-a-z]*:[^;]*?\b[1-9][\d.]*m?s\b/g)).toBeNull()
  })

  it.each(['app-frame', 'page-header'])('%s keeps its empty parts hidden', name => {
    expect(read(name)).toMatch(/\[hidden\][^{]*\{\s*display: none/)
  })
})
