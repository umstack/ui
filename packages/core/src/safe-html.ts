import { decodeHtmlEntities } from './text-editor-html.js'

const ELEMENTS = new Set([
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
  'strong', 'em', 'u', 's', 'del', 'a', 'label', 'input',
])
const EMPTY_ELEMENTS = new Set(['br', 'hr', 'input'])
const ATTRIBUTES = new Set(['href', 'rel', 'start', 'class', 'type', 'disabled', 'checked', 'data-task', 'data-language'])

/**
 * Replaces the content of an element with HTML that this package rendered: well-formed, escaped, and with checked addresses.
 * It creates the nodes itself, because Trusted Types refuse `innerHTML`. It is not a sanitizer for foreign HTML.
 */
export function writeSafeHtml(target: Element, html: string): void {
  const content = document.createDocumentFragment()
  const open: (DocumentFragment | Element)[] = [content]
  for (const [, close, name, attributes, text] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/g)) {
    const parent = open[open.length - 1]!
    if (text !== undefined) {
      parent.append(decodeHtmlEntities(text))
    } else if (ELEMENTS.has(name!)) {
      if (close) {
        open.pop()
        continue
      }
      const element = document.createElement(name!)
      for (const [, key, value] of attributes!.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)) {
        if (ATTRIBUTES.has(key!)) element.setAttribute(key!, decodeHtmlEntities(value ?? ''))
      }
      parent.append(element)
      if (!EMPTY_ELEMENTS.has(name!)) open.push(element)
    }
  }
  target.replaceChildren(content)
}
