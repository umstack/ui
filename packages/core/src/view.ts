/**
 * A small description of native elements, for components whose content a core controller owns.
 * The same description becomes server markup (`viewToHtml`) and live elements (`patchView`), so both always agree.
 * Text is only ever written as text.
 */
export class ViewElement {
  constructor(
    readonly tag: string,
    /** Keeps the element across changes of position. Elements without a key are matched by tag and first class. */
    readonly key: string | undefined,
    readonly attributes: ReadonlyMap<string, string>,
    readonly style: Readonly<Record<string, string>> | undefined,
    /** Live value of a text field or select. Written only when it differs, so the caret stays. */
    readonly value: string | undefined,
    readonly children: readonly (ViewElement | string)[],
  ) {}
}

export type ViewContent = ViewElement | string | false | null | undefined | readonly ViewContent[]

type ViewAttribute = string | number | boolean | null | undefined

export interface ViewAttributes {
  key?: string
  style?: Readonly<Record<string, string>>
  value?: string
  [name: string]: ViewAttribute | Readonly<Record<string, string>>
}

/** Only `view()` makes elements. An object from untrusted data, such as JSON where a text was promised, becomes text. */
function flatten(content: readonly ViewContent[], into: (ViewElement | string)[] = []): (ViewElement | string)[] {
  for (const item of content) {
    if (Array.isArray(item)) flatten(item as readonly ViewContent[], into)
    else if (item) into.push(item instanceof ViewElement ? item : String(item))
  }
  return into
}

/** `false` and `undefined` leave an attribute out, except in ARIA states, where `false` is a value. */
function attributeText(name: string, value: ViewAttribute): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'boolean') return String(value)
  if (name.startsWith('aria-')) return String(value)
  if (!value) return undefined
  return name.startsWith('data-') ? 'true' : ''
}

export function view(tag: string, options: ViewAttributes = {}, ...children: ViewContent[]): ViewElement {
  const { key, style, value, ...rest } = options
  const attributes = new Map<string, string>()
  for (const [name, raw] of Object.entries(rest)) {
    const text = attributeText(name, raw as ViewAttribute)
    if (text !== undefined) attributes.set(name, text)
  }
  // An option has no live value of its own; its select does.
  if (tag === 'option' && value !== undefined) attributes.set('value', value)
  return new ViewElement(tag, key, attributes, style, tag === 'option' ? undefined : value, flatten(children))
}

const voidTags = new Set(['img', 'input'])
const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, character => escapes[character]!)

/** Markup for server rendering. Attribute names and tags come from code; every value is escaped. */
export function viewToHtml(content: ViewContent, selected?: string): string {
  return flatten([content]).map(item => {
    if (typeof item === 'string') return escapeHtml(item)
    const { tag, style, value, children } = item
    const attributes = new Map(item.attributes)
    if (style) attributes.set('style', Object.entries(style).map(([name, text]) => `${name}:${text}`).join(';'))
    if (tag === 'input' && value) attributes.set('value', value)
    if (tag === 'option' && selected !== undefined && attributes.get('value') === selected) attributes.set('selected', '')
    const open = `<${tag}${[...attributes].map(([name, text]) => ` ${name}="${escapeHtml(text)}"`).join('')}>`
    if (voidTags.has(tag)) return open
    return `${open}${tag === 'textarea' ? escapeHtml(value ?? '') : viewToHtml(children, tag === 'select' ? value : undefined)}</${tag}>`
  }).join('')
}

interface Mounted {
  identity: string
  attributes: ReadonlyMap<string, string>
  style: Readonly<Record<string, string>> | undefined
}

/** What this module last wrote. Attributes from elsewhere, such as the height of a resized text field, are left alone. */
const mounted = new WeakMap<Element, Mounted>()

const identityOf = ({ tag, key, attributes }: ViewElement) =>
  key === undefined ? `${tag}.${attributes.get('class')?.split(' ', 1)[0] ?? ''}` : `${tag}#${key}`

function writeElement(element: HTMLElement, next: ViewElement): void {
  const last = mounted.get(element)
  // Server markup was not written by this module, so all of its attributes are ours to correct.
  for (const name of last ? last.attributes.keys() : element.getAttributeNames()) {
    if (!next.attributes.has(name) && !(name === 'style' && next.style)) element.removeAttribute(name)
  }
  for (const [name, text] of next.attributes) {
    if (element.getAttribute(name) !== text) element.setAttribute(name, text)
  }
  for (const name of Object.keys(last?.style ?? {})) if (!next.style || !(name in next.style)) element.style.removeProperty(name)
  for (const [name, text] of Object.entries(next.style ?? {})) if (last?.style?.[name] !== text) element.style.setProperty(name, text)
  mounted.set(element, { identity: identityOf(next), attributes: next.attributes, style: next.style })
  if (next.tag !== 'textarea') patchView(element, next.children)
  if (next.value !== undefined) {
    const field = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    if (field.value !== next.value) field.value = next.value
  }
}

/** The child that must not leave the document, because focus or a text selection is inside it. */
function heldChild(parent: Element): Node | undefined {
  const root = parent.getRootNode() as Document | ShadowRoot
  const inside = (node: Node | null | undefined) => {
    if (!node || node === parent || !parent.contains(node)) return undefined
    let child = node
    while (child.parentNode !== parent) child = child.parentNode!
    return child
  }
  return inside(root.activeElement) ?? inside(parent.ownerDocument.getSelection()?.anchorNode)
}

/**
 * Makes the children of `parent` match `content` and keeps every element that is still wanted, so focus, typed text,
 * selection, and scroll position survive. Server markup is adopted in place.
 */
export function patchView(parent: Element, content: ViewContent): void {
  const wanted = flatten([content])
  const known = new Map<string, HTMLElement[]>()
  const adoptable: HTMLElement[] = []
  const texts: Text[] = []
  for (const node of parent.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) texts.push(node as Text)
    if (node.nodeType !== Node.ELEMENT_NODE) continue
    const identity = mounted.get(node as HTMLElement)?.identity
    if (identity === undefined) { adoptable.push(node as HTMLElement); continue }
    const same = known.get(identity)
    if (same) same.push(node as HTMLElement)
    else known.set(identity, [node as HTMLElement])
  }

  const kept = new Set<Node>()
  const nodes = wanted.map((item): ChildNode => {
    let node: ChildNode | undefined
    if (typeof item === 'string') {
      node = texts.shift()
      if (!node) return parent.ownerDocument.createTextNode(item)
      if (node.nodeValue !== item) node.nodeValue = item
    } else {
      node = known.get(identityOf(item))?.shift()
      if (!node) {
        const index = adoptable.findIndex(element => element.localName === item.tag)
        if (index >= 0) node = adoptable.splice(0, index + 1)[index]
      }
      if (!node) return parent.ownerDocument.createElement(item.tag)
    }
    kept.add(node)
    return node
  })
  for (const node of [...parent.childNodes]) if (!kept.has(node)) node.remove()

  let cursor = parent.firstChild
  nodes.forEach((node, index) => {
    if (node !== cursor && cursor && node.parentNode === parent && node === heldChild(parent)) {
      // Move the others behind it instead. They are all still wanted and find their place below.
      while (cursor && cursor !== node) {
        const next: ChildNode | null = cursor.nextSibling
        parent.append(cursor)
        cursor = next
      }
    }
    if (node === cursor) cursor = cursor.nextSibling
    else parent.insertBefore(node, cursor)
    const item = wanted[index]!
    if (typeof item !== 'string') writeElement(node as HTMLElement, item)
  })
}
/**
 * Plain descriptions of DOM content. A server prints them and a browser builds them, so both give the
 * same page. Text always stays text: there is no way to describe raw HTML.
 */
export type ViewNode = ViewElement | string

/** `true` is a boolean attribute such as `hidden`. */
export type ViewAttributes = Readonly<Record<string, string | true>>

export interface ViewElement {
  tag: string
  attributes: ViewAttributes
  children: readonly ViewNode[]
  /** Keeps the same DOM element when its neighbours change. Keys are unique in one parent. */
  key?: string
}

/** What a component puts on and inside its root element. */
export interface View {
  attributes: ViewAttributes
  children: readonly ViewNode[]
}

type AttributeInput = Readonly<Record<string, string | number | boolean | undefined>>
type ChildInput = ViewNode | false | undefined | readonly ChildInput[]

/** HTML parsers change these characters, so server markup would differ from the browser's own. */
function markupText(text: string): string {
  return /[\r\0]/.test(text) ? text.replace(/\r\n?/g, '\n').replaceAll('\0', '\ufffd') : text
}

export function viewAttributes(input: AttributeInput): ViewAttributes {
  const result: Record<string, string | true> = {}
  for (const [name, value] of Object.entries(input)) {
    if (value === true) result[name] = true
    else if (value !== undefined && value !== false) result[name] = markupText(String(value))
  }
  return result
}

/** Neighbouring texts become one, because a parser joins them too. */
export function viewChildren(input: readonly ChildInput[]): ViewNode[] {
  const result: ViewNode[] = []
  const add = (child: ChildInput) => {
    if (child === undefined || child === false || child === '') return
    if (Array.isArray(child)) {
      for (const inner of child as readonly ChildInput[]) add(inner)
    } else if (typeof child === 'string') {
      const text = markupText(child)
      if (typeof result.at(-1) === 'string') result[result.length - 1] += text
      else result.push(text)
    } else {
      result.push(child as ViewElement)
    }
  }
  add(input)
  return result
}

export function h(tag: string, attributes: AttributeInput = {}, ...children: ChildInput[]): ViewElement {
  return { tag, attributes: viewAttributes(attributes), children: viewChildren(children) }
}

const HTML = 'http://www.w3.org/1999/xhtml'
const MATHML = 'http://www.w3.org/1998/Math/MathML'
const COMMENT = 8
const TEXT = 3

/** The description that each element shows now. */
const shown = new WeakMap<Element, View & { key?: string }>()

const compactStyle = (style: string) => style.replace(/\s*([:;])\s*/g, '$1').replace(/;$/, '')

function setAttribute(element: Element, name: string, value: string | true): void {
  const text = value === true ? '' : value
  const current = element.getAttribute(name)
  if (current === text) return
  if (name !== 'style') element.setAttribute(name, text)
  // A content security policy can block the attribute, but not this.
  else if (compactStyle(current ?? '') !== compactStyle(text)) (element as HTMLElement).style.cssText = text
}

function updateElement(element: Element, next: View & { key?: string }, isRoot = false): void {
  const previous = shown.get(element)
  if (previous === next) return
  const oldNames = previous ? Object.keys(previous.attributes) : isRoot ? [] : element.getAttributeNames()
  for (const name of oldNames) {
    if (!Object.hasOwn(next.attributes, name)) element.removeAttribute(name)
  }
  for (const [name, value] of Object.entries(next.attributes)) {
    if (!previous || previous.attributes[name] !== value) setAttribute(element, name, value)
  }
  if (previous?.children !== next.children) updateChildren(element, next.children)
  shown.set(element, next)
}

const namespaceIn = (parent: Element, tag: string) => tag === 'math' || parent.namespaceURI === MATHML ? MATHML : HTML

function createElement(parent: Element, view: ViewElement): Element {
  const element = parent.ownerDocument.createElementNS(namespaceIn(parent, view.tag), view.tag)
  updateElement(element, view)
  return element
}

function updateChildren(parent: Element, next: readonly ViewNode[]): void {
  let cursor = parent.firstChild
  let nextKeys: Set<string> | undefined
  let byKey: Map<string, Element> | undefined

  /** Removes what can never match: comments of a framework, and elements whose key is gone. */
  const skipOld = () => {
    while (cursor) {
      const key = cursor.nodeType === TEXT ? undefined : shown.get(cursor as Element)?.key
      if (cursor.nodeType !== COMMENT) {
        if (key === undefined) return
        nextKeys ??= new Set(next.flatMap(child => typeof child === 'string' || child.key === undefined ? [] : child.key))
        if (nextKeys.has(key)) return
      }
      const old: ChildNode = cursor
      cursor = old.nextSibling
      old.remove()
    }
  }

  for (const child of next) {
    if (typeof child === 'string') {
      skipOld()
      if (cursor?.nodeType === TEXT) {
        if ((cursor as Text).data !== child) (cursor as Text).data = child
        cursor = cursor.nextSibling
      } else {
        parent.insertBefore(parent.ownerDocument.createTextNode(child), cursor)
      }
      continue
    }

    let current = cursor as Element | null
    const fits = () => {
      if (!current || current.nodeType === TEXT || current.nodeType === COMMENT || current.localName !== child.tag) return false
      // Some frameworks build `<math>` as an unknown HTML element, which shows no formula.
      if (current.namespaceURI !== namespaceIn(parent, child.tag)) return false
      const old = shown.get(current)
      return !old || old.key === child.key
    }
    if (!fits()) {
      skipOld()
      current = cursor as Element | null
    }
    if (fits()) {
      cursor = current!.nextSibling
      updateElement(current!, child)
      continue
    }
    let match: Element | undefined
    if (child.key !== undefined) {
      if (!byKey) {
        byKey = new Map()
        for (let node = cursor; node; node = node.nextSibling) {
          const key = node.nodeType === TEXT || node.nodeType === COMMENT ? undefined : shown.get(node as Element)?.key
          if (key !== undefined) byKey.set(key, node as Element)
        }
      }
      match = byKey.get(child.key)
      if (match?.localName !== child.tag) match = undefined
    }
    if (match) updateElement(match, child)
    parent.insertBefore(match ?? createElement(parent, child), cursor)
  }
  while (cursor) {
    const old: ChildNode = cursor
    cursor = old.nextSibling
    old.remove()
  }
}

/**
 * Makes the content of `root` match `view`. Elements that still fit stay the same, so focus, text selection
 * and scroll position are kept. Markup from a server fits too.
 */
export function renderView(root: Element, view: View): void {
  updateElement(root, view, true)
}

function sameInput(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const prototype: unknown = Object.getPrototypeOf(a)
  if (prototype !== Object.getPrototypeOf(b) || (prototype !== Object.prototype && prototype !== Array.prototype)) return false
  const names = Object.keys(a)
  return names.length === Object.keys(b).length
    && names.every(name => Object.is((a as Record<string, unknown>)[name], (b as Record<string, unknown>)[name]))
}

/** Remembers the last result, for costly work with the same arguments. Lists and options compare by content. */
export function lastResult<A extends unknown[], R>(compute: (...args: A) => R): (...args: A) => R {
  let last: { args: A; result: R } | undefined
  return (...args) => {
    if (!last || !args.every((arg, index) => sameInput(arg, last!.args[index]))) last = { args, result: compute(...args) }
    return last.result
  }
}
