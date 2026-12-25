import type { JSXElement, Node } from '@babel/types'
import type { Edit } from '../edits'
import { isFunction, located } from '../syntax'
import { findAttribute, ignoresArguments, isStaticText, valueOf } from './convert'
import type { ElementContext, PropOutcome, PropRule } from './convert'

const unchanged: PropOutcome = { edits: [] }

/** The prop has the same name, values and meaning in umstack. */
export const same: PropRule = () => unchanged

/** Only the name differs. */
export const rename = (to: string): PropRule => attribute => {
  const { start, end } = located(attribute.name)
  return { edits: [{ start, end, text: to }] }
}

/** umstack accepts fewer values, so the value must be readable here. */
export const oneOf = (...values: string[]): PropRule => attribute => {
  const value = valueOf(attribute)
  if (value?.type === 'StringLiteral' && values.includes(value.value)) return unchanged
  return { refuse: `umstack knows these values: ${values.join(', ')}. This one is different or cannot be read here.` }
}

/** The library accepts any content here, umstack only text. */
export const text: PropRule = attribute => isStaticText(valueOf(attribute))
  ? unchanged
  : { refuse: `umstack needs plain text in \`${String(attribute.name.name)}\`, and this value may be something else.` }

/** The library also accepts a function here. */
export const notFunction: PropRule = attribute => {
  const value = valueOf(attribute)
  return value && isFunction(value) ? { refuse: 'umstack does not take a function here.' } : unchanged
}

/** React Aria sends the class name as a string or as a function of the state. A variable could be either. */
export const className: PropRule = attribute => {
  const value = valueOf(attribute)
  return value && !isFunction(value) && value.type !== 'Identifier' && value.type !== 'MemberExpression'
    ? unchanged
    : { refuse: 'umstack needs a string in `className`. Style states with the `data-*` attributes.' }
}

/** A press handler becomes a click handler only when it ignores the event, because the two events differ. */
export const press: PropRule = (attribute, context) => {
  const value = valueOf(attribute)
  return value && ignoresArguments(value, context)
    ? rename('onClick')(attribute, context)
    : { refuse: 'Its `onPress` may use the press event, and `onClick` gets a mouse event. Use `onPress={() => handler()}` if it does not, then run the codemod again.' }
}

/** A handler that umstack calls without arguments. */
export const callback: PropRule = (attribute, context) => {
  const value = valueOf(attribute)
  return value && ignoresArguments(value, context) ? unchanged : { refuse: `Its \`${String(attribute.name.name)}\` may use an argument that umstack does not send.` }
}

/** The library sends the new state, umstack the change event of the checkbox. */
export const checkedFromEvent: PropRule = attribute => {
  const value = valueOf(attribute)
  if (value?.type !== 'Identifier' || value.name === 'event') {
    return { refuse: 'umstack sends the change event instead of the new state. Use `event.currentTarget.checked`.' }
  }
  const name = located(attribute.name)
  const { start, end } = located(value)
  return {
    edits: [
      { start: name.start, end: name.end, text: 'onChange' },
      { start, end, text: `event => ${value.name}?.(event.currentTarget.checked)` },
    ],
  }
}

export const names = {
  'aria-label': same,
  'aria-labelledby': same,
  'aria-describedby': same,
}

/** Adds props at the end of the opening tag. */
export function addProps(element: JSXElement, props: string): Edit {
  const { attributes, name } = element.openingElement
  const last = attributes.at(-1) ?? name
  const at = located(last).end
  return { start: at, end: at, text: ` ${props}` }
}

/** Removes a prop and the space before it. */
export function removeProp(node: Node, context: ElementContext): Edit {
  const { start, end } = located(node)
  const before = context.source.slice(0, start)
  const space = before.length - before.trimEnd().length
  // After a line comment the line break has to stay.
  const line = before.slice(before.lastIndexOf('\n', start - space - 1) + 1).trimEnd()
  return { start: line.includes('//') ? start : start - space, end, text: '' }
}

/** Turns `isInvalid` into the condition for a text or state that umstack shows only when it is set. */
export function invalidWhen(element: JSXElement, context: ElementContext): { condition: string | true } | undefined {
  const attribute = findAttribute(element.openingElement, 'isInvalid')
  if (!attribute) return undefined
  const value = valueOf(attribute)
  if (!value || (value.type === 'BooleanLiteral' && value.value)) return { condition: true }
  const code = context.slice(value)
  return { condition: value.type === 'Identifier' || value.type === 'MemberExpression' || value.type === 'BooleanLiteral' || value.type === 'CallExpression' || value.type === 'UnaryExpression' ? code : `(${code})` }
}
