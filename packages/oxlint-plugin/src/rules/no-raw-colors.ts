import type { ESTree, Rule } from '@oxlint/plugins'
import { accentColors } from '../catalog.js'
import { ancestorsOf, attributeName, elementKind, staticValue, unwrap, type ElementKind } from '../jsx.js'

/** CSS properties whose value can hold a color, in camel case. */
// rtl: the names of the properties that applications use
const colorProperty = /^(?:accentColor|background(?:Color|Image)?|border(?:Block|Inline|Top|Bottom|Left|Right)?(?:Start|End)?(?:Color)?|boxShadow|caretColor|color|columnRule(?:Color)?|fill|floodColor|lightingColor|outline(?:Color)?|stopColor|stroke|textDecoration(?:Color)?|textShadow)$/

/** SVG attributes that hold a color and can read a token. */
const svgColorAttributes = new Set(['fill', 'stroke', 'color', 'stopColor', 'floodColor', 'lightingColor'])

const namedColors = new Set([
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

const hexColor = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/i
const colorFunction = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)?/gi

const camelCase = (name: string) => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

/**
 * Drops text that is not a color of this value: strings, `url()`, and variables with their fallbacks.
 * A variable leaves `var` behind, so a color function that reads one can be recognized.
 */
function withoutReferences(css: string): string {
  const plain = css.replace(/url\((?:\s*"[^"]*"\s*|\s*'[^']*'\s*|[^)]*)\)|"[^"]*"|'[^']*'/gi, ' ')
  let result = ''
  let depth = 0
  for (let index = 0; index < plain.length; index++) {
    if (depth === 0 && /^var\(/i.test(plain.slice(index, index + 4))) {
      result += 'var'
      index += 3
      depth = 1
    } else if (depth === 0) {
      result += plain[index]
    } else if (plain[index] === '(') {
      depth++
    } else if (plain[index] === ')') {
      depth--
    }
  }
  return result
}

function findRawColor(css: string, allowsNames: boolean): string | undefined {
  const value = withoutReferences(css)
  const call = value.match(colorFunction)?.find(code => !/\bvar\b/.test(code))
  return hexColor.exec(value)?.[0]
    ?? call
    ?? (allowsNames ? value.split(/[\s,/()]+/).find(word => namedColors.has(word.toLowerCase())) : undefined)
}

/** Every string an expression can give, looking into conditions. */
function stringsIn(expression: ESTree.Node): { node: ESTree.Node; text: string }[] {
  const node = unwrap(expression)
  if (node.type === 'ConditionalExpression') return [...stringsIn(node.consequent), ...stringsIn(node.alternate)]
  if (node.type === 'LogicalExpression') return [...stringsIn(node.left), ...stringsIn(node.right)]
  const value = staticValue(node)
  return value.known && typeof value.value === 'string' ? [{ node, text: value.value }] : []
}

/** A token that fits the place, for a color that no accent token has. */
function tokenFor(property: string): string {
  if (property.startsWith('background')) return '--um-content1'
  if (/^(?:border|outline|columnRule)/.test(property)) return '--um-divider'
  return property.endsWith('Shadow') ? '--um-shadow-small' : '--um-foreground'
}

function propertyName(property: ESTree.ObjectExpression['properties'][number]): string | undefined {
  if (property.type !== 'Property' || property.computed) return undefined
  if (property.key.type === 'Identifier') return property.key.name
  return property.key.type === 'Literal' ? String(property.key.value) : undefined
}

function isMask(node: ESTree.Node): boolean {
  return node.type === 'JSXElement' && node.openingElement.name.type === 'JSXIdentifier' && node.openingElement.name.name === 'mask'
}

function holdsColor(kind: ElementKind, attribute: string): boolean {
  // `color` of HTML and three.js elements cannot read a token.
  if (kind.type === 'native') return svgColorAttributes.has(attribute) && (attribute !== 'color' || /^(?:svg|g|path|circle|rect|text|use)$/.test(kind.name))
  return attribute === 'color' || attribute === 'fill' || attribute === 'stroke'
}

export const noRawColors: Rule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Use `--um-*` tokens instead of direct colors in styles', recommended: true },
    hasSuggestions: true,
    schema: [],
    messages: {
      rawColor: '`{{color}}` in `{{property}}` stays the same in the dark theme and in your own theme. Use an umstack token, such as `var({{token}})`.',
      rawColorWithToken: '`{{color}}` in `{{property}}` stays the same in the dark theme and in your own theme. `var({{token}})` has this value in the light theme.',
      useToken: 'Replace it with `var({{token}})`.',
    },
  },
  create(context) {
    const { sourceCode } = context

    /** `quote` is set when `node` is the whole value, so a token can replace it. */
    function check(node: ESTree.Node, property: string, css: string, allowsNames: boolean, quote?: string): void {
      const color = findRawColor(css, allowsNames)
      if (color === undefined) return
      const accent = accentColors.get(color.toLowerCase())
      const token = accent ?? tokenFor(camelCase(property))
      context.report({
        node,
        messageId: accent ? 'rawColorWithToken' : 'rawColor',
        data: { color, property, token },
        suggest: accent && quote && css.trim() === color
          ? [{ messageId: 'useToken', data: { token }, fix: fixer => fixer.replaceText(node, `${quote}var(${token})${quote}`) }]
          : [],
      })
    }

    function checkStyleText(node: ESTree.Node, css: string): void {
      for (const declaration of withoutReferences(css).split(';')) {
        const colon = declaration.indexOf(':')
        const property = declaration.slice(0, colon).trim()
        if (colon !== -1 && colorProperty.test(camelCase(property))) check(node, property, declaration.slice(colon + 1), true)
      }
    }

    function checkStyle(value: ESTree.Node): void {
      const expression = unwrap(value)
      if (expression.type !== 'ObjectExpression') {
        for (const { node, text } of stringsIn(expression)) checkStyleText(node, text)
        return
      }
      for (const property of expression.properties) {
        const name = propertyName(property)
        if (name === undefined || property.type !== 'Property' || !colorProperty.test(camelCase(name))) continue
        for (const { node, text } of stringsIn(property.value)) check(node, name, text, true, "'")
      }
    }

    return {
      JSXAttribute(attribute: ESTree.JSXAttribute) {
        const { value } = attribute
        if (!value) return
        const expression = value.type === 'JSXExpressionContainer' ? value.expression : value
        const name = attributeName(attribute)
        if (name === 'style') return checkStyle(expression)

        const element = attribute.parent?.parent
        if (element?.type !== 'JSXElement') return
        const property = camelCase(name)
        const kind = elementKind(sourceCode, element)
        if (!holdsColor(kind, property)) return
        // Black and white in a mask say what to show. They are not colors of the theme.
        if (ancestorsOf(element).some(isMask)) return
        // Only SVG says that a word is a CSS color. A component may give the word its own meaning.
        for (const { node, text } of stringsIn(expression)) {
          check(node, name, text, kind.type === 'native', kind.type === 'native' ? (node === value ? '"' : "'") : undefined)
        }
      },
    }
  },
}
