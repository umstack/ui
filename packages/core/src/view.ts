/**
 * Plain descriptions of DOM content, for components whose content core builds. A server prints them and a browser
 * builds them, so both give the same page. Text always stays text: there is no way to describe raw HTML.
 */
export type ViewNode = ViewElement | string

/** `true` is a boolean attribute such as `hidden`. */
export type ViewAttributes = Readonly<Record<string, string | true>>

/**
 * Only `h()` makes elements. The data of an application is often JSON of any shape, and an object in it that looks
 * like an element is text.
 */
export class ViewElement {
  constructor(
    readonly tag: string,
    readonly attributes: ViewAttributes,
    readonly children: readonly ViewNode[],
    /**
     * Keeps the same DOM element when its neighbours change. Keys are unique in one parent.
     * Elements without a key are matched by tag and first class.
     */
    readonly key?: string,
    /** What a text field or select holds now. It is written only when it differs, so the caret stays. */
    readonly value?: string,
  ) {}
}

/** What a component puts on and inside its root element. */
export interface View {
  attributes: ViewAttributes
  children: readonly ViewNode[]
}

type AttributeValue = string | number | boolean | null | undefined
type StyleInput = Readonly<Record<string, string | number>>
export interface ViewInput {
  key?: string | number
  /** Declarations by their CSS names. */
  style?: StyleInput
  [name: string]: AttributeValue | StyleInput
}
export type ViewContent = ViewNode | false | null | undefined | readonly ViewContent[]

/** HTML parsers change these characters, so server markup would differ from the browser's own. */
function markupText(text: string): string {
  return /[\r\0]/.test(text) ? text.replace(/\r\n?/g, '\n').replaceAll('\0', '\ufffd') : text
}

const styleText = (style: StyleInput) =>
  Object.entries(style).map(([name, value]) => `${name}:${String(value).replaceAll(';', '')}`).join(';')

/** Missing values and `false` leave an attribute out, except in ARIA states, where `false` is a value. */
export function viewAttributes(input: ViewInput): ViewAttributes {
  const result: Record<string, string | true> = {}
  for (const [name, value] of Object.entries(input)) {
    if (value === undefined || value === null) continue
    if (name === 'style') result[name] = styleText(value as StyleInput)
    else if (typeof value !== 'boolean' || name.startsWith('aria-')) result[name] = markupText(String(value))
    else if (value) result[name] = name.startsWith('data-') ? 'true' : true
  }
  return result
}

/** Neighbouring texts become one, because a parser joins them too. */
export function viewChildren(input: ViewContent): ViewNode[] {
  const result: ViewNode[] = []
  const add = (child: ViewContent) => {
    if (child === undefined || child === null || child === false || child === '') return
    if (Array.isArray(child)) (child as readonly ViewContent[]).forEach(add)
    else if (child instanceof ViewElement) result.push(child)
    else {
      const text = markupText(String(child))
      if (typeof result.at(-1) === 'string') result[result.length - 1] += text
      else result.push(text)
    }
  }
  add(input)
  return result
}

const isField = (tag: string) => tag === 'input' || tag === 'textarea' || tag === 'select'

export function h(tag: string, { key, ...input }: ViewInput = {}, ...content: ViewContent[]): ViewElement {
  const attributes: Record<string, string | true> = viewAttributes(input)
  let children = viewChildren(content)
  const value = isField(tag) ? attributes.value as string | undefined : undefined
  // The markup of the first value differs from field to field.
  if (value === '' || tag !== 'input' && value !== undefined) delete attributes.value
  if (value !== undefined && tag !== 'input') {
    children = tag === 'textarea' ? viewChildren(value) : children.map(option =>
      typeof option !== 'string' && option.attributes.value === value
        ? new ViewElement(option.tag, { ...option.attributes, selected: true }, option.children, option.key)
        : option)
  }
  return new ViewElement(tag, attributes, children, key === undefined ? undefined : String(key), value)
}

const HTML = 'http://www.w3.org/1999/xhtml'
const SVG = 'http://www.w3.org/2000/svg'
const MATHML = 'http://www.w3.org/1998/Math/MathML'
const COMMENT = 8
const TEXT = 3

/** The description that each element shows now. Elements of a server or a framework have none. */
const shown = new WeakMap<Node, View & Partial<ViewElement>>()

const declarations = (style: string | true | undefined) =>
  new Map(String(style ?? '').split(';').filter(Boolean).map(rule => {
    const [, name, value] = /^\s*(.*?)\s*:\s*(.*?)\s*$/s.exec(rule) ?? [rule, rule, '']
    return [name!, value!] as const
  }))

/** Changes only its own declarations. A browser writes others, such as the height of a text field that a person resized. */
function writeStyle(style: CSSStyleDeclaration, previous: string | true | undefined, next: string | true | undefined): void {
  const old = declarations(previous)
  const wanted = declarations(next)
  for (const name of old.keys()) if (!wanted.has(name)) style.removeProperty(name)
  for (const [name, value] of wanted) if (old.get(name) !== value) style.setProperty(name, value)
}

function writeAttributes(element: Element, next: ViewAttributes, previous: ViewAttributes | undefined, isRoot: boolean, isNew: boolean): void {
  for (const name of previous ? Object.keys(previous) : isRoot || isNew ? [] : element.getAttributeNames()) {
    if (name !== 'style' && !Object.hasOwn(next, name)) element.removeAttribute(name)
  }
  for (const [name, value] of Object.entries(next)) {
    const text = value === true ? '' : value
    // The application or its framework can write on the root too.
    if (name !== 'style' && (isRoot || previous?.[name] !== value) && element.getAttribute(name) !== text) element.setAttribute(name, text)
  }
  if (previous?.style === next.style && (previous || !element.hasAttribute('style'))) return
  const { style } = element as HTMLElement
  // A content security policy ignores the attribute in the page of a server, but not what a script writes here.
  if (!previous && !(style.length > 0)) style.cssText = String(next.style ?? '')
  else writeStyle(style, previous ? previous.style : element.getAttribute('style')!, next.style)
}

function updateElement(element: Element, next: View & Partial<ViewElement>, isNew = false): void {
  const previous = shown.get(element)
  if (previous === next) return
  writeAttributes(element, next.attributes, previous?.attributes, next.tag === undefined, isNew)
  // A text in a text field is only its first value.
  if (previous?.children !== next.children && (next.tag !== 'textarea' || isNew)) updateChildren(element, next.children)
  shown.set(element, next)
  const field = element as HTMLInputElement
  if (next.value !== undefined && field.value !== next.value) field.value = next.value
}

/** Changes one attribute at once. The next description is compared with it. */
export function setViewAttribute(element: Element, name: string, value: string): void {
  element.setAttribute(name, value)
  const view = shown.get(element)
  if (view) shown.set(element, { ...view, attributes: { ...view.attributes, [name]: value } })
}

function namespaceIn(parent: Element, tag: string): string {
  if (tag === 'math' || parent.namespaceURI === MATHML) return MATHML
  return tag === 'svg' || parent.namespaceURI === SVG ? SVG : HTML
}

const looksOf = (tag: string, className: string | true | null | undefined) => `${tag}.${String(className ?? '').split(' ', 1)[0]}`
const identityOf = (view: ViewElement) => view.key === undefined ? looksOf(view.tag, view.attributes.class) : `${view.tag}#${view.key}`
/** Elements that nothing here made have no identity yet. They go to the next description that looks like them. */
const unclaimed = (looks: string) => `?${looks}`

function identityOfNode(node: Node): string {
  if (node.nodeType === TEXT) return ''
  const view = shown.get(node)
  if (view) return identityOf(view as ViewElement)
  const { localName, className } = node as Element
  return unclaimed(looksOf(localName, typeof className === 'string' ? className : (node as Element).getAttribute('class')))
}

/** Identities of the nodes that can show a description, the best first. */
const matchesOf = (child: ViewNode) =>
  typeof child === 'string' ? [''] : [identityOf(child), unclaimed(looksOf(child.tag, child.attributes.class))]

function isUsable(parent: Element, node: Node): boolean {
  if (node.nodeType === TEXT) return true
  // Some frameworks build `<math>` as an unknown HTML element, which shows no formula.
  return node.nodeType !== COMMENT && (node as Element).namespaceURI === namespaceIn(parent, (node as Element).localName)
}

function showIn(node: Node, child: ViewNode): void {
  if (typeof child !== 'string') updateElement(node as Element, child)
  else if ((node as Text).data !== child) (node as Text).data = child
}

function createNode(parent: Element, child: ViewNode): ChildNode {
  if (typeof child === 'string') return parent.ownerDocument.createTextNode(child)
  const element = parent.ownerDocument.createElementNS(namespaceIn(parent, child.tag), child.tag)
  updateElement(element, child, true)
  return element
}

/** The child that must not leave the document, because focus or a text selection is inside it. */
function heldChild(parent: Element): Node | undefined {
  const inside = (node: Node | null | undefined) => {
    if (!node || node === parent || !parent.contains(node)) return undefined
    let child = node
    while (child.parentNode !== parent) child = child.parentNode!
    return child
  }
  return inside((parent.getRootNode() as Document | ShadowRoot).activeElement) ?? inside(parent.ownerDocument.getSelection()?.anchorNode)
}

function updateChildren(parent: Element, next: readonly ViewNode[]): void {
  let cursor = parent.firstChild
  let index = 0
  const drop = () => {
    const old = cursor!
    cursor = old.nextSibling
    old.remove()
  }

  // In most updates each child is still where it was.
  for (; index < next.length; index++) {
    const child = next[index]!
    while (cursor?.nodeType === COMMENT) drop()
    if (!cursor || (shown.get(cursor) !== child && !(isUsable(parent, cursor) && matchesOf(child).includes(identityOfNode(cursor))))) break
    showIn(cursor, child)
    cursor = cursor.nextSibling
  }
  if (index === next.length) {
    while (cursor) drop()
    return
  }

  const rest = next.slice(index)
  const known = new Map<string, ChildNode[]>()
  for (let node = cursor; node; node = node.nextSibling) {
    if (!isUsable(parent, node)) continue
    const identity = identityOfNode(node)
    const same = known.get(identity)
    if (same) same.push(node)
    else known.set(identity, [node])
  }
  const nodes = rest.map(child => {
    for (const identity of matchesOf(child)) {
      const node = known.get(identity)?.shift()
      if (node) return node
    }
    return undefined
  })

  // Removed first, so the nodes that stay do not have to move. Moving an element drops its focus.
  const kept = new Set(nodes)
  let held: Node | undefined
  if (cursor) {
    const before = cursor.previousSibling
    while (cursor) {
      if (kept.has(cursor)) cursor = cursor.nextSibling
      else drop()
    }
    cursor = before ? before.nextSibling : parent.firstChild
    held = heldChild(parent)
  }
  rest.forEach((child, position) => {
    const node = nodes[position]
    if (node && node === held) {
      // The others move behind it instead. All of them are still wanted, and find their place below.
      while (cursor !== node) {
        const other: ChildNode = cursor!
        cursor = other.nextSibling
        parent.append(other)
      }
    }
    if (node && node === cursor) cursor = cursor.nextSibling
    else parent.insertBefore(node ?? createNode(parent, child), cursor)
    if (node) showIn(node, child)
  })
}

/**
 * Makes the content of `root` match `view`. Elements that are still wanted stay the same, so focus, typed text, text
 * selection and scroll position are kept. Markup from a server is taken over.
 */
export function renderView(root: Element, view: View): void {
  updateElement(root, view)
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
