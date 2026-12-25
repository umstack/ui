import { afterEach, beforeAll, expect, it } from 'vitest'
import { codeFieldContract, type CodeFieldContractProps } from '../../../core/test-support/code-field-contract.js'
import { UmCodeField } from '../elements/um-code-field.js'

beforeAll(() => {
  if (!customElements.get('um-code-field')) customElements.define('um-code-field', UmCodeField)
})
afterEach(() => document.body.replaceChildren())

const attrMap: Partial<Record<keyof CodeFieldContractProps, string>> = {
  defaultValue: 'default-value',
  tabSize: 'tab-size',
  indentWithTab: 'indent-with-tab',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(el: UmCodeField, props: CodeFieldContractProps, previous: CodeFieldContractProps = {}) {
  el.labels = props.labels
  el.diagnostics = props.diagnostics
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof CodeFieldContractProps>) {
    if (key === 'labels' || key === 'diagnostics' || key === 'onValueChange') continue
    const val = props[key]
    const attr = attrMap[key] ?? key
    if (val === undefined || val === false) el.removeAttribute(attr)
    else el.setAttribute(attr, val === true ? '' : String(val))
  }
}

codeFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-code-field') as UmCodeField
  el.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      apply(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('reads problems from markup, and keeps a problem button in place while the caret moves', () => {
  document.body.innerHTML = `<um-code-field default-value="a" diagnostics='[{"line":1,"message":"Зайва кома"},{"no":"line"}]'></um-code-field>`
  const button = document.querySelector<HTMLButtonElement>('.code-field-diagnostic-button')!
  expect(button.textContent).toContain('Зайва кома')
  const textarea = document.querySelector('textarea')!
  textarea.focus()
  textarea.setSelectionRange(1, 1)
  // This comes between the press and the release of a mouse button.
  document.dispatchEvent(new Event('selectionchange'))
  expect(button.isConnected).toBe(true)
})
