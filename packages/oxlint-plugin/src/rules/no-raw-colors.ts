import type { ESTree, Rule } from '@oxlint/plugins'
import { themeTokenNames } from '../catalog.js'
import { attributeName, staticValue, unwrap } from '../jsx.js'

const STYLE_COLOR_PROPERTIES = new Set([
  'accentColor',
  'accent-color',
  'background',
  'backgroundColor',
  'background-color',
  'border',
  'borderBlock',
  'border-block',
  'borderBlockColor',
  'border-block-color',
  'borderBlockEnd',
  'border-block-end',
  'borderBlockEndColor',
  'border-block-end-color',
  'borderBlockStart',
  'border-block-start',
  'borderBlockStartColor',
  'border-block-start-color',
  'borderBottom',
  'border-bottom',
  'borderBottomColor',
  'border-bottom-color',
  'borderColor',
  'border-color',
  'borderInline',
  'border-inline',
  'borderInlineColor',
  'border-inline-color',
  'borderInlineEnd',
  'border-inline-end',
  'borderInlineEndColor',
  'border-inline-end-color',
  'borderInlineStart',
  'border-inline-start',
  'borderInlineStartColor',
  'border-inline-start-color',
  'borderLeft', // rtl: lint rule matches consumer CSS property names
  'border-left', // rtl: lint rule matches consumer CSS property names
  'borderLeftColor', // rtl: lint rule matches consumer CSS property names
  'border-left-color', // rtl: lint rule matches consumer CSS property names
  'borderRight', // rtl: lint rule matches consumer CSS property names
  'border-right', // rtl: lint rule matches consumer CSS property names
  'borderRightColor', // rtl: lint rule matches consumer CSS property names
  'border-right-color', // rtl: lint rule matches consumer CSS property names
  'borderTop',
  'border-top',
  'borderTopColor',
  'border-top-color',
  'boxShadow',
  'box-shadow',
  'caretColor',
  'caret-color',
  'color',
  'columnRule',
  'column-rule',
  'columnRuleColor',
  'column-rule-color',
  'fill',
  'outline',
  'outlineColor',
  'outline-color',
  'stroke',
  'textDecorationColor',
  'text-decoration-color',
  'textShadow',
  'text-shadow',
])

const DIRECT_COLOR_ATTRIBUTES = new Set(['fill', 'stroke', 'bgcolor', 'color'])

const HEX_COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b/i
const FUNC_COLOR = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/i

const NAMED_COLORS = new Set([
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige', 'bisque', 'black', 'blanchedalmond',
  'blue', 'blueviolet', 'brown', 'burlywood', 'cadetblue', 'chartreuse', 'chocolate', 'coral', 'cornflowerblue',
  'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan', 'darkgoldenrod', 'darkgray', 'darkgreen', 'darkgrey',
  'darkkhaki', 'darkmagenta', 'darkolivegreen', 'darkorange', 'darkorchid', 'darkred', 'darksalmon', 'darkseagreen',
  'darkslateblue', 'darkslategray', 'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink', 'deepskyblue',
  'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite', 'forestgreen', 'fuchsia', 'gainsboro',
  'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'greenyellow', 'grey', 'honeydew', 'hotpink', 'indianred',
  'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen', 'lemonchiffon', 'lightblue', 'lightcoral',
  'lightcyan', 'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey', 'lightpink', 'lightsalmon',
  'lightseagreen', 'lightskyblue', 'lightslategray', 'lightslategrey', 'lightsteelblue', 'lightyellow', 'lime',
  'limegreen', 'linen', 'magenta', 'maroon', 'mediumaquamarine', 'mediumblue', 'mediumorchid', 'mediumpurple',
  'mediumseagreen', 'mediumslateblue', 'mediumspringgreen', 'mediumturquoise', 'mediumvioletred', 'midnightblue',
  'mintcream', 'mistyrose', 'moccasin', 'navajowhite', 'navy', 'oldlace', 'olive', 'olivedrab', 'orange',
  'orangered', 'orchid', 'palegoldenrod', 'palegreen', 'paleturquoise', 'palevioletred', 'papayawhip', 'peachpuff',
  'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple', 'red', 'rosybrown', 'royalblue', 'saddlebrown',
  'salmon', 'sandybrown', 'seagreen', 'seashell', 'sienna', 'silver', 'skyblue', 'slateblue', 'slategray',
  'slategrey', 'snow', 'springgreen', 'steelblue', 'tan', 'teal', 'thistle', 'tomato', 'turquoise', 'violet',
  'wheat', 'white', 'whitesmoke', 'yellow', 'yellowgreen',
])

const SEMANTIC_PROP_VALUES = new Set(['default', 'primary', 'secondary', 'success', 'warning', 'danger', 'foreground'])

/** Removes `var(--um-...)` calls (including any fallback inside them) before checking for raw colors. */
function stripUmTokenVars(cssValue: string): string {
  let result = ''
  let i = 0
  while (i < cssValue.length) {
    if (cssValue.slice(i, i + 9).toLowerCase() === 'var(--um-') {
      let depth = 0
      let j = i + 3
      while (j < cssValue.length) {
        if (cssValue[j] === '(') depth++
        else if (cssValue[j] === ')') {
          depth--
          if (depth === 0) {
            j++
            break
          }
        }
        j++
      }
      result += ' '
      i = j
    } else {
      result += cssValue[i]
      i++
    }
  }
  return result
}

function findRawColor(raw: string, allowSemanticColorProp = false): string | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (allowSemanticColorProp && SEMANTIC_PROP_VALUES.has(trimmed.toLowerCase())) return undefined

  const stripped = stripUmTokenVars(trimmed)
  const hex = HEX_COLOR.exec(stripped)
  if (hex) return hex[0]
  const fn = FUNC_COLOR.exec(stripped)
  if (fn) return fn[0].replace(/\($/, '(...)')

  for (const token of stripped.split(/[\s,/()]+/)) {
    const lower = token.toLowerCase()
    if (NAMED_COLORS.has(lower)) return token
  }
  return undefined
}

function suggestToken(property: string, rawColor: string): string {
  const lowerColor = rawColor.toLowerCase()
  const lowerProp = property.toLowerCase()
  let token = '--um-foreground'
  if (lowerColor === '#fff' || lowerColor === '#ffffff' || lowerColor === 'white') {
    token = lowerProp.includes('background') ? '--um-background' : '--um-primary-foreground'
  } else if (lowerColor === '#006fee') {
    token = '--um-primary'
  } else if (lowerProp.includes('background')) {
    token = '--um-content1'
  } else if (lowerProp.includes('border') || lowerProp.includes('outline') || lowerProp.includes('rule')) {
    token = '--um-divider'
  } else if (lowerColor === 'red' || lowerColor === 'crimson' || lowerColor === 'darkred') {
    token = '--um-danger'
  } else if (lowerColor === 'green' || lowerColor === 'darkgreen' || lowerColor === 'limegreen') {
    token = '--um-success'
  } else if (lowerColor === 'orange' || lowerColor === 'gold' || lowerColor === 'yellow') {
    token = '--um-warning'
  } else if (lowerColor === 'blue' || lowerColor === 'royalblue' || lowerColor === 'dodgerblue') {
    token = '--um-primary'
  }
  if (!themeTokenNames.has(token)) token = '--um-foreground'
  return `var(${token})`
}

function propertyName(node: Extract<ESTree.ObjectExpression['properties'][number], { type: 'Property' }>): string | undefined {
  if (node.computed) return undefined
  if (node.key.type === 'Identifier') return node.key.name
  if (node.key.type === 'Literal' && typeof node.key.value === 'string') return node.key.value
  return undefined
}

export const noRawColors: Rule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow raw CSS color literals in JSX styles; use `--um-*` design tokens instead', recommended: true },
    hasSuggestions: true,
    schema: [],
    messages: {
      rawColor:
        'Avoid direct color `{{color}}` in `{{property}}`. Use an umstack design token such as `{{token}}` so light, dark, and custom themes stay consistent.',
      useToken: 'Replace with `{{token}}`.',
    },
  },
  create(context) {
    function reportValue(node: ESTree.Node, property: string, raw: string, literalRange?: [number, number]) {
      const color = findRawColor(raw, property === 'color' && literalRange !== undefined)
      if (!color) return
      const token = suggestToken(property, color)
      const isWholeColor = raw.trim().toLowerCase() === color.toLowerCase()
      context.report({
        node,
        messageId: 'rawColor',
        data: { color, property, token },
        suggest: isWholeColor && literalRange
          ? [{
              messageId: 'useToken',
              data: { token },
              fix: fixer => fixer.replaceTextRange(literalRange, `'${token}'`),
            }]
          : [],
      })
    }

    return {
      JSXAttribute(attribute: ESTree.JSXAttribute) {
        const name = attributeName(attribute)

        if (name === 'style' && attribute.value) {
          if (attribute.value.type === 'Literal' && typeof attribute.value.value === 'string') {
            for (const decl of attribute.value.value.split(';')) {
              const colon = decl.indexOf(':')
              if (colon === -1) continue
              const prop = decl.slice(0, colon).trim()
              if (prop.startsWith('--') || !STYLE_COLOR_PROPERTIES.has(prop)) continue
              const val = decl.slice(colon + 1)
              reportValue(attribute.value, prop, val)
            }
            return
          }
          if (attribute.value.type === 'JSXExpressionContainer') {
            const expr = unwrap(attribute.value.expression)
            if (expr.type === 'ObjectExpression') {
              for (const prop of expr.properties) {
                if (prop.type !== 'Property') continue
                const key = propertyName(prop)
                if (!key || key.startsWith('--') || !STYLE_COLOR_PROPERTIES.has(key)) continue
                const val = staticValue(prop.value)
                if (!val.known || typeof val.value !== 'string') continue
                reportValue(prop.value, key, val.value, prop.value.range)
              }
              return
            }
            const val = staticValue(expr)
            if (val.known && typeof val.value === 'string') {
              for (const decl of val.value.split(';')) {
                const colon = decl.indexOf(':')
                if (colon === -1) continue
                const prop = decl.slice(0, colon).trim()
                if (prop.startsWith('--') || !STYLE_COLOR_PROPERTIES.has(prop)) continue
                reportValue(attribute.value, prop, decl.slice(colon + 1))
              }
            }
          }
          return
        }

        if (DIRECT_COLOR_ATTRIBUTES.has(name) && attribute.value) {
          if (attribute.value.type === 'Literal' && typeof attribute.value.value === 'string') {
            const color = findRawColor(attribute.value.value, name === 'color')
            if (!color) return
            const token = suggestToken(name, color)
            context.report({
              node: attribute.value,
              messageId: 'rawColor',
              data: { color, property: name, token },
              suggest: name !== 'color'
                ? [{
                    messageId: 'useToken',
                    data: { token },
                    fix: fixer => fixer.replaceText(attribute.value!, `"${token}"`),
                  }]
                : [],
            })
          } else if (attribute.value.type === 'JSXExpressionContainer') {
            const val = staticValue(attribute.value.expression)
            if (!val.known || typeof val.value !== 'string') return
            const color = findRawColor(val.value, name === 'color')
            if (!color) return
            const token = suggestToken(name, color)
            context.report({
              node: attribute.value,
              messageId: 'rawColor',
              data: { color, property: name, token },
            })
          }
        }
      },
    }
  },
}
