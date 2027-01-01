import type { Context, Diagnostic, ESTree, Rule, SourceCode, VisitorWithHooks } from '@oxlint/plugins'
import { angularTags, webTags } from '../catalog.js'
import { elementKind } from '../jsx.js'
import { findTemplates, type Template } from './find.js'
import type { TemplateNode } from './tree.js'

type Handler = (node: ESTree.Node) => void

/** Calls the handlers of a rule for the elements and attributes of a template. */
function visit(node: TemplateNode, visitor: Record<string, Handler | undefined>): void {
  const call = (name: string, target: TemplateNode): void => {
    const handler = visitor[name]
    if (handler !== undefined) handler(target as unknown as ESTree.Node)
  }
  if (node.type === 'JSXElement') {
    call('JSXElement', node)
    for (const attribute of (node.openingElement as TemplateNode).attributes as TemplateNode[]) {
      if (attribute.type === 'JSXAttribute') call('JSXAttribute', attribute)
    }
  }
  if (Array.isArray(node.children)) for (const child of node.children as TemplateNode[]) visit(child, visitor)
  if (node.type === 'JSXElement') call('JSXElement:exit', node)
}

const invert = (tags: ReadonlyMap<string, string>): Map<string, string> => new Map(Array.from(tags, ([tag, name]) => [name, tag]))
const tagsByName = { angular: invert(angularTags), web: invert(webTags) }

/** Angular templates and `um-*` elements are written as tags, so the message names the tag. */
function withTags(message: string, framework: string): string {
  if (framework !== 'angular' && framework !== 'web') return message
  const tags = tagsByName[framework]
  return message.replace(/`?\b([A-Z]\w+)\b`?/g, (word, name: string) => {
    const tag = tags.get(name)
    return tag === undefined ? word : `\`<${tag}>\``
  })
}

function ownerOf(node: TemplateNode): TemplateNode {
  let owner = node
  while (owner.type !== 'JSXElement' && owner.parent !== undefined) owner = owner.parent
  return owner
}

function report(context: Context, rule: Rule, template: Template, sourceCode: SourceCode, diagnostic: Diagnostic): void {
  const { messageId, data = {} } = diagnostic
  if (diagnostic.node === undefined || diagnostic.node === null || messageId === undefined || messageId === null) return
  const node = diagnostic.node as unknown as TemplateNode
  const messages = rule.meta === undefined ? undefined : rule.meta.messages
  const pattern = messages === undefined ? messageId : messages[messageId] ?? messageId
  const owner = ownerOf(node)
  const kind = owner.type === 'JSXElement' ? elementKind(sourceCode, owner as unknown as ESTree.JSXElement) : undefined
  const filled = pattern.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => String((data as Record<string, unknown>)[name]))
  const message = kind !== undefined && kind.type === 'umstack' ? withTags(filled, kind.framework) : filled
  const [start, end] = node.range

  // The suggestions write JSX, so a template gets only the explanation.
  if (template.offset !== undefined) {
    const { offset } = template
    context.report({ message, loc: { start: context.sourceCode.getLocFromIndex(offset + start), end: context.sourceCode.getLocFromIndex(offset + end) } })
    return
  }
  // Oxlint shows places of the script only, so the message says where the element is.
  const line = template.text.slice(0, start).split('\n').length
  const place = template.file === undefined ? `line ${line}` : `${template.file}, line ${line}`
  const binding = kind !== undefined && kind.type === 'umstack' && template.file === undefined
    ? [...template.imports.values()].find(({ source, imported }) => imported === kind.name && source.startsWith('@umstack/'))
    : undefined
  context.report({ message: `${message} (Template: ${place}.)`, node: binding === undefined ? template.anchor : binding.node })
}

/** Lets a rule for JSX also check Vue, Svelte and Angular templates. */
export function withTemplates(rule: Rule): Rule {
  if (rule.create === undefined) return rule
  const { create } = rule
  return {
    ...rule,
    create(context) {
      const visitor: VisitorWithHooks = create(context)
      const templates = findTemplates(context.filename, context.sourceCode)
      if (templates.length === 0) return visitor
      return {
        ...visitor,
        'Program:exit'() {
          for (const template of templates) {
            const getText = (node?: ESTree.Node | null): string => node === undefined || node === null ? template.text : template.text.slice(...node.range)
            const sourceCode = { getText } as SourceCode
            const own = {
              filename: context.filename,
              sourceCode,
              report: (diagnostic: Diagnostic) => report(context, rule, template, sourceCode, diagnostic),
            } as unknown as Context
            visit(template.root, create(own) as Record<string, Handler | undefined>)
          }
        },
      }
    },
  }
}
