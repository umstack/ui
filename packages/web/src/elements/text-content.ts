/**
 * Makes the root of an element that shows text. A page, for example one from a server, can have the text inside the
 * element, where it is there before scripts run. That text moves to `attribute`, unless the attribute is set already.
 * A clone brings the root, which is used again.
 */
export function takeContent(host: HTMLElement, attribute: string, tag: string, className: string): HTMLElement {
  const existing = [...host.children].find(child => child.localName === tag && child.classList.contains(className))
  if (existing) return existing as HTMLElement
  if (!host.hasAttribute(attribute) && host.textContent?.trim()) host.setAttribute(attribute, withoutIndent(host.textContent))
  const root = document.createElement(tag)
  root.className = className
  host.replaceChildren(root)
  return root
}

/** The text starts on its own line in most pages, and has the indent of the page around it. */
function withoutIndent(text: string): string {
  const lines = text.replace(/^[ \t]*\r?\n/, '').replace(/\n[ \t]*$/, '').split('\n')
  const indents = lines.filter(line => line.trim()).map(line => /^[ \t]*/.exec(line)![0].length)
  const indent = indents.reduce((least, next) => Math.min(least, next), Infinity)
  return lines.map(line => line.slice(indent)).join('\n')
}
