import type { UmRichSelect, UmVirtualTable } from '@umstack/web'
import { getContentLocale } from './i18n'
import { richSelectData, virtualTableData } from './rich-select-and-virtual-table-data'
import { section, showcase } from './showcase'

const titles = {
  en: { one: 'One choice with search', several: 'Several choices', required: 'Required', rtl: 'RTL', rows: 'Ten thousand rows', demand: 'Rows that load on demand', result: 'Sent with the form' },
  uk: { one: 'Один варіант із пошуком', several: 'Кілька варіантів', required: 'Обов’язкове', rtl: 'Справа наліво', rows: 'Десять тисяч рядків', demand: 'Рядки, що завантажуються за потреби', result: 'Надіслано з формою' },
}
const wide = (slot: string, attributes = '') => `<div data-slot="${slot}" ${attributes} style="inline-size:100%"></div>`

function mountRemix(target: HTMLElement, mount: 'mountRemixRichSelect' | 'mountRemixVirtualTable'): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-rich-select-and-virtual-table').then(module => {
    if (!disposed) dispose = module[mount](target)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function richSelectPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const data = richSelectData[locale]
  c.innerHTML = showcase(
    section(h.one, wide('one')),
    section(h.several, `<form data-slot="form" style="inline-size:100%">${wide('several')}<p>${h.result}: <output></output></p></form>`),
    section(h.required, wide('required')),
    section(h.rtl, wide('rtl', 'dir="rtl"')),
    section('Remix', wide('remix')),
  )
  const add = (slot: string, attributes: Record<string, string>, label = data.label) => {
    const element = document.createElement('um-rich-select') as UmRichSelect
    for (const [name, value] of Object.entries({ label, placeholder: data.placeholder, ...attributes })) element.setAttribute(name, value)
    element.options = data.options
    c.querySelector(`[data-slot="${slot}"]`)!.append(element)
    return element
  }
  add('one', { searchable: '', clearable: '', description: data.description })
  add('several', { name: 'committee', 'selection-mode': 'multiple', clearable: '', 'max-shown': '2' }, data.severalLabel)
    .addEventListener('um-selection-change', () => {
      const form = c.querySelector<HTMLFormElement>('form')!
      form.querySelector('output')!.textContent = new FormData(form).getAll('committee').join(', ')
    })
  add('required', { required: '', 'validation-behavior': 'aria' })
  add('rtl', { 'default-selected-keys': '["melnyk"]' })
  return mountRemix(c.querySelector('[data-slot="remix"]')!, 'mountRemixRichSelect')
}

export function virtualTablePreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const data = virtualTableData(locale)
  c.innerHTML = showcase(
    section(h.rows, wide('rows')),
    section(h.demand, wide('demand')),
    section(h.rtl, wide('rtl', 'dir="rtl"')),
    section('Remix', wide('remix')),
  )
  // Each table is a landmark, so each needs its own name.
  const add = (slot: string, title: string, attributes: Record<string, string>) => {
    const element = document.createElement('um-virtual-table') as UmVirtualTable
    for (const [name, value] of Object.entries({ label: `${data.label}. ${title}`, 'max-height': '320', ...attributes })) element.setAttribute(name, value)
    element.columns = data.columns
    c.querySelector(`[data-slot="${slot}"]`)!.append(element)
    return element
  }
  add('rows', h.rows, { 'selection-mode': 'multiple', striped: '', 'sticky-first-column': '' }).rows = data.rows
  add('rtl', h.rtl, { compact: '' }).rows = data.rows

  const demand = add('demand', h.demand, { 'row-count': String(data.rows.length) })
  demand.columns = data.columns.map(column => ({ ...column, sortable: false }))
  const loaded: UmVirtualTable['rows'][number][] = []
  const timers = new Set<ReturnType<typeof setTimeout>>()
  const load = ({ start, end }: { start: number; end: number }) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      for (let index = start; index < end; index++) loaded[index] = data.rows[index]
      demand.rows = Array.from(loaded)
    }, 400)
    timers.add(timer)
  }
  demand.addEventListener('um-range-change', event => load((event as CustomEvent<{ start: number; end: number }>).detail))
  // The first request came while the element was added, before anybody listened.
  load({ start: 0, end: 20 })

  const stop = mountRemix(c.querySelector('[data-slot="remix"]')!, 'mountRemixVirtualTable')
  return () => {
    for (const timer of timers) clearTimeout(timer)
    stop()
  }
}
