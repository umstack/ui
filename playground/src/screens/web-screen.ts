import '@umstack/web'
import { loadScreen, nextLevel, screenTexts, type HeadingLevel, type LoadScreen, type ScreenLocale, type ScreenState } from './screen'
import './screen.css'

export interface ScreenFrameOptions<T> {
  title: string
  subtitle: string
  emptyTitle: string
  emptyText: string
  locale: ScreenLocale
  headingLevel: HeadingLevel
  load: LoadScreen<T>
  /** Draws the content once the data has arrived. */
  content: (data: T) => Node[]
}

export interface ScreenFrame {
  section: HTMLElement
  /** Shows and announces news for the reader, such as "Saved". */
  setMessage: (text: string) => void
  remove: () => void
}

/** Title, message line, and the loading, error and empty states of a screen. */
export function mountScreenFrame<T>(host: HTMLElement, options: ScreenFrameOptions<T>): ScreenFrame {
  const texts = screenTexts[options.locale]
  const message = node('p', { class: 'screen-message', role: 'status' })
  const body = node('div', { class: 'screen-stack' })
  const section = node('section', { class: 'screen', 'aria-label': options.title, tabindex: '-1' },
    node('header', {},
      heading(options.headingLevel, options.title, { class: 'screen-title' }),
      node('p', { class: 'screen-text' }, options.subtitle)),
    message, body)
  host.append(section)

  const draw = (state: ScreenState<T>): Node[] => {
    if (state.status === 'ready') return options.content(state.data)
    if (state.status === 'loading') {
      const block = () => node('um-skeleton', { 'aria-hidden': 'true' }, node('div', { class: 'screen-block' }))
      return [block(), block()]
    }
    const again = button(state.status === 'error' ? texts.retry : texts.reload, { color: 'primary' }, () => {
      // The button goes away, so the screen keeps the focus.
      section.focus()
      start()
    })
    if (state.status === 'empty') {
      return [node('um-empty-state', {
        title: options.emptyTitle,
        description: options.emptyText,
        'heading-level': String(nextLevel(options.headingLevel)),
      }, again)]
    }
    return [
      node('um-alert', { color: 'danger', title: texts.errorTitle }, texts.errorText),
      node('div', { class: 'screen-row' }, again),
    ]
  }

  let stop: (() => void) | undefined
  const start = () => {
    stop?.()
    stop = loadScreen(options.load, options.locale, state => {
      message.textContent = state.status === 'loading' ? texts.loading : ''
      body.replaceChildren(...draw(state))
    })
  }
  start()

  return {
    section,
    setMessage: text => { message.textContent = text },
    remove: () => {
      stop?.()
      section.remove()
    },
  }
}

type Attributes = Record<string, string | boolean | undefined>

/** Creates an element. An attribute that is `false` or missing is left out. */
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, attributes?: Attributes, ...children: (Node | string)[]): HTMLElementTagNameMap[K]
export function node<E extends HTMLElement = HTMLElement>(tag: string, attributes?: Attributes, ...children: (Node | string)[]): E
export function node(tag: string, attributes: Attributes = {}, ...children: (Node | string)[]): HTMLElement {
  const element = document.createElement(tag)
  setAttributes(element, attributes)
  element.append(...children)
  return element
}

export function setAttributes(element: Element, attributes: Attributes): void {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false) element.removeAttribute(name)
    else element.setAttribute(name, value === true ? '' : value)
  }
}

export function heading(level: HeadingLevel, text: string, attributes: Attributes = { class: 'screen-heading' }): HTMLHeadingElement {
  return node(`h${level}`, attributes, text)
}

/** A `um-button` that runs `onClick`. */
export function button(label: Node | string, attributes: Attributes, onClick?: () => void): HTMLElement {
  const element = node('um-button', attributes, label)
  if (onClick) element.addEventListener('click', onClick)
  return element
}

/** Runs `handle` with the details of an event that a `um-*` element sends. */
export function onDetail<T>(element: HTMLElement, type: string, handle: (detail: T) => void): void {
  element.addEventListener(type, event => handle((event as CustomEvent<T>).detail))
}

/** Puts a value into a `um-input` or `um-textarea` that is already on the page, and keeps the cursor when nothing changed. */
export function setFieldValue(field: HTMLElement, value: string): void {
  const control = field.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
  if (control && control.value !== value) control.value = value
}

/** Columns and rows of a `um-table`. */
export function table(label: string, columns: string[], rows: (Node | string)[][]): HTMLElement {
  return node('um-table', { 'aria-label': label },
    node('um-table-header', {}, node('um-table-row', {}, ...columns.map(column => node('um-table-column', {}, column)))),
    node('um-table-body', {}, ...rows.map(cells => node('um-table-row', {}, ...cells.map(cell => node('um-table-cell', {}, cell))))))
}
