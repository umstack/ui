import { afterEach, beforeAll } from 'vitest'
import { textEditorContract, type TextEditorContractProps } from '../../../core/test-support/text-editor-contract.js'
import { UmTextEditor } from '../elements/um-text-editor.js'

beforeAll(() => {
  if (!customElements.get('um-text-editor')) customElements.define('um-text-editor', UmTextEditor)
})
afterEach(() => document.body.replaceChildren())

const attrMap: Partial<Record<keyof TextEditorContractProps, string>> = {
  defaultValue: 'default-value',
  maxLength: 'max-length',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(el: UmTextEditor, props: TextEditorContractProps, previous: TextEditorContractProps = {}) {
  el.labels = props.labels
  el.features = props.features
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof TextEditorContractProps>) {
    if (key === 'labels' || key === 'features' || key === 'onValueChange') continue
    const val = props[key]
    const attr = attrMap[key] ?? key
    if (val === undefined || val === false) el.removeAttribute(attr)
    else el.setAttribute(attr, val === true ? '' : String(val))
  }
}

textEditorContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-text-editor') as UmTextEditor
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
