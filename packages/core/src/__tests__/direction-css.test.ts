import { readFileSync } from 'node:fs'
import { afterEach, expect, it } from 'vitest'

const read = (name: string) => readFileSync(`${process.cwd()}/src/css/${name}.css`, 'utf8')

afterEach(() => {
  document.head.replaceChildren()
  document.body.replaceChildren()
})

/** jsdom keeps rules in layers out of the cascade, so load only the direction block. */
function loadDirectionTokens() {
  const css = read('theme')
  const style = document.createElement('style')
  style.textContent = [...css.matchAll(/:where\([^{]*\[dir="[^{]*\{[^}]*--um-inline-sign[^}]*\}/g)].map(match => match[0]).join('\n')
  document.head.append(style)
}

it('gives every element the direction values of its nearest dir', () => {
  loadDirectionTokens()
  document.body.innerHTML = '<p id="page"></p><div dir="rtl"><p id="rtl"></p><div dir="ltr"><p id="nested"></p></div></div>'
  const values = (id: string) => {
    const style = getComputedStyle(document.getElementById(id)!)
    return ['--um-inline-sign', '--um-side-start', '--um-side-end', '--um-span-start', '--um-span-end']
      .map(name => style.getPropertyValue(name).trim())
  }
  const ltr = ['1', 'left', 'right', 'span-left', 'span-right']
  expect(values('page')).toEqual(ltr)
  expect(values('rtl')).toEqual(['-1', 'right', 'left', 'span-right', 'span-left'])
  expect(values('nested')).toEqual(ltr)
})

it('leaves pagination chevrons to the browser, which already mirrors ‹ and ›', () => {
  expect(read('pagination')).not.toMatch(/pagination-chevron[^{]*\{[^}]*(?:scale|rotate)/)
})

it.each(['code', 'snippet', 'kbd', 'input-otp', 'number-input', 'menu'])('keeps %s content left to right', name => {
  expect(read(name)).toMatch(/\bdirection: ltr;/)
})
