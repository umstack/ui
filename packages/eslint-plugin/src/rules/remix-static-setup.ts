import type { Rule, Scope } from 'eslint'
import type { Node } from 'estree'
import type { JSXAttribute } from 'estree-jsx'
import { attributeName, elementKind, findAttribute, parentOf } from '../jsx.js'

const functionTypes = new Set(['ArrowFunctionExpression', 'FunctionDeclaration', 'FunctionExpression'])

function contains(outer: Node, inner: Node): boolean {
  return outer.range![0] <= inner.range![0] && inner.range![1] <= outer.range![1]
}

/** Whether the statement runs in a function that also renders the element, not in one of its event handlers. */
function sharesFunction(statement: Node, element: Node): boolean {
  let owner = parentOf(statement)
  while (owner && !functionTypes.has(owner.type)) owner = parentOf(owner)
  return owner === undefined || contains(owner, element)
}

function functionScope(scope: Scope.Scope): Scope.Scope {
  return scope.variableScope
}

export const remixStaticSetup: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow changing state in the `setup` prop of Remix components', recommended: true },
    schema: [],
    messages: {
      changing:
        '`setup` is read once, when the component mounts, so later changes to `{{name}}` have no effect. Pass the value as a regular prop if {{component}} accepts it, or add a `key` that changes with it.',
    },
  },
  create(context) {
    const { sourceCode } = context

    /** State that an event handler or task reassigns before it asks for another render. */
    function changesAfterMount(variable: Scope.Variable): boolean {
      return variable.references.some(reference => {
        if (!reference.isWrite() || reference.init) return false
        let writer: Node | undefined
        for (let scope: Scope.Scope | null = functionScope(reference.from); scope && scope !== functionScope(variable.scope); scope = scope.upper && functionScope(scope.upper)) {
          writer = scope.block
        }
        return writer !== undefined && /\.update\(/.test(sourceCode.getText(writer))
      })
    }

    /** The author may render the element only once the value has settled, as in `if (!user) return <Loading />`. */
    function isGuarded(variable: Scope.Variable, element: Node): boolean {
      return variable.references.some(({ identifier }) => {
        for (let node: Node = identifier, parent = parentOf(node); parent; node = parent, parent = parentOf(node)) {
          if (functionTypes.has(parent.type)) return false
          if (parent.type === 'IfStatement' || parent.type === 'SwitchStatement') {
            const test = parent.type === 'IfStatement' ? parent.test : parent.discriminant
            return node === test && identifier.range![0] < element.range![0] && sharesFunction(parent, element)
          }
          if (parent.type === 'ConditionalExpression' && node === parent.test) return contains(parent, element)
          if (parent.type === 'LogicalExpression' && node === parent.left) {
            if (contains(parent.right, element)) return true
          }
        }
        return false
      })
    }

    function referencesIn(attribute: JSXAttribute): Scope.Reference[] {
      const found: Scope.Reference[] = []
      const container = functionScope(sourceCode.getScope(attribute))
      const visit = (scope: Scope.Scope) => {
        for (const reference of scope.references) {
          if (contains(attribute, reference.identifier)) found.push(reference)
        }
        // A callback inside `setup` reads the current value each time it runs.
        for (const child of scope.childScopes) if (functionScope(child) === container) visit(child)
      }
      visit(container)
      return found
    }

    function hasKey(attribute: JSXAttribute): boolean {
      return sourceCode.getAncestors(attribute).some(ancestor =>
        ancestor.type === 'JSXElement' && findAttribute(ancestor, 'key') !== undefined)
    }

    return {
      JSXAttribute(node: JSXAttribute) {
        if (attributeName(node) !== 'setup') return
        const opening = parentOf(node)
        const element = opening && parentOf(opening)
        if (element?.type !== 'JSXElement') return
        const kind = elementKind(sourceCode, element)
        if (kind.type !== 'umstack' || kind.framework !== 'remix' || hasKey(node)) return

        const reported = new Set<Scope.Variable>()
        for (const { identifier, resolved } of referencesIn(node)) {
          if (!resolved || reported.has(resolved)) continue
          if (!changesAfterMount(resolved) || isGuarded(resolved, element)) continue
          reported.add(resolved)
          context.report({ node: identifier, messageId: 'changing', data: { name: resolved.name, component: kind.name } })
        }
      },
    }
  },
}
