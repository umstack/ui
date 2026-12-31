import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { NaturalDateInput } from '@umstack/remix/natural-date-input'
import { naturalDateExample } from './natural-date-example'
import { mountRemixWithI18n } from './remix-i18n'

function NaturalDateInputExample(handle: Handle) {
  const example = naturalDateExample()
  let value = example.defaultValue
  let submitted = ''
  return () => (
    <form
      style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '26rem' }}
      mix={[
        on('submit', event => {
          event.preventDefault()
          submitted = example.describeSubmission(event.currentTarget as HTMLFormElement)
          void handle.update()
        }),
        on('reset', () => {
          value = example.defaultValue
          submitted = ''
          void handle.update()
        }),
      ]}
    >
      <NaturalDateInput
        name="deadline"
        label={`Remix: ${example.label}`}
        placeholder={example.placeholder}
        description={example.description}
        locale={example.locale}
        referenceDate={example.referenceDate}
        labels={example.labels}
        value={value}
        clearable
        required
        onValueChange={next => { value = next; void handle.update() }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style="margin:0">{submitted || example.describe(value)}</p>
    </form>
  )
}

export function mountRemixNaturalDateInput(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <NaturalDateInputExample />)
}
