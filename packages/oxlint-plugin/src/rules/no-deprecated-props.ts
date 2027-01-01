import type { ESTree, FixFn, Rule, SourceCode } from '@oxlint/plugins'
import { hasTemplateProp } from '../catalog.js'
import { attributeName, elementKind, findAttribute, hasSpread, setupObject, staticValue, unwrap, type Framework } from '../jsx.js'
import { legacyProps, reactDialogAliases } from '../legacy-props.js'

const jsxFrameworks: readonly Framework[] = ['react', 'remix', 'solid']

function findLegacyProp(framework: Framework, component: string, name: string) {
  return legacyProps.find(({ old, current, components, frameworks }) => {
    if (old !== name || !components.includes(component)) return false
    // The table was written for JSX. The other adapters name some props differently, so their own lists decide.
    if (!jsxFrameworks.includes(framework)) return hasTemplateProp(framework, component, current) && !hasTemplateProp(framework, component, old)
    return frameworks === undefined || frameworks.includes(framework)
  })
}

function findAlias(framework: Framework, component: string, name: string) {
  if (framework !== 'react' || !Object.hasOwn(reactDialogAliases, name)) return undefined
  const alias = reactDialogAliases[name as keyof typeof reactDialogAliases]
  return (alias.components as readonly string[]).includes(component) ? alias : undefined
}

/** The code of an expression, in parentheses unless it can stand before `?` or after `!` as it is. */
function operand(expression: ESTree.Node, sourceCode: SourceCode): string {
  const code = sourceCode.getText(expression)
  return ['Identifier', 'MemberExpression', 'CallExpression', 'Literal'].includes(expression.type) ? code : `(${code})`
}

function expressionOf(attribute: ESTree.JSXAttribute): ESTree.Node | undefined {
  return attribute.value?.type === 'JSXExpressionContainer' ? attribute.value.expression : undefined
}

/** The attribute under its current name with the same effect, or `undefined` when that depends on code outside. */
function rewrite(attribute: ESTree.JSXAttribute, old: string, current: string, sourceCode: SourceCode): string | undefined {
  const expression = expressionOf(attribute)
  if (old === 'isInvalid') {
    if (!attribute.value) return 'validationState="invalid"'
    return expression && `validationState={${operand(expression, sourceCode)} ? 'invalid' : undefined}`
  }
  if (old === 'noDismiss') {
    if (!attribute.value) return 'dismissable={false}'
    if (!expression) return undefined
    const value = staticValue(expression)
    return value.known ? `dismissable={${!value.value}}` : `dismissable={!${operand(expression, sourceCode)}}`
  }
  if (old === 'onPress') {
    // The press event and the click event differ, so only a handler without parameters stays the same.
    const handler = expression && unwrap(expression)
    if (handler?.type !== 'ArrowFunctionExpression' && handler?.type !== 'FunctionExpression') return undefined
    if (handler.params.length > 0 || (handler.type === 'FunctionExpression' && sourceCode.getText(handler).includes('arguments'))) return undefined
  }
  return `${current}${attribute.value ? `=${sourceCode.getText(attribute.value)}` : ''}`
}

function setupKey(property: ESTree.ObjectExpression['properties'][number]): string | undefined {
  if (property.type !== 'Property' || property.computed) return undefined
  if (property.key.type === 'Identifier') return property.key.name
  return property.key.type === 'Literal' ? String(property.key.value) : undefined
}

export const noDeprecatedProps: Rule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Find old prop names and offer the current ones', recommended: true },
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    messages: {
      legacy: '`{{component}}` has no `{{old}}`. umstack calls it `{{current}}`.',
      legacySetup: '`{{component}}` has no `{{old}}`. umstack calls it `{{current}}`, and Remix reads it from `setup`.',
      alias: '`{{old}}` is an old name for `{{current}}` on `{{component}}`.',
      replace: 'Replace `{{old}}` with `{{current}}`.',
    },
  },
  create(context) {
    const { sourceCode } = context

    function checkSetup(element: ESTree.JSXElement, component: string): void {
      const setup = setupObject(element)
      const keys = setup?.properties.map(setupKey) ?? []
      setup?.properties.forEach((property, index) => {
        const old = keys[index]
        const legacy = old === undefined ? undefined : findLegacyProp('remix', component, old)
        if (!legacy || property.type !== 'Property') return
        const { current, remixSetup } = legacy
        const data = { old: legacy.old, current, component }
        const rename: FixFn = fixer => property.shorthand
          ? fixer.replaceText(property, `${current}: ${legacy.old}`)
          : fixer.replaceText(property.key, current)
        // Another key may set the current prop, and a spread may hide it.
        const isSafe = remixSetup && !keys.includes(current) && !keys.includes(undefined) && !findAttribute(element, current)
        context.report({
          node: property.key,
          messageId: remixSetup ? 'legacySetup' : 'legacy',
          data,
          suggest: isSafe ? [{ messageId: 'replace', data, fix: rename }] : [],
        })
      })
    }

    return {
      JSXElement(node: ESTree.JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack') return
        const { framework, name: component } = kind

        for (const attribute of node.openingElement.attributes) {
          if (attribute.type !== 'JSXAttribute') continue
          const old = attributeName(attribute)
          const alias = findAlias(framework, component, old)
          const legacy = alias ? undefined : findLegacyProp(framework, component, old)
          const current = alias?.current ?? legacy?.current
          if (current === undefined) continue

          const inSetup = framework === 'remix' && legacy?.remixSetup === true
          // A second value would win or lose depending on the order.
          const isAlone = !inSetup && !hasSpread(node) && !findAttribute(node, current)
          const text = isAlone ? rewrite(attribute, old, current, sourceCode) : undefined
          const data = { old, current, component }
          const replace: FixFn = fixer => fixer.replaceText(attribute, text!)
          context.report({
            node: attribute.name,
            messageId: alias ? 'alias' : inSetup ? 'legacySetup' : 'legacy',
            data,
            // An old name has no effect today, so turning it on changes the application. Only an alias is the same.
            fix: alias && text !== undefined ? replace : undefined,
            suggest: !alias && text !== undefined ? [{ messageId: 'replace', data, fix: replace }] : [],
          })
        }
        if (framework === 'remix') checkSetup(node, component)
      },
    }
  },
}
