import type { JSXAttribute, JSXOpeningElement } from 'oxc-parser'
import type { Migration, MigrationResult } from './index'
import { importsOf, isRedeclared, parseSource, walk } from '../syntax'

const PACKAGE = /^@umstack\/(?:react|solid)(?:\/input)?$/
const CHANGE_HANDLERS = ['onValueChange', 'onChange', 'onInput']
const LOCKED = ['readOnly', 'readonly', 'disabled']

/**
 * Input used to treat `value` as a starting value that the user could edit. Since the native
 * rewrite of 2026-12-24 it is controlled, so an Input without a change handler rejects typing.
 */
export const inputDefaultValue: Migration = {
  name: 'input-default-value',
  changed: '2026-12-24',
  summary: 'Input (React, Solid, Angular): `value` without a change handler becomes `defaultValue`',
  files: /\.(?:[cm]?[jt]sx?|html)$/,
  migrate(path, source) {
    if (source.includes('<um-inp') && (path.endsWith('.html') || source.includes('@umstack/angular'))) {
      return reportAngular(source)
    }
    if (!/@umstack\/(?:react|solid)/.test(source)) return { edits: [], manual: [] }
    return migrateJsx(path, source)
  },
}

function migrateJsx(path: string, source: string): MigrationResult {
  let result: MigrationResult = { edits: [], manual: [] }
  let parsed = parseSource(path, source)
  if (!parsed.ok) {
    result.manual.push(parsed)
    return result
  }

  let { program } = parsed
  let { names, namespaces } = importsOf(program, PACKAGE, 'Input')
  let ambiguous = new Set([...names, ...namespaces].filter((name) => isRedeclared(program, name)))

  walk(program, (node) => {
    if (node.type !== 'JSXOpeningElement') return
    let local = localName(node, names, namespaces)
    if (local === undefined) return

    let value = attribute(node, 'value')
    if (!value || isUndefined(value)) return
    if (CHANGE_HANDLERS.some((name) => attribute(node, name))) return
    if (LOCKED.some((name) => isAlwaysTrue(attribute(node, name)))) return

    let { start, end } = value.name
    if (ambiguous.has(local)) {
      result.manual.push({ offset: start, message: `\`${local}\` is declared more than once in this file; check whether this is the umstack Input. If it is, \`value\` without a change handler now blocks typing.` })
    } else if (node.attributes.some((item) => item.type === 'JSXSpreadAttribute')) {
      result.manual.push({ offset: start, message: 'Input `value` now blocks typing unless a change handler is passed. Check whether the spread props include one; if not, rename `value` to `defaultValue`.' })
    } else if (attribute(node, 'defaultValue')) {
      result.manual.push({ offset: start, message: 'Input has both `value` and `defaultValue`. `value` now wins and blocks typing; remove one of them.' })
    } else if (isLiteral(value)) {
      result.edits.push({ start, end, text: 'defaultValue' })
    } else {
      result.manual.push({ offset: start, message: 'Input `value` now blocks typing unless a change handler is passed. Add `onValueChange`, or use `defaultValue` if this is only the starting value.' })
    }
  })
  return result
}

function localName(element: JSXOpeningElement, names: Set<string>, namespaces: Set<string>): string | undefined {
  let { name } = element
  if (name.type === 'JSXIdentifier') return names.has(name.name) ? name.name : undefined
  if (name.type !== 'JSXMemberExpression' || name.object.type !== 'JSXIdentifier') return undefined
  return name.property.name === 'Input' && namespaces.has(name.object.name) ? name.object.name : undefined
}

function attribute(element: JSXOpeningElement, name: string): JSXAttribute | undefined {
  return element.attributes.find((item): item is JSXAttribute => item.type === 'JSXAttribute' && item.name.type === 'JSXIdentifier' && item.name.name === name)
}

function isLiteral({ value }: JSXAttribute): boolean {
  if (value?.type === 'Literal' && typeof value.value === 'string') return true
  if (value?.type !== 'JSXExpressionContainer') return false
  return (value.expression.type === 'Literal' && typeof value.expression.value === 'string')
    || (value.expression.type === 'TemplateLiteral' && value.expression.expressions.length === 0)
}

function isUndefined({ value }: JSXAttribute): boolean {
  return value?.type === 'JSXExpressionContainer'
    && value.expression.type === 'Identifier' && value.expression.name === 'undefined'
}

function isAlwaysTrue(item: JSXAttribute | undefined): boolean {
  if (!item) return false
  if (!item.value) return true
  return item.value.type === 'JSXExpressionContainer'
    && item.value.expression.type === 'Literal' && item.value.expression.value === true
}

/**
 * Angular templates are only reported. Changing them safely needs the Angular compiler of the
 * application, and this text scan can match a commented-out element.
 */
function reportAngular(source: string): MigrationResult {
  let result: MigrationResult = { edits: [], manual: [] }
  for (let match of source.matchAll(/<um-inp(?=[\s/>])(?:"[^"]*"|'[^']*'|[^'">])*>/g)) {
    let names = new Set([...match[0].replace(/"[^"]*"|'[^']*'/g, '""').matchAll(/[^\s=<>/"]+/g)].map((name) => name[0]))
    if (!names.has('value') && !names.has('[value]')) continue
    if (names.has('(valueChange)') || names.has('readonly') || names.has('disabled')) continue
    result.manual.push({ offset: match.index, message: '`um-inp` `value` now blocks typing unless `(valueChange)` is bound. Use `[(value)]`, or `defaultValue` if this is only the starting value.' })
  }
  return result
}
