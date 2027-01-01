import { flush } from 'solid-js'
import type { Component } from 'solid-js'
import { render } from '@solidjs/web'
import cases from 'virtual:umstack-html-parity'
import { afterEach, expect, it, vi } from 'vitest'

const solidCases = cases as Record<string, { Example: Component }>

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

// A controller learns both facts while it connects, where Solid forbids flush(): that broke 23 components.
it('mounts every component in a novalidate form on a Mac', () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')
  const failures: string[] = []
  for (const [name, { Example }] of Object.entries(solidCases)) {
    // jsdom has no dialog.show(), and the consent banner is not a field.
    if (name === 'cookie-consent') continue
    const form = document.createElement('form')
    form.noValidate = true
    document.body.append(form)
    try {
      const destroy = render(() => <Example />, form)
      flush()
      destroy()
    } catch (error) {
      failures.push(`${name}: ${error}`)
    }
    form.remove()
  }
  expect(failures).toEqual([])
}, 30_000)
