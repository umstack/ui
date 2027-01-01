import type { ContextMenuAction } from '@umstack/core'
import type { UmContextMenu, UmEditableText, UmMenubar, UmRangeSlider } from '@umstack/web'
import { areaControlsData, saveCourseName } from './area-controls-data'
import { getContentLocale } from './i18n'
import type { AreaControl } from './remix-area-controls'
import { section, showcase } from './showcase'

const titles = {
  en: { price: 'Fee with currency', distance: 'At least two hours apart', hours: 'Quiet hours', disabled: 'Disabled', rtl: 'RTL', columns: 'Side by side', rows: 'One above the other', close: 'A list that can be closed', text: 'In a sentence', above: 'Above, without a delay', files: 'Files', editor: 'Above an editor', heading: 'In a heading', server: 'Saved by a server. “Geometry” is taken', failing: 'A save that fails', optional: 'May be empty', room: 'Room', addRoom: 'Add a room', readOnly: 'Read only' },
  uk: { price: 'Вартість із валютою', distance: 'Щонайменше дві години між ними', hours: 'Тихі години', disabled: 'Вимкнено', rtl: 'Справа наліво', columns: 'Поруч', rows: 'Одна над одною', close: 'Список, який можна закрити', text: 'У реченні', above: 'Зверху, без затримки', files: 'Файли', editor: 'Над редактором', heading: 'У заголовку', server: 'Зберігає сервер. Назва «Геометрія» зайнята', failing: 'Збереження, яке не вдається', optional: 'Може бути порожнім', room: 'Аудиторія', addRoom: 'Додати аудиторію', readOnly: 'Лише читання' },
}
const slot = (name: string, attributes = '') => `<div data-slot="${name}" ${attributes} style="inline-size:100%"></div>`
const full = (html: string, attributes = '') => `<div ${attributes} style="inline-size:100%">${html}</div>`

function mountRemix(c: HTMLElement, kind: AreaControl): () => void {
  const target = c.querySelector<HTMLElement>('[data-slot="remix"]')!
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-area-controls').then(module => {
    if (!disposed) dispose = module.mountRemixAreaControl(target, kind)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function rangeSliderPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { range } = areaControlsData[locale]
  c.innerHTML = showcase(
    section(h.price, slot('price')),
    section(h.distance, full(`<um-range-slider label="${h.hours}" min="0" max="24" min-distance="2" default-value="[8,20]" show-value color="secondary" size="lg"></um-range-slider>`)),
    section(h.disabled, full(`<um-range-slider label="${range.label}" default-value="[20,60]" disabled></um-range-slider>`)),
    section(h.rtl, full(`<um-range-slider label="${range.label}" default-value="[20,60]" show-value></um-range-slider>`, 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  const price = document.createElement('um-range-slider') as UmRangeSlider
  for (const [name, value] of Object.entries({ label: range.label, description: range.description, max: '5000', step: '100', 'default-value': '[1000,3000]', 'show-value': '' })) price.setAttribute(name, value)
  price.formatOptions = { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }
  c.querySelector('[data-slot="price"]')!.append(price)
  return mountRemix(c, 'range-slider')
}

export function splitterPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { splitter } = areaControlsData[locale]
  const panels = `<ul>${splitter.courses.map(course => `<li><a href="#splitter">${course}</a></li>`).join('')}</ul><div slot="end"><h4>${splitter.title}</h4><p>${splitter.text}</p></div>`
  c.innerHTML = showcase(
    section(h.columns, full(`<um-splitter label="${splitter.label}" default-size="35" min-size="20" max-size="70">${panels}</um-splitter>`)),
    section(h.close, full(`<um-splitter label="${splitter.label}" default-size="35" min-size="20" collapsible>${panels}</um-splitter>`)),
    section(h.rows, full(`<um-splitter label="${splitter.label}" orientation="vertical">${panels}</um-splitter>`)),
    section(h.rtl, full(`<um-splitter label="${splitter.label}" default-size="35">${panels}</um-splitter>`, 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  return mountRemix(c, 'splitter')
}

export function hoverCardPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { card } = areaControlsData[locale]
  const markup = (attributes = '') => `<p>${card.before} <um-hover-card label="${card.label}" ${attributes}><a href="#hover-card">${card.name}</a><span slot="content"><strong>${card.name}</strong><br>${card.role}<br>${card.place}<br><a href="#message">${card.write}</a></span></um-hover-card>.</p>`
  c.innerHTML = showcase(
    section(h.text, markup()),
    section(h.above, markup('placement="top-start" open-delay="0"')),
    section(h.rtl, full(markup(), 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  return mountRemix(c, 'hover-card')
}

export function contextMenuPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { menu } = areaControlsData[locale]
  const list = `<p>${menu.hint}</p><ul style="margin:0;padding-inline-start:1.25rem">${menu.files.map(file => `<li><button type="button" data-file="${file}">${file}</button></li>`).join('')}</ul>`
  c.innerHTML = showcase(
    section(h.files, full(`<um-context-menu label="${menu.label}">${list}</um-context-menu><p role="status">${menu.done}: <output></output></p>`)),
    section(h.rtl, full(`<um-context-menu label="${menu.label}">${list}</um-context-menu>`, 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  for (const element of c.querySelectorAll<UmContextMenu>('um-context-menu')) {
    element.items = menu.items
    element.addEventListener('um-action', event => {
      const { key, target } = (event as CustomEvent<ContextMenuAction>).detail
      if (key === 'pin') element.items = element.items.map(item => item.key === key ? { ...item, checked: !item.checked } : item)
      c.querySelector('output')!.textContent = `${key}, ${target.closest<HTMLElement>('[data-file]')?.dataset.file ?? ''}`
    })
  }
  return mountRemix(c, 'context-menu')
}

export function menubarPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { menu, menubar } = areaControlsData[locale]
  c.innerHTML = showcase(
    section(h.editor, full(`<um-menubar label="${menubar.label}"></um-menubar><p role="status">${menu.done}: <output></output></p>`)),
    section(h.rtl, full(`<um-menubar label="${menubar.label}"></um-menubar>`, 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  for (const element of c.querySelectorAll<UmMenubar>('um-menubar')) {
    element.items = menubar.items
    element.addEventListener('um-action', event => {
      const { key } = (event as CustomEvent<{ key: string }>).detail
      element.items = element.items.map(bar => ({ ...bar, items: bar.items.map(item => item.key === key && item.checked !== undefined ? { ...item, checked: !item.checked } : item) }))
      c.querySelector('output')!.textContent = key
    })
  }
  return mountRemix(c, 'menubar')
}

export function editableTextPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const h = titles[locale]
  const { editable } = areaControlsData[locale]
  const text = (attributes: string) => `<um-editable-text label="${editable.label}" default-value="${editable.value}" ${attributes}></um-editable-text>`
  c.innerHTML = showcase(
    section(h.heading, full(`<h3><um-editable-text aria-label="${editable.label}" default-value="${editable.value}" required></um-editable-text></h3>`)),
    section(h.server, full(text(`description="${editable.description}" required data-save="server"`))),
    section(h.failing, full(text('data-save="failing"'))),
    section(h.optional, full(`<um-editable-text label="${h.room}" placeholder="${h.addRoom}"></um-editable-text>`)),
    section(h.disabled, full(text('disabled'))),
    section(h.readOnly, full(text('read-only'))),
    section(h.rtl, full(text(''), 'dir="rtl"')),
    section('Remix', slot('remix')),
  )
  for (const element of c.querySelectorAll<UmEditableText>('[data-save]')) {
    element.onSave = element.dataset.save === 'server'
      ? value => saveCourseName(locale, value)
      : () => saveCourseName(locale, '').then(() => Promise.reject(new Error('offline')))
  }
  return mountRemix(c, 'editable-text')
}
