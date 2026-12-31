import { describe, expect, it } from 'vitest'
import { safeLink } from '../safe-link.js'

describe('safeLink', () => {
  it.each(['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'mailto:a@b.co', '', '   ', undefined, 'http://['])(
    'refuses %j', url => expect(safeLink(url)).toBeUndefined())
  it('accepts web and relative addresses, and knows which ones leave the site', () => {
    expect(safeLink(' https://example.com/a ')).toEqual({ href: 'https://example.com/a', external: true })
    expect(safeLink('//example.com')).toEqual({ href: '//example.com', external: true })
    expect(safeLink('/docs?a=1#b')).toEqual({ href: '/docs?a=1#b', external: false })
    expect(safeLink('mailto:a@b.co', ['mailto:'])?.href).toBe('mailto:a@b.co')
  })
})
