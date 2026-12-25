import { uk } from '@umstack/core/locales/uk'
import { expect, it } from 'vitest'
import { UmLocale } from '../elements/um-locale.js'
import { UmPagination } from '../elements/um-pagination.js'

// Markup is usually on the page before the script, and elements can be registered in any order.
it('reaches elements that start before um-locale, and keeps packs that were set before it starts', async () => {
  document.body.innerHTML = `
    <um-locale id="outer" lang="uk">
      <um-pagination id="first" total="5" page="2" show-controls></um-pagination>
      <um-pagination id="removed" total="5" page="2" show-controls></um-pagination>
    </um-locale>`
  const outer = document.getElementById('outer') as UmLocale
  const next = (element: Element) => element.querySelector('[data-control="next"]')!.getAttribute('aria-label')
  Object.assign(outer, { locales: [uk] })

  customElements.define('um-pagination', UmPagination)
  const first = document.getElementById('first')!
  const removed = document.getElementById('removed')!
  expect(next(first)).toBe('Next page')
  removed.remove()

  customElements.define('um-locale', UmLocale)
  await customElements.whenDefined('um-locale')
  await Promise.resolve()
  expect(next(first)).toBe('Наступна сторінка')
  expect(next(removed)).toBe('Next page')

  outer.messages = { 'pagination.next': 'Далі' }
  expect(next(first)).toBe('Далі')
  document.body.replaceChildren()
})
