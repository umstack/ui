/**
 * Text that a page, for example one from a server, has inside an element instead of in an attribute. It is there before
 * scripts run. The element that replaces it is found again when the page or a clone already has it.
 */
export function takeContent(host: HTMLElement, tag: string, className: string): { root: HTMLElement; text: string | undefined } {
  const existing = [...host.children].find(child => child.localName === tag && child.classList.contains(className))
  if (existing) return { root: existing as HTMLElement, text: undefined }
  const text = host.textContent?.trim() ? withoutIndent(host.textContent) : undefined
  const root = document.createElement(tag)
  root.className = className
  host.replaceChildren(root)
  return { root, text }
}

/** The text starts on its own line in most pages, and has the indent of the page around it. */
function withoutIndent(text: string): string {
  const lines = text.replace(/^[ \t]*\r?\n/, '').replace(/\n[ \t]*$/, '').split('\n')
  const indents = lines.filter(line => line.trim()).map(line => /^[ \t]*/.exec(line)![0].length)
  const indent = indents.reduce((least, next) => Math.min(least, next), Infinity)
  return lines.map(line => line.slice(indent)).join('\n')
}
