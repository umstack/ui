import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { SignaturePad } from '@umstack/remix/signature-pad'
import { signaturePadTexts } from './signature-pad-texts'

function SignaturePadExample(handle: Handle) {
  const texts = signaturePadTexts()
  let value = ''
  let submitted = ''
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '30rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        mix={[
          on('submit', event => {
            event.preventDefault()
            submitted = texts.describe(new FormData(event.currentTarget).get('signature'))
            void handle.update()
          }),
          on('reset', () => {
            value = submitted = ''
            void handle.update()
          }),
        ]}
      >
        <SignaturePad
          name="signature"
          label={`${texts.label} (Remix)`}
          description={texts.description}
          labels={texts.labels}
          required
          value={value}
          onValueChange={next => {
            value = next
            void handle.update()
          }}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted || texts.describe(value)}</output>
    </div>
  )
}

export function mountRemixSignaturePad(container: HTMLElement): () => void {
  const root = createRoot(container)
  root.render(<SignaturePadExample />)
  root.flush()
  return () => root.dispose()
}
