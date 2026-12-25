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
