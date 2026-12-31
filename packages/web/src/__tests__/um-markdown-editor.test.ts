import { afterEach, beforeAll } from 'vitest'
import { markdownEditorContract, type MarkdownEditorContractProps } from '../../../core/test-support/markdown-editor-contract.js'
import { UmMarkdownEditor } from '../elements/um-markdown-editor.js'
import type { MarkdownEditorMode } from '@umstack/core'

beforeAll(() => {
  if (!customElements.get('um-markdown-editor')) customElements.define('um-markdown-editor', UmMarkdownEditor)
})
afterEach(() => document.body.replaceChildren())

const attrMap: Partial<Record<keyof MarkdownEditorContractProps, string>> = {
  defaultValue: 'default-value',
  defaultMode: 'default-mode',
  maxLength: 'max-length',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(el: UmMarkdownEditor, props: MarkdownEditorContractProps, previous: MarkdownEditorContractProps = {}) {
  el.labels = props.labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof MarkdownEditorContractProps>) {
    if (key === 'labels' || key === 'onValueChange' || key === 'onModeChange') continue
    const val = props[key]
    const attr = attrMap[key] ?? key
    if (val === undefined || val === false) el.removeAttribute(attr)
    else el.setAttribute(attr, val === true ? '' : String(val))
  }
}

markdownEditorContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-markdown-editor') as UmMarkdownEditor
  el.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  el.addEventListener('um-mode-change', event => {
    current.onModeChange?.((event as CustomEvent<{ mode: MarkdownEditorMode }>).detail.mode)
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
