import { parse } from '@babel/parser'
import type { ParserPlugin } from '@babel/parser'
import type { File, Function as FunctionNode, Node } from '@babel/types'

/** A parsed node always carries offsets; the published Babel types leave them optional. */
export type Located<T extends Node = Node> = T & { start: number; end: number }

export type ParseOutcome =
  | { ok: true; file: File }
  | { ok: false; offset: number; message: string }

export function parseSource(path: string, source: string): ParseOutcome {
  let plugins: ParserPlugin[] = ['decorators']
  // `<T>value` assertions are only valid in plain .ts files, where JSX is not.
  if (!/\.[cm]?ts$/.test(path)) plugins.push('jsx')
  if (/\.[cm]?tsx?$/.test(path)) plugins.push('typescript')
  try {
    return { ok: true, file: parse(source, { sourceType: 'module', plugins }) }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    let offset = 'pos' in error && typeof error.pos === 'number' ? error.pos : 0
    return { ok: false, offset, message: `This file could not be parsed: ${error.message}` }
  }
}

export function located<T extends Node>(node: T): Located<T> {
  return node as Located<T>
}

const SKIPPED_KEYS = new Set(['loc', 'extra', 'leadingComments', 'innerComments', 'trailingComments', 'comments', 'tokens', 'errors'])

export function childrenOf(node: Node): Node[] {
  let children: Node[] = []
  for (let [key, value] of Object.entries(node)) {
    if (SKIPPED_KEYS.has(key)) continue
    for (let item of Array.isArray(value) ? value : [value]) {
      if (isNode(item)) children.push(item)
    }
  }
  return children
}

/** Visits every node. Return `false` from the visitor to skip a node's children. */
export function walk(node: Node, visit: (node: Node, parent: Node | undefined) => boolean | void, parent?: Node): void {
  if (visit(node, parent) === false) return
  for (let child of childrenOf(node)) walk(child, visit, node)
}

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
}

export function isFunction(node: Node): node is FunctionNode {
  return node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression'
    || node.type === 'ArrowFunctionExpression' || node.type === 'ObjectMethod'
    || node.type === 'ClassMethod' || node.type === 'ClassPrivateMethod'
}

export interface ImportedNames {
  /** Local names bound to the requested export. */
  names: Set<string>
  /** Local names of `import * as name`. */
  namespaces: Set<string>
}

export function importsOf(file: File, from: RegExp, exportName: string): ImportedNames {
  let names = new Set<string>()
  let namespaces = new Set<string>()
  for (let statement of file.program.body) {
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
export function declarationsOf(file: File, name: string): Node[] {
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
    }
  }
  walk(file, (node) => {
    if (node.type === 'VariableDeclarator') bind(node.id, node)
    if (node.type === 'CatchClause') bind(node.param, node)
    if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') bind(node.id, node)
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') bind(node.id, node)
    if (isFunction(node)) for (let param of node.params) bind(param, param)
  })
  return declarations
}

/** Reports whether anything other than an import declares the name, at any depth. */
export function isRedeclared(file: File, name: string): boolean {
  return declarationsOf(file, name).length > 0
}
