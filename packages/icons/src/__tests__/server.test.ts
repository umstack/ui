// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { iconCheck, renderIconSvg } from '../index.js'

describe('icons on a server', () => {
  it('loads every entry without a DOM', async () => {
    expect(typeof document).toBe('undefined')
    const { registerIcons, registerUmIcon } = await import('../web.js')
    registerIcons([iconCheck])
    expect(() => registerUmIcon()).not.toThrow()
    await Promise.all([import('../svelte.js'), import('../angular.js'), import('../react.js'), import('../vue.js'), import('../remix.js')])
  })

  it('gives Solid finished markup that its server renderer does not escape', async () => {
    const { UmIcon } = await import('../solid.js')
    const icon = UmIcon({ icon: iconCheck, label: 'Done "now"' }) as unknown as () => Element
    expect(icon()).toEqual({
      t: renderIconSvg(iconCheck, { label: 'Done "now"' }),
      $: Symbol.for('solid.ssrNode'),
    })
  })
})
