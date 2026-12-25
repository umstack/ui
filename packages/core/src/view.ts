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
