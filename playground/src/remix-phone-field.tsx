import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { PhoneField } from '@umstack/remix/phone-field'
import { phoneExamples } from './catalog-example-data'
import { getContentLocale } from './i18n'

function PhoneFieldExample(handle: Handle) {
  const example = phoneExamples[getContentLocale()]
  let value = ''
  let country: string | undefined = 'UA'
  let submitted = ''
  const update = () => { void handle.update() }
  return () => (
    <form
      style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}
      mix={[
        on('submit', event => {
          event.preventDefault()
          submitted = String(new FormData(event.currentTarget).get('phone'))
          update()
        }),
        on('reset', () => {
          value = submitted = ''
          country = 'UA'
          update()
        }),
      ]}
    >
      <PhoneField
        name="phone"
        label={`Remix: ${example.label}`}
        description={example.description}
        locale={example.locale}
        labels={example.labels}
        defaultCountry="UA"
        value={value}
        required
        onValueChange={next => {
          value = next
          update()
        }}
        onCountryChange={next => {
          country = next
          update()
        }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style="margin:0">{country}: {value || '—'} · FormData: {submitted || '—'}</p>
    </form>
  )
}

export function mountRemixPhoneField(container: HTMLElement): () => void {
  const root = createRoot(container)
  root.render(<PhoneFieldExample />)
  root.flush()
  return () => root.dispose()
}
