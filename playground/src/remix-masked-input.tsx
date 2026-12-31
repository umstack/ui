import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { MaskedInput } from '@umstack/remix/masked-input'
import { maskedInputCopy, rawText } from './masked-input-copy'
import { mountRemixWithI18n } from './remix-i18n'

function MaskedInputExample(handle: Handle) {
  const copy = maskedInputCopy()
  let value = ''
  let shown = ''
  let sent = copy.nothing
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }} mix={[
      on('submit', event => {
        event.preventDefault()
        sent = `${copy.sent}: ${rawText(new FormData(event.currentTarget as HTMLFormElement).get('iban'))}`
        void handle.update()
      }),
      on('reset', () => { value = shown = ''; sent = copy.nothing; void handle.update() }),
    ]}>
      <MaskedInput mask="iban" name="iban" label={`Remix: ${copy.iban}`} description={copy.ibanHelp} incompleteMessage={copy.ibanShort}
        value={value} required onValueChange={(next, details) => { value = next; shown = details.masked; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{copy.save}</button>
        <button type="reset">{copy.reset}</button>
      </div>
      <p role="status" style="margin:0">{copy.shown}: {rawText(shown)} · {copy.raw}: {rawText(value)} · {sent}</p>
    </form>
  )
}

export function mountRemixMaskedInput(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <MaskedInputExample />)
}
