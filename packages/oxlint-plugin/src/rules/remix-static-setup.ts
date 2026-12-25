import type { ESTree, Reference, Rule, Scope, Variable } from '@oxlint/plugins'
import { ancestorsOf, attributeName, elementKind, findAttribute, parentOf } from '../jsx.js'

const functionTypes = new Set(['ArrowFunctionExpression', 'FunctionDeclaration', 'FunctionExpression'])

function contains(outer: ESTree.Node, inner: ESTree.Node): boolean {
  return outer.start <= inner.start && inner.end <= outer.end
}

/** Whether the statement runs in a function that also renders the element, not in one of its event handlers. */
function sharesFunction(statement: ESTree.Node, element: ESTree.Node): boolean {
  let owner = parentOf(statement)
  while (owner && !functionTypes.has(owner.type)) owner = parentOf(owner)
  return owner === undefined || contains(owner, element)
}

function functionScope(scope: Scope): Scope {
  return scope.variableScope
}

export const remixStaticSetup: Rule = {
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
    function changesAfterMount(variable: Variable): boolean {
      return variable.references.some(reference => {
        if (!reference.isWrite() || reference.init) return false
        let writer: ESTree.Node | undefined
        for (let scope: Scope | null = functionScope(reference.from); scope && scope !== functionScope(variable.scope); scope = scope.upper && functionScope(scope.upper)) {
          writer = scope.block
        }
        return writer !== undefined && /\.update\(/.test(sourceCode.getText(writer))
      })
    }

    /** The author may render the element only once the value has settled, as in `if (!user) return <Loading />`. */
    function isGuarded(variable: Variable, element: ESTree.Node): boolean {
      return variable.references.some(({ identifier }) => {
        for (let node: ESTree.Node = identifier, parent = parentOf(node); parent; node = parent, parent = parentOf(node)) {
          if (functionTypes.has(parent.type)) return false
          if (parent.type === 'IfStatement' || parent.type === 'SwitchStatement') {
            const test = parent.type === 'IfStatement' ? parent.test : parent.discriminant
            return node === test && identifier.start < element.start && sharesFunction(parent, element)
          }
          if (parent.type === 'ConditionalExpression' && node === parent.test) return contains(parent, element)
          if (parent.type === 'LogicalExpression' && node === parent.left) {
            if (contains(parent.right, element)) return true
          }
        }
        return false
      })
    }

    function referencesIn(attribute: ESTree.JSXAttribute): Reference[] {
      const found: Reference[] = []
      const container = functionScope(sourceCode.getScope(attribute))
      const visit = (scope: Scope) => {
        for (const reference of scope.references) {
          if (contains(attribute, reference.identifier)) found.push(reference)
        }
        // A callback inside `setup` reads the current value each time it runs.
        for (const child of scope.childScopes) if (functionScope(child) === container) visit(child)
      }
      visit(container)
      return found
    }

    function hasKey(attribute: ESTree.JSXAttribute): boolean {
      return ancestorsOf(attribute).some(ancestor =>
        ancestor.type === 'JSXElement' && findAttribute(ancestor, 'key') !== undefined)
    }

    return {
      JSXAttribute(node: ESTree.JSXAttribute) {
        if (attributeName(node) !== 'setup') return
        const opening = parentOf(node)
        const element = opening && parentOf(opening)
        if (element?.type !== 'JSXElement') return
        const kind = elementKind(sourceCode, element)
        if (kind.type !== 'umstack' || kind.framework !== 'remix' || hasKey(node)) return

        const reported = new Set<Variable>()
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
