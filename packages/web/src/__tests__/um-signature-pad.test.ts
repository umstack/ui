import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { formatSignature } from '@umstack/core'
import { signaturePadContract } from '../../../core/test-support/signature-pad-contract.js'
import type { SignaturePadContractProps } from '../../../core/test-support/signature-pad-contract.js'
import { UmSignaturePad } from '../elements/um-signature-pad.js'

beforeAll(() => {
  if (!customElements.get('um-signature-pad')) customElements.define('um-signature-pad', UmSignaturePad)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof SignaturePadContractProps, string>> = {
  defaultValue: 'default-value', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
}

function apply(pad: UmSignaturePad, { labels, onValueChange: _, ...props }: SignaturePadContractProps, previous: SignaturePadContractProps = {}) {
  pad.labels = labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { labels, onValueChange: _ }) continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || value === false) pad.removeAttribute(name)
    else pad.setAttribute(name, value === true ? '' : String(value))
  }
}

// Attributes set the initial signature and events report edits, so there is no controlled owner to test.
signaturePadContract('Web', (host, initial) => {
  let current = initial
  const pad = document.createElement('um-signature-pad') as UmSignaturePad
  pad.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(pad, initial)
  const form = document.createElement('form')
  form.append(pad)
  host.append(form)
  return {
    update(next) {
      apply(pad, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('sets its value from code, ignores foreign markup, and keeps one set of listeners when moved', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const pad = document.createElement('um-signature-pad') as UmSignaturePad
  pad.setAttribute('name', 'signature')
  const change = vi.fn()
  pad.addEventListener('um-value-change', change)
  first.append(pad)
  pad.value = '<svg onload="alert(1)"></svg>'
  expect([pad.value, new FormData(first).get('signature')]).toEqual(['', ''])
  const olena = formatSignature({ kind: 'typed', name: 'Olena' })
  pad.value = olena
  second.append(pad)
  expect([new FormData(second).get('signature'), pad.querySelectorAll('.signature-pad').length]).toEqual([olena, 1])
  pad.querySelector<HTMLButtonElement>('[data-action="clear"]')!.click()
  expect(change).toHaveBeenCalledOnce()
})
