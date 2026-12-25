/**
 * A small description of elements that is written as HTML on the server and applied to live elements in the
 * browser. Controllers that own the inside of an element use it, so every adapter shows the same markup.
 */
export class ViewNode {
  /** Identity among its siblings. A node with the same key keeps its element, and with it focus and scroll. */
  key: string | undefined
  readonly attrs: Record<string, string> = {}
  readonly children: (ViewNode | string)[] = []
  /** The chosen option of a `select`. */
  value: string | undefined

  constructor(readonly tag: string) {}
}

export type ViewChild = ViewNode | string | false | null | undefined
type AttributeValue = string | number | boolean | null | undefined

const SVG_NS = 'http://www.w3.org/2000/svg'

/** `true` writes an empty attribute; `false`, `null` and `undefined` leave it out. Text next to text is joined. */
export function h(tag: string, attrs: Record<string, AttributeValue> = {}, ...children: (ViewChild | readonly ViewChild[])[]): ViewNode {
  const node = new ViewNode(tag)
  for (const name in attrs) {
    const value = attrs[name]
    if (value === undefined || value === null || value === false) continue
    if (name === 'key') node.key = String(value)
    else if (name === 'value' && tag === 'select') node.value = String(value)
    else node.attrs[name] = value === true ? '' : String(value)
  }
  const add = (child: ViewChild) => {
    if (child === undefined || child === null || child === false || child === '') return
    if (child instanceof ViewNode) { node.children.push(child); return }
    // The owner's data can be JSON of any shape. Only a node made here is markup, and everything else is text.
    const text = String(child)
    const last = node.children.length - 1
    if (typeof node.children[last] === 'string') node.children[last] += text
    else node.children.push(text)
  }
  for (const child of children) {
    if (Array.isArray(child)) for (const inner of child as readonly ViewChild[]) add(inner)
    else add(child as ViewChild)
  }
  return node
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, character => entities[character]!)

/** The HTML of the nodes. Every text and attribute is escaped. */
export function viewHtml(nodes: readonly (ViewNode | string)[], selected?: string): string {
  let html = ''
  for (const node of nodes) {
    if (typeof node === 'string') { html += escapeHtml(node); continue }
    html += `<${node.tag}`
    for (const name in node.attrs) html += ` ${name}="${escapeHtml(node.attrs[name]!)}"`
    if (selected !== undefined && node.tag === 'option' && node.attrs.value === selected) html += ' selected=""'
    html += `>${viewHtml(node.children, node.value)}</${node.tag}>`
  }
  return html
}

/** Applies nodes to an element. The first call takes over the elements that the server sent. */
export class ViewRenderer {
  private readonly nodes = new WeakMap<Node, ViewNode>()

  render(parent: Element, next: readonly (ViewNode | string)[]): void {
    const existing = [...parent.childNodes]
    const wanted = new Set<string>()
    for (const child of next) if (typeof child !== 'string' && child.key !== undefined) wanted.add(child.key)
    const keyed = new Map<string, Element>()
    for (const node of existing) {
      const key = this.nodes.get(node)?.key
      if (key === undefined) continue
      // Removed first, so the nodes that stay do not have to move. Moving an element drops its focus.
      if (wanted.has(key)) keyed.set(key, node as Element)
      else node.remove()
    }

    let cursor = this.skip(parent.firstChild)
    for (const child of next) {
      let node: Node
      if (typeof child === 'string') {
        if (cursor?.nodeType === Node.TEXT_NODE) {
          node = cursor
          if ((node as Text).data !== child) (node as Text).data = child
        } else node = document.createTextNode(child)
      } else {
        let element = child.key === undefined ? undefined : keyed.get(child.key)
        if (!element && cursor?.nodeType === Node.ELEMENT_NODE) {
          const known = this.nodes.get(cursor)
          if (known ? known.key === undefined && child.key === undefined : true) element = cursor as Element
        }
        if (element?.localName !== child.tag) element = undefined
        element ??= child.tag === 'svg' || parent.namespaceURI === SVG_NS
          ? document.createElementNS(SVG_NS, child.tag)
          : document.createElement(child.tag)
        this.update(element, child)
        node = element
      }
      if (node === cursor) cursor = this.skip(cursor.nextSibling)
      else parent.insertBefore(node, cursor)
    }
    while (cursor) {
      const after = this.skip(cursor.nextSibling)
      ;(cursor as ChildNode).remove()
      cursor = after
    }
  }

  /** Change one attribute without a new render. The next render knows about it. */
  setAttribute(element: Element, name: string, value: string): void {
    element.setAttribute(name, value)
    const node = this.nodes.get(element)
    if (node) node.attrs[name] = value
  }

  /** Frameworks mark places with comments. They stay where they are. */
  private skip(node: Node | null): Node | null {
    while (node?.nodeType === Node.COMMENT_NODE) node = node.nextSibling
    return node
  }

  private update(element: Element, next: ViewNode): void {
    const previous = this.nodes.get(element)
    const attrs = previous?.attrs ?? Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]))
    for (const name in attrs) if (!(name in next.attrs)) element.removeAttribute(name)
    for (const name in next.attrs) {
      const value = next.attrs[name]!
      if (name === 'style') {
        // A content security policy may ignore the style attribute of server HTML, but not this.
        if (!previous || attrs[name] !== value) (element as HTMLElement).style.cssText = value
      } else if (attrs[name] !== value) element.setAttribute(name, value)
    }
    this.nodes.set(element, next)
    const [text] = next.children
    if (!(previous?.children.length === 1 && next.children.length === 1 && typeof text === 'string' && previous.children[0] === text)
      && !(previous && !previous.children.length && !next.children.length)) this.render(element, next.children)
    if (next.value !== undefined && (element as HTMLSelectElement).value !== next.value) (element as HTMLSelectElement).value = next.value
  }
}
