import { parseSync, visitorKeys } from 'oxc-parser'
import type {
  ArrowFunctionExpression,
  BooleanLiteral,
  Comment,
  Function as OxcFunction,
  Node,
  ParserOptions,
  Program,
  StringLiteral,
} from 'oxc-parser'

export type FunctionNode = OxcFunction | ArrowFunctionExpression

export interface ParsedFile {
  program: Program
  /** Every comment of the file, in order. */
  comments: readonly Comment[]
}

export type ParseOutcome =
  | { ok: true } & ParsedFile
  | { ok: false; offset: number; message: string }

function inferLang(path: string): ParserOptions['lang'] {
  // `<T>value` assertions are only valid in plain .ts files, where JSX is not.
  if (/\.[cm]?ts$/.test(path)) return 'ts'
  if (/\.[cm]?tsx$/.test(path)) return 'tsx'
  return 'jsx'
}

/** `preserveParens: false` leaves out the nodes for parentheses, so `(value)` reads the same as `value`. */
export function parseSource(path: string, source: string, { preserveParens = true } = {}): ParseOutcome {
  let result = parseSync(path, source, {
    lang: inferLang(path),
    sourceType: 'module',
    preserveParens,
  })
  if (result.errors.length > 0) {
    let first = result.errors[0]!
    let offset = first.labels[0]?.start ?? 0
    return { ok: false, offset, message: `This file could not be parsed: ${first.message}` }
  }
  return { ok: true, program: result.program, comments: result.comments }
}

/** Visits every node. Return `false` from the visitor to skip a node's children. */
export function walk(node: Node, visit: (node: Node, parent: Node | undefined) => boolean | void, parent?: Node): void {
  if (visit(node, parent) === false) return
  let keys = visitorKeys[node.type]
  if (!keys) return
  let record = node as unknown as Record<string, unknown>
  for (let key of keys) {
    let value = record[key]
    if (Array.isArray(value)) {
      for (let item of value) {
        if (isNode(item)) walk(item, visit, node)
      }
    } else if (isNode(value)) {
      walk(value, visit, node)
    }
  }
}

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
}

export function isFunction(node: Node): node is FunctionNode {
  return node.type === 'FunctionDeclaration'
    || node.type === 'FunctionExpression'
    || node.type === 'ArrowFunctionExpression'
}

export function isStringLiteral(node: Node | null | undefined): node is StringLiteral {
  return node?.type === 'Literal' && typeof node.value === 'string'
}

export function isBooleanLiteral(node: Node | null | undefined): node is BooleanLiteral {
  return node?.type === 'Literal' && typeof node.value === 'boolean'
}

export interface ImportedNames {
  /** Local names bound to the requested export. */
  names: Set<string>
  /** Local names of `import * as name`. */
  namespaces: Set<string>
}

export function importsOf(program: Program, from: RegExp, exportName: string): ImportedNames {
  let names = new Set<string>()
  let namespaces = new Set<string>()
  for (let statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || !from.test(statement.source.value)) continue
    for (let specifier of statement.specifiers) {
      if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name)
      if (specifier.type !== 'ImportSpecifier') continue
      let imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
      if (imported === exportName) names.add(specifier.local.name)
    }
  }
  return { names, namespaces }
}

/** Every declaration of the name other than an import, at any depth. */
export function declarationsOf(program: Program, name: string): Node[] {
  let declarations: Node[] = []
  let bind = (pattern: Node | null | undefined, owner: Node): void => {
    if (!pattern) return
    switch (pattern.type) {
      case 'Identifier':
        if (pattern.name === name) declarations.push(owner)
        break
      case 'ObjectPattern':
        for (let property of pattern.properties) bind(property.type === 'RestElement' ? property : property.value, owner)
        break
      case 'ArrayPattern':
        for (let element of pattern.elements) bind(element, owner)
        break
      case 'AssignmentPattern':
        bind(pattern.left, owner)
        break
      case 'RestElement':
        bind(pattern.argument, owner)
        break
      case 'TSParameterProperty':
        bind(pattern.parameter, owner)
        break
    }
  }
  walk(program, (node) => {
    if (node.type === 'VariableDeclarator') bind(node.id, node)
    if (node.type === 'CatchClause') bind(node.param, node)
    if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') bind(node.id, node)
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') bind(node.id, node)
    if (isFunction(node)) for (let param of node.params) bind(param, param)
  })
  return declarations
}

/** Reports whether anything other than an import declares the name, at any depth. */
export function isRedeclared(program: Program, name: string): boolean {
  return declarationsOf(program, name).length > 0
}
