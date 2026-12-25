import type { UmTransferList } from '@umstack/web'
import { section, showcase } from './showcase'
import { transferListExample } from './transfer-list-example'

export function transferListPreview(c: HTMLElement) {
  const { students, enrolled, columns, chosenColumns, labels, text } = transferListExample()
  const chosen = JSON.stringify(enrolled)
  c.innerHTML = showcase(
    section(text.form, `<form data-demo="students" style="display:grid;gap:0.75rem;inline-size:100%">
      <um-transfer-list label="${text.students}" description="${text.studentsHelp}" name="students" default-value='${chosen}' required></um-transfer-list>
      <div style="display:flex;gap:0.5rem"><um-button type="submit">${text.save}</um-button><um-button type="reset" variant="flat">${text.reset}</um-button></div>
      <output aria-live="polite"></output></form>`),
    section(text.reorder, `<div data-demo="columns" style="display:grid;gap:0.75rem;inline-size:100%">
      <um-transfer-list label="${text.columns}" description="${text.columnsHelp}" reorderable default-value='${JSON.stringify(chosenColumns)}'></um-transfer-list>
      <output>${text.order}: ${chosenColumns.join(', ')}</output></div>`),
    section(text.narrow, `<div style="inline-size:100%;max-inline-size:20rem"><um-transfer-list label="${text.students}" searchable="false" default-value='${chosen}'></um-transfer-list></div>`),
    section(text.states, `<div style="display:grid;gap:1.5rem;inline-size:100%">
      <um-transfer-list label="${text.readOnly}" searchable="false" readonly default-value='${chosen}'></um-transfer-list>
      <um-transfer-list label="${text.disabled}" searchable="false" disabled default-value='${chosen}'></um-transfer-list>
      <um-transfer-list label="${text.error}" searchable="false" error-message="${text.errorMessage}" default-value='${chosen}'></um-transfer-list></div>`),
    section('Remix', '<div id="remix-transfer-list-demo" style="inline-size:100%"></div>'),
  )
  for (const list of c.querySelectorAll<UmTransferList>('um-transfer-list')) {
    list.labels = labels
    list.items = list.closest('[data-demo="columns"]') ? columns : students
  }

  const form = c.querySelector<HTMLFormElement>('[data-demo="students"]')!
  form.addEventListener('submit', event => {
    event.preventDefault()
    form.querySelector('output')!.textContent = `${text.saved}: ${new FormData(form).getAll('students').join(', ')}`
  })
  const reordered = c.querySelector<HTMLElement>('[data-demo="columns"]')!
  reordered.addEventListener('um-value-change', event => {
    const { value } = (event as CustomEvent<{ value: string[] }>).detail
    reordered.querySelector('output')!.textContent = `${text.order}: ${value.join(', ') || text.none}`
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-transfer-list').then(({ mountRemixTransferList }) => {
    if (!disposed) dispose = mountRemixTransferList(c.querySelector('#remix-transfer-list-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
