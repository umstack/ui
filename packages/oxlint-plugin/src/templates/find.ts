import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, extname, resolve } from 'node:path'
import type { ESTree, SourceCode } from '@oxlint/plugins'
import { readAngularTemplate, type AngularCompiler } from './angular.js'
import { readImports, type ImportedName } from './kinds.js'
import { readSvelteTemplate, type SvelteCompiler } from './svelte.js'
import type { TemplateNode } from './tree.js'
import { readVueTemplate, type VueCompiler } from './vue.js'

export interface Template {
  root: TemplateNode
  /** The text that the ranges of the tree count in. */
  text: string
  imports: ReadonlyMap<string, ImportedName>
  /** Where the template starts in the script, when it is written there. */
  offset: number | undefined
  /** What to mark in the script when the template is somewhere else. */
  anchor: ESTree.Node
  /** The name of the other file that holds the template. */
  file: string | undefined
}

/** The rules run one after another on the same file, so its templates are read once. */
const known = new WeakMap<ESTree.Program, Template[]>()

/** Loads a compiler from the application, so the syntax matches its version. */
function loadCompiler<T>(name: string, filename: string): T | undefined {
  // Node has no way to ask for a module without throwing. Without the compiler, templates are not checked.
  try {
    return createRequire(filename)(name) as T
  } catch {
    return undefined
  }
}

function readText(path: string): string | undefined {
  // The file can be gone or not saved yet.
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return undefined
  }
}

/** The compilers throw for code that is not finished yet. Oxlint or the framework reports such code. */
function parsed(read: () => TemplateNode | undefined): TemplateNode | undefined {
  try {
    return read()
  } catch {
    return undefined
  }
}

function singleFile(filename: string, sourceCode: SourceCode): Template[] {
  const text = readText(filename)
  if (text === undefined) return []
  const program = sourceCode.ast
  const imports = readImports(program)
  let root: TemplateNode | undefined
  if (extname(filename) === '.vue') {
    const compiler = loadCompiler<VueCompiler>('vue/compiler-sfc', filename)
    if (compiler !== undefined) root = parsed(() => readVueTemplate(compiler, text, sourceCode.text, imports))
  } else {
    const compiler = loadCompiler<SvelteCompiler>('svelte/compiler', filename)
    if (compiler !== undefined) root = parsed(() => readSvelteTemplate(compiler, text, sourceCode.text, imports))
  }
  return root === undefined ? [] : [{ root, text, imports, offset: undefined, anchor: program.body[0] ?? program, file: undefined }]
}

/** The object in `@Component({ … })`. */
function componentOptions(statement: ESTree.Node): ESTree.ObjectExpression | undefined {
  const declaration = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration' ? statement.declaration : statement
  if (declaration === null || declaration.type !== 'ClassDeclaration') return undefined
  for (const { expression } of declaration.decorators) {
    if (expression.type !== 'CallExpression' || expression.callee.type !== 'Identifier' || expression.callee.name !== 'Component') continue
    const [options] = expression.arguments
    if (options !== undefined && options.type === 'ObjectExpression') return options
  }
  return undefined
}

function angularTemplates(filename: string, sourceCode: SourceCode): Template[] {
  const imports = readImports(sourceCode.ast)
  const component = imports.get('Component')
  if (component === undefined || component.source !== '@angular/core') return []
  const compiler = loadCompiler<AngularCompiler>('@angular/compiler', filename)
  if (compiler === undefined) return []

  return sourceCode.ast.body.flatMap((statement): Template[] => {
    const options = componentOptions(statement)
    if (options === undefined) return []
    return options.properties.flatMap((property): Template[] => {
      if (property.type !== 'Property' || property.computed || property.key.type !== 'Identifier') return []
      const { value } = property
      const isText = (value.type === 'Literal' && typeof value.value === 'string') || (value.type === 'TemplateLiteral' && value.expressions.length === 0)
      if (!isText) return []
      const code = sourceCode.getText(value).slice(1, -1)
      if (property.key.name === 'template') {
        const root = parsed(() => readAngularTemplate(compiler, code, imports))
        return root === undefined ? [] : [{ root, text: code, imports, offset: value.range[0] + 1, anchor: value, file: undefined }]
      }
      if (property.key.name !== 'templateUrl') return []
      const path = resolve(dirname(filename), code)
      const text = readText(path)
      const root = text === undefined ? undefined : parsed(() => readAngularTemplate(compiler, text, imports))
      return root === undefined || text === undefined ? [] : [{ root, text, imports, offset: undefined, anchor: value, file: basename(path) }]
    })
  })
}

export function findTemplates(filename: string, sourceCode: SourceCode): Template[] {
  const found = known.get(sourceCode.ast)
  if (found !== undefined) return found
  const extension = extname(filename)
  let templates: Template[] = []
  if (extension === '.vue' || extension === '.svelte') templates = singleFile(filename, sourceCode)
  else if (extension === '.ts' && sourceCode.text.includes('@angular/core')) templates = angularTemplates(filename, sourceCode)
  known.set(sourceCode.ast, templates)
  return templates
}
