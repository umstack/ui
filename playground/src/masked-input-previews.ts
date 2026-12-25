import type { UmMaskedInput } from '@umstack/web'
import { maskedInputCopy, rawText } from './masked-input-copy'
import { grid, section, showcase } from './showcase'

const upper = (char: string) => char.toUpperCase()

export function maskedInputPreview(c: HTMLElement) {
  const copy = maskedInputCopy()
  c.innerHTML = showcase(
    section(copy.company, `<um-form style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:26rem">
      <um-masked-input mask="edrpou" name="edrpou" label="${copy.edrpou}" description="${copy.edrpouHelp}" incomplete-message="${copy.edrpouShort}" placeholder="00000000" required></um-masked-input>
      <um-masked-input mask="iban" name="iban" label="${copy.iban}" description="${copy.ibanHelp}" incomplete-message="${copy.ibanShort}" placeholder="UA00 0000 0000 0000 0000 0000 0000 0"></um-masked-input>
      <um-masked-input mask="date" name="registered" label="${copy.date}" description="${copy.dateHelp}" incomplete-message="${copy.dateShort}" placeholder="${copy.datePlaceholder}" submit-value="masked"></um-masked-input>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap"><um-button type="submit" color="primary">${copy.save}</um-button><um-button type="reset">${copy.reset}</um-button></div>
      </um-form><output id="masked-input-sent" aria-live="polite">${copy.nothing}</output>`),
    section(copy.person, `<div style="display:grid;gap:0.5rem;inline-size:100%;max-inline-size:26rem">
      <um-masked-input id="masked-input-person" mask="rnokpp" label="${copy.rnokpp}" description="${copy.rnokppHelp}"></um-masked-input>
      <um-masked-input id="masked-input-account" mask="iban" label="${copy.iban}" default-value="UA213223130000026007233566001"></um-masked-input>
      <output id="masked-input-details"></output></div>`),
    section(copy.own, grid(`
      <um-masked-input id="masked-input-plate" label="${copy.plate}" description="${copy.plateHelp}" placeholder="АА 0000 АА"></um-masked-input>
      <um-masked-input id="masked-input-room" label="${copy.room}" description="${copy.roomHelp}" placeholder="00-A0"></um-masked-input>`)),
    section(copy.looks, grid(['flat', 'bordered', 'faded', 'underlined']
      .map(variant => `<um-masked-input mask="date" variant="${variant}" label="${variant}" default-value="01092026"></um-masked-input>`).join(''))),
    section(copy.sizes, grid(['sm', 'md', 'lg']
      .map(size => `<um-masked-input mask="edrpou" variant="bordered" size="${size}" label="${size}" default-value="12345678"></um-masked-input>`).join(''))),
    section(copy.states, grid(`
      <um-masked-input mask="edrpou" label="${copy.error}" default-value="12345678" error-message="${copy.errorText}"></um-masked-input>
      <um-masked-input mask="edrpou" label="${copy.disabled}" default-value="12345678" disabled></um-masked-input>
      <um-masked-input mask="iban" label="${copy.readOnly}" default-value="UA213223130000026007233566001" readonly></um-masked-input>`)),
    section(copy.wrong, `<um-input label="${copy.name}" description="${copy.nameHelp}" autocomplete="name"></um-input>`),
    section('Remix', '<div id="remix-masked-input-demo" style="inline-size:100%"></div>'),
  )

  // Definitions are objects, so they go through the `mask` property.
  c.querySelector<UmMaskedInput>('#masked-input-plate')!.mask = {
    pattern: 'ЛЛ #### ЛЛ', slots: { Л: { accept: /\p{L}/u, transform: upper } },
  }
  c.querySelector<UmMaskedInput>('#masked-input-room')!.mask = {
    pattern: 'HH-HH', slots: { H: { accept: /[0-9a-f]/i, transform: upper } },
  }

  const details = c.querySelector('#masked-input-details')!
  const describe = (field: UmMaskedInput) => {
    details.textContent = `${copy.shown}: ${rawText(field.maskedValue)} · ${copy.raw}: ${rawText(field.value)} · ${copy.complete}: ${field.complete ? copy.yes : copy.no}`
  }
  for (const id of ['person', 'account']) {
    c.querySelector(`#masked-input-${id}`)!.addEventListener('um-value-change', event => describe(event.currentTarget as UmMaskedInput))
  }
  describe(c.querySelector<UmMaskedInput>('#masked-input-account')!)

  c.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    c.querySelector('#masked-input-sent')!.textContent =
      `${copy.sent}: edrpou=${rawText(data.get('edrpou'))}, iban=${rawText(data.get('iban'))}, registered=${rawText(data.get('registered'))}`
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-masked-input').then(({ mountRemixMaskedInput }) => {
    if (!disposed) dispose = mountRemixMaskedInput(c.querySelector('#remix-masked-input-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
