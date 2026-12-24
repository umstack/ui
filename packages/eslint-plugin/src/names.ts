import type { SourceCode } from 'eslint'
import type { JSXElement } from 'estree-jsx'
import {
  elementContent,
  elementKind,
  findAttribute,
  hasSpread,
  isKnownOn,
  mayHaveText,
  readProp,
  type Content,
  type ElementKind,
} from './jsx.js'

const ariaNames = ['aria-label', 'aria-labelledby', 'title']
const iconNameProps = ['label', 'alt', 'titleAccess', 'children']
// These elements contribute a value or their own name instead of plain text.
const selfNamingTags = new Set([
  'input', 'select', 'textarea', 'iframe', 'object', 'embed', 'video', 'audio', 'meter', 'progress', 'output', 'slot',
])

export function hasExplicitName(element: JSXElement): boolean {
  return ariaNames.some(name => mayHaveText(readProp(element, name)))
}

function isUnnamedIcon(kind: ElementKind & { type: 'foreign' }, element: JSXElement, iconOnly: boolean): boolean {
  if (kind.source === undefined || element.children.length > 0) return false
  if (iconNameProps.some(name => findAttribute(element, name))) return false
  const isPackage = !/^[.~#]|^@\//.test(kind.source)
  if (isPackage && /icon|lucide|phosphor/i.test(kind.source)) return true
  // An application's own icon may carry a title, so trust the author's `iconOnly` before reporting it.
  return iconOnly && /^Icon|Icon$/.test(kind.name)
}

/** Whether any of the content could give a control its accessible name. Unknown content counts as a name. */
export function mayProvideName(content: Content[], sourceCode: SourceCode, iconOnly = false): boolean {
  return content.some(item => {
    if (item.type !== 'element') return true
    const element = item.node
    if (hasSpread(element)) return true
    const hidden = readProp(element, 'aria-hidden')
    if (isKnownOn(hidden) || isKnownOn(readProp(element, 'hidden'))) return false
    if (hasExplicitName(element)) return true
    const kind = elementKind(sourceCode, element)
    if (kind.type === 'foreign') return !isUnnamedIcon(kind, element, iconOnly)
    if (kind.type === 'umstack') return true
    if (kind.type === 'native') {
      if (kind.name === 'img') return mayHaveText(readProp(element, 'alt'))
      if (selfNamingTags.has(kind.name)) return true
    }
    return mayProvideName(elementContent(element, sourceCode), sourceCode, iconOnly)
  })
}
