import type { ESTree, FixFn, Rule } from '@oxlint/plugins'
import { plainContainers } from '../components.js'
import {
  attributeName,
  elementKind,
  findAttribute,
  isKnownOn,
  parentOf,
  readProp,
  setupObject,
  type ElementKind,
} from '../jsx.js'

/** Props that cannot make a button do anything. A button with any other prop is left alone. */
const inertProps = new Set([
  'aria-describedby', 'aria-label', 'aria-labelledby', 'children', 'class', 'className', 'color', 'data-testid',
  'disableAnimation', 'disableRipple', 'disabled', 'endContent', 'fullWidth', 'iconOnly', 'key', 'loading', 'name',
  'radius', 'setup', 'size', 'spinner', 'spinnerPlacement', 'startContent', 'style', 'title', 'value', 'variant',
])
const flowNodes = new Set([
  'ConditionalExpression', 'JSXExpressionContainer', 'JSXFragment', 'LogicalExpression',
])

interface FormState {
  node: ESTree.JSXElement
  hasSubmitter: boolean
  idleButtons: { node: ESTree.JSXElement; framework: string }[]
}

export const formSubmitButton: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require a submit button in forms that handle submission', recommended: true },
    hasSuggestions: true,
    schema: [],
    messages: {
      idle:
        'This Button does nothing. An umstack Button defaults to `type="button"`, unlike a native button, so it does not submit the form. Set the type to `submit`, or add a click handler.',
      submit: 'Make this a submit button.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const forms: FormState[] = []

    const isForm = (kind: ElementKind) => kind.type === 'native' ? kind.name === 'form' : kind.type === 'umstack' && kind.name === 'Form'

    function mixHandles(element: ESTree.JSXElement, event: string): boolean {
      const mix = findAttribute(element, 'mix')
      return mix !== undefined && new RegExp(`\\bon\\(\\s*['"]${event}['"]`).test(sourceCode.getText(mix))
    }

    function expectsSubmit(form: ESTree.JSXElement): boolean {
      return ['onSubmit', 'action'].some(name => findAttribute(form, name)) || mixHandles(form, 'submit')
    }

    /** A parent with its own pointer handling may act on clicks inside it. */
    function mayHandleClicks(element: ESTree.JSXElement): boolean {
      return element.openingElement.attributes.some(attribute =>
        attribute.type === 'JSXAttribute' && /^on:?(?:click|pointer|mouse)/i.test(attributeName(attribute)))
        || mixHandles(element, 'click')
    }

    function isSubmitter(element: ESTree.JSXElement, kind: ElementKind): boolean {
      if (kind.type === 'foreign') return /button|submit/i.test(kind.name)
      if (kind.type === 'fragment') return false
      const type = readProp(element, 'type')
      const isSubmit = type !== undefined && (!type.known || type.value === 'submit' || type.value === 'image')
      if (kind.name === 'button') return type === undefined || isSubmit
      return (kind.name === 'input' || kind.name === 'Button') && isSubmit
    }

    function isIdleButton(element: ESTree.JSXElement, form: ESTree.JSXElement): boolean {
      const isInert = element.openingElement.attributes.every(attribute =>
        attribute.type === 'JSXAttribute' && inertProps.has(attributeName(attribute)))
      if (!isInert || readProp(element, 'type') || isKnownOn(readProp(element, 'disabled'))) return false
      for (let parent = parentOf(element); parent && parent !== form; parent = parentOf(parent)) {
        if (flowNodes.has(parent.type)) continue
        if (parent.type !== 'JSXElement' || mayHandleClicks(parent) || findAttribute(parent, 'mix')) return false
        const kind = elementKind(sourceCode, parent)
        if (kind.type === 'foreign' || (kind.type === 'umstack' && !plainContainers.has(kind.name))) return false
      }
      return !mayHandleClicks(form)
    }

    function submitFix(element: ESTree.JSXElement, framework: string): FixFn {
      return fixer => {
        if (framework !== 'remix') return fixer.insertTextAfter(element.openingElement.name, ' type="submit"')
        const setup = setupObject(element)
        if (!setup) return fixer.insertTextAfter(element.openingElement.name, " setup={{ type: 'submit' }}")
        const first = setup.properties[0]
        return first ? fixer.insertTextBefore(first, "type: 'submit', ") : fixer.replaceText(setup, "{ type: 'submit' }")
      }
    }

    return {
      JSXElement(node: ESTree.JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (isForm(kind)) {
          forms.push({ node, hasSubmitter: false, idleButtons: [] })
          return
        }
        const form = forms.at(-1)
        if (!form) return
        if (isSubmitter(node, kind)) form.hasSubmitter = true
        else if (kind.type === 'umstack' && kind.name === 'Button' && isIdleButton(node, form.node)) {
          form.idleButtons.push({ node, framework: kind.framework })
        }
      },
      'JSXElement:exit'(node: ESTree.JSXElement) {
        const form = forms.at(-1)
        if (form?.node !== node) return
        forms.pop()
        if (form.hasSubmitter || !expectsSubmit(node)) return
        for (const button of form.idleButtons) {
          context.report({
            node: button.node.openingElement,
            messageId: 'idle',
            suggest: [{ messageId: 'submit', fix: submitFix(button.node, button.framework) }],
          })
        }
      },
    }
  },
}
