import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { TextEditor } from '@umstack/remix/text-editor'
import { MarkdownEditor } from '@umstack/remix/markdown-editor'
import { CodeField } from '@umstack/remix/code-field'
import { FormWizard } from '@umstack/remix/form-wizard'
import {
  codeFieldExample,
  formWizardExample,
  markdownEditorExample,
  textEditorExample,
} from './wizard-and-editors-example-data'

function RemixTextEditorDemo(handle: Handle) {
  const ex = textEditorExample()
  let value = ex.defaultValue
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <TextEditor
        label={`Remix: ${ex.label}`}
        name="remix-body"
        value={value}
        labels={ex.labels}
        onValueChange={next => {
          value = next
          void handle.update()
        }}
      />
      <output>{ex.size(value)}</output>
    </div>
  )
}

function RemixMarkdownEditorDemo(handle: Handle) {
  const ex = markdownEditorExample()
  let value = ex.defaultValue
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <MarkdownEditor
        label={`Remix: ${ex.label}`}
        name="remix-md"
        value={value}
        labels={ex.labels}
        onValueChange={next => {
          value = next
          void handle.update()
        }}
      />
      <output>{ex.size(value)}</output>
    </div>
  )
}

function RemixCodeFieldDemo(handle: Handle) {
  const ex = codeFieldExample()
  let value = ex.invalidJson
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <CodeField
        label={`Remix: ${ex.label}`}
        name="remix-code"
        language="json"
        rows={5}
        value={value}
        diagnostics={ex.validateJson(value)}
        labels={ex.labels}
        onValueChange={next => {
          value = next
          void handle.update()
        }}
      />
    </div>
  )
}

function RemixFormWizardDemo(handle: Handle) {
  const ex = formWizardExample()
  let result = ''
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <FormWizard
        label={`Remix: ${ex.label}`}
        steps={ex.steps.map(step => ({ ...step, title: `Remix: ${step.title}` }))}
        labels={{ ...ex.labels, stepsNav: `Remix: ${ex.label}` }}
        validateStep={ex.validateStep}
        draftKey="playground-remix-wizard"
        onComplete={values => {
          result = JSON.stringify(values)
          void handle.update()
        }}
      >
        <div data-wizard-step="student" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.fullName} <input name="fullName" required /></label>
          <label>{ex.fields.email} <input name="email" type="email" required /></label>
        </div>
        <div data-wizard-step="course" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.group} <input name="group" required /></label>
        </div>
        <div data-wizard-step="notes" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.notes} <textarea name="notes" rows={3} /></label>
        </div>
      </FormWizard>
      {result && <output>{result}</output>}
    </div>
  )
}

export function mountRemixTextEditor(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixTextEditorDemo />)
  return () => root.dispose()
}

export function mountRemixMarkdownEditor(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixMarkdownEditorDemo />)
  return () => root.dispose()
}

export function mountRemixCodeField(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixCodeFieldDemo />)
  return () => root.dispose()
}

export function mountRemixFormWizard(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixFormWizardDemo />)
  return () => root.dispose()
}
