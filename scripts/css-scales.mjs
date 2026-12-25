/**
 * Builds `density.css` and `text-size.css` from the component stylesheets.
 *
 * Each generated rule repeats a component's own selector and value, multiplied by a scale. All rules that
 * set the same kind of property are repeated, also the ones that keep their value, so the rules win over
 * each other exactly as they do in the component stylesheet. At a scale of 1 every value is the original one.
 */
const minimumTarget = 1.5
/** 44px, the size of a touch target. It is the same in every density and text size. */
const touchTarget = '2.75rem'

/** Class names whose heights are the size of a control, not of a picture, a panel or a decoration. */
const controlName = /(?:^|-)(?:btn|tab|chip|field-wrapper|input-wrapper|control|field|trigger|button|item|option|search|select-all|day|weekday|tool|retry|view|previous|next|part|fold|older|latest|input)$/
/** Small icon buttons: less padding would take them under the 24px minimum target. */
const iconButtonName = /(?:^|-)(?:close|remove|clear|reveal|toggle)(?:-btn)?$/
/** Columns that leave room for something placed on top of them. */
const gutterNames = new Set(['diff-viewer-text', 'diff-viewer-number'])

/** Splits on `separator` outside parentheses and brackets. */
export function splitTop(text, separator) {
  const parts = []
  let depth = 0
  let current = ''
  for (const char of text) {
    if (char === '(' || char === '[') depth++
    if (char === ')' || char === ']') depth--
    if (depth === 0 && separator.test(char)) {
      if (current.trim()) parts.push(current.trim())
      current = ''
    } else current += char
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

/** Reads a stylesheet as nested `{ prelude, children }` rules and `{ property, value }` declarations. */
export function parseCss(css) {
  const root = { prelude: '', children: [] }
  const open = [root]
  let text = ''
  let depth = 0
  let quote = ''
  const declare = () => {
    const at = text.indexOf(':')
    if (at > 0) open.at(-1).children.push({ property: text.slice(0, at).trim(), value: text.slice(at + 1).trim().replace(/\s+/g, ' ') })
    text = ''
  }
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (quote) {
      if (char === quote) quote = ''
      text += char
      continue
    }
    if (char === '"' || char === "'") quote = char
    if (char === '(') depth++
    if (char === ')') depth--
    if (depth === 0 && char === '{') {
      const rule = { prelude: text.trim().replace(/\s+/g, ' '), children: [] }
      open.at(-1).children.push(rule)
      open.push(rule)
      text = ''
    } else if (depth === 0 && char === '}') {
      declare()
      open.pop()
    } else if (depth === 0 && char === ';') declare()
    else text += char
  }
  return root.children
}

/** The class names a selector ends on. An empty list means a bare element, or a pseudo-element. */
export function subjectClasses(selector, parent = []) {
  return splitTop(selector, /,/).flatMap(part => {
    const last = splitTop(part, /[\s>+~]/).at(-1) ?? ''
    if (last.includes('::')) return []
    const own = last
      .replace(/:(?:not|has|dir|nth-[\w-]+)\((?:[^()]|\([^()]*\))*\)/g, '')
      .replace(/\[[^\]]*\]/g, '')
    const names = [...own.matchAll(/\.([\w-]+)/g)].map(match => match[1])
    return names.length > 0 ? names : last.startsWith('&') ? parent : []
  })
}

/** Elements that carry the attribute, and everything inside them. */
const inside = attribute => `:is([${attribute}], [${attribute}] *)`

/** Puts the scope on the element that the selector styles, where it adds one step of specificity. */
function scopeSelector(selector, scope) {
  return splitTop(selector, /,/).map(part => {
    const last = splitTop(part, /[\s>+~]/).at(-1)
    const before = part.slice(0, part.length - last.length)
    return /^[.:[]/.test(last) ? `${before}${scope}${last}` : `${before}${scope}:is(${last})`
  }).join(', ')
}

const rem = value => /^(\d*\.?\d+)rem$/.exec(value)?.[1]
const isSpacing = property => /^(?:padding(?:-|$)|(?:row-|column-)?gap$)/.test(property)
const isHeight = property => /^(?:min-)?(?:height|block-size)$/.test(property)
const isWidth = property => /^(?:min-)?(?:width|inline-size)$/.test(property)

const spaceX = 'var(--um-density-space-x)'
const spaceY = 'var(--um-density-space-y)'
const gapScale = 'var(--um-density-scale)'
const controlScale = 'var(--um-density-control-scale)'
const textScale = 'var(--um-text-scale)'

/** Values under 4px are optical adjustments and stay as they are. */
const times = (value, scale) => Number(rem(value)) >= 0.25 ? `calc(${value} * ${scale})` : value

function scaleSpacing(property, value, names) {
  // Room for a close button, a marker or an icon belongs to that part, which does not shrink.
  if (/-(?:left|right|inline-start|inline-end)$/.test(property)) return value
  if (names.some(name => gutterNames.has(name) || iconButtonName.test(name))) return value
  const parts = splitTop(value, /\s/)
  if (property.includes('gap')) return parts.map(part => times(part, gapScale)).join(' ')
  if (property === 'padding') return (parts.length === 1 ? [parts[0], parts[0]] : parts).map((part, index) => times(part, index % 2 ? spaceX : spaceY)).join(' ')
  return parts.map(part => times(part, property.includes('inline') ? spaceX : spaceY)).join(' ')
}

const scaleTarget = (value, scale) =>
  value !== touchTarget && Number(rem(value)) >= minimumTarget ? `max(${minimumTarget}rem, ${value} * ${scale})` : value

/** Widths that repeat the height in the same rule keep a square control square. */
const squareWidths = (declarations) => {
  const heights = new Set(declarations.filter(({ property }) => isHeight(property)).map(({ value }) => value))
  return declarations.filter(({ property, value }) => isWidth(property) && rem(value) && heights.has(value))
}

const isControl = names => names.some(name => controlName.test(name))

function densityDeclarations(declarations, { names, coarse }) {
  const result = []
  const squares = new Set(isControl(names) ? squareWidths(declarations) : [])
  for (const declaration of declarations) {
    const { property, value } = declaration
    if (isSpacing(property)) result.push({ property, value: coarse ? value : scaleSpacing(property, value, names) })
    else if ((isHeight(property) && isControl(names)) || squares.has(declaration)) {
      result.push({ property, value: coarse ? value : scaleTarget(value, controlScale) })
    }
  }
  return result
}

function textSizeDeclarations(declarations, { names, coarse, literalFontSizes }) {
  const result = []
  const boxed = isControl(names) || names.includes('badge')
  const squares = new Set(boxed ? squareWidths(declarations) : [])
  const scale = `${textScale} * ${controlScale}`
  const grow = value => value === touchTarget || Number(rem(value)) >= minimumTarget ? scaleTarget(value, scale) : `calc(${value} * ${textScale})`
  for (const declaration of declarations) {
    const { property, value } = declaration
    if (property === 'font-size' && literalFontSizes) {
      const scaled = rem(value) ? `calc(${value} * ${textScale})` : value.replace(/^max\((\d*\.?\d+rem),/, `max($1 * ${textScale},`)
      result.push({ property, value: scaled })
    } else if (property === 'line-height' && rem(value)) {
      result.push({ property, value: `calc(${value} * ${textScale})` })
    } else if (squares.has(declaration)) {
      result.push({ property, value: coarse ? value : grow(value) })
    } else if (boxed && isHeight(property)) {
      if (coarse || !rem(value)) result.push({ property, value })
      else if (property.startsWith('min-')) result.push({ property, value: grow(value) })
      // A fixed height would cut larger text off, so it becomes the smallest height.
      else result.push({ property, value: 'auto' }, { property: `min-${property}`, value: grow(value) })
    }
  }
  return result
}

function mirror(nodes, convert, context) {
  const result = []
  const declarations = nodes.filter(node => node.property)
  if (declarations.length > 0) result.push(...convert(declarations, context))
  for (const node of nodes) {
    if (node.property) continue
    if (/^@(?:keyframes|starting-style|font-face|property|import)/.test(node.prelude)) continue
    const atRule = node.prelude.startsWith('@')
    const next = atRule
      // Inside `@scope`, `&` is the root of that scope, so the rule has to name the density or text size itself.
      ? { ...context, coarse: context.coarse || node.prelude.includes('pointer: coarse'), scope: node.prelude.startsWith('@scope') ? inside(context.attribute) : context.scope }
      : { ...context, inside: true, names: subjectClasses(node.prelude, context.names) }
    const children = mirror(node.children, convert, next)
    if (children.length === 0) continue
    const flatten = /^@layer components$/.test(node.prelude)
    if (flatten) result.push(...children)
    else result.push({ prelude: atRule || context.inside ? node.prelude : scopeSelector(node.prelude, context.scope), children })
  }
  return result
}

/** A component's own custom property, such as `--checkbox-size`, exists only next to that component's stylesheet. */
const optionalProperties = value => value.replace(/var\((--(?!um-)[\w-]+)\)/g, 'var($1, unset)')
const sideReason = property => /-(?:left|right)$/.test(property) ? ' /* rtl: same side as in the component stylesheet */' : ''

function print(nodes, indent) {
  return nodes.flatMap(node => node.property
    ? [`${indent}${node.property}: ${optionalProperties(node.value)};${sideReason(node.property)}`]
    : [`${indent}${node.prelude} {`, ...print(node.children, `${indent}  `), `${indent}}`])
}

function mirrorFiles(files, attribute, convert, contextFor = () => ({})) {
  return files.flatMap(({ name, css }) => {
    const tree = parseCss(css)
    const rules = mirror(tree, convert, { names: [], coarse: false, inside: false, attribute, scope: '&', ...contextFor(css) })
    return rules.length > 0 ? [`    /* ${name} */`, ...print(rules, '    ')] : []
  }).join('\n')
}

const generated = '/* Generated by scripts/generate-css-scales.mjs. Edit a component stylesheet or scripts/css-scales.mjs, then run pnpm css:scales. */'

export function renderDensityCss(files) {
  return `${generated}
/*
 * Compact and comfortable sizes for the whole library.
 * Set data-density="compact" or data-density="comfortable" on any element. The nearest one wins, and
 * data-density="default" brings the normal sizes back inside another density.
 * Controls stay 24px or taller, and touch targets keep their 44px.
 */
@layer base {
  [data-density] {
    --um-density-scale: 1;
    --um-density-space-x: 1;
    --um-density-space-y: 1;
    --um-density-control-scale: 1;
  }
  [data-density="compact"] {
    --um-density-scale: 0.8;
    --um-density-space-x: 0.75;
    --um-density-space-y: 0.75;
    --um-density-control-scale: 0.85;
  }
  [data-density="comfortable"] {
    --um-density-scale: 1.15;
    --um-density-space-x: 1.25;
    --um-density-space-y: 1.25;
    --um-density-control-scale: 1.125;
  }
}

@layer components {
  ${inside('data-density')} {
${mirrorFiles(files, 'data-density', densityDeclarations)}
  }
}
`
}

export function renderTextSizeCss(files) {
  const tokens = [
    ['tiny', 0.75, 1], ['small', 0.875, 1.25], ['medium', 1, 1.5], ['large', 1.125, 1.75],
  ].flatMap(([name, size, line]) => [
    `    --um-font-size-${name}: calc(${size}rem * ${textScale});`,
    `    --um-line-height-${name}: calc(${line}rem * ${textScale});`,
  ]).join('\n')
  return `${generated}
/*
 * Text size that the user chooses.
 * Set data-text-size="sm" | "md" | "lg" | "xl" on the root element or on any container.
 * Every size is in rem, so it adds to the browser's own zoom and font size.
 */
@layer base {
  [data-text-size="md"] { --um-text-scale: 1; }
  [data-text-size="sm"] { --um-text-scale: 0.875; }
  [data-text-size="lg"] { --um-text-scale: 1.25; }
  [data-text-size="xl"] { --um-text-scale: 1.5; }
}

@layer components {
  /* A theme inside the container declares the default sizes again, so they are scaled there too. */
  :where([data-text-size], [data-text-size] :is([data-theme], .light, .dark)) {
${tokens}
  }

  /* Plain text. A font size on the root element would change what 1rem means, and scale everything twice. */
  :where([data-text-size]:not(:root), :root[data-text-size] > body) { font-size: var(--um-font-size-medium); }

  ${inside('data-text-size')} {
${mirrorFiles(files, 'data-text-size', textSizeDeclarations, css => ({ literalFontSizes: /font-size:\s*(?:max\()?\d*\.?\d+rem/.test(css) }))}
  }

  /* Larger text wraps instead of running out of its box. */
  :is([data-text-size="lg"], [data-text-size="xl"]) {
    & :is(.chip, .tab, .toggle-btn, .switch, .table-column-header) {
      white-space: normal;
      overflow-wrap: anywhere;
    }
    & :is(.tabs-list, .toggle-btn-group, .card-header, .card-footer, .modal-footer, .drawer-footer, .alert-dialog-footer, .navbar-container, .navbar-content) {
      flex-wrap: wrap;
    }
  }
}
`
}

/** Component stylesheets in the order `index.css` loads them, which decides ties between equal selectors. */
export function componentStylesheets(indexCss) {
  const shared = new Set(['a11y.css', 'theme.css', 'animations.css', 'density.css', 'text-size.css'])
  return [...indexCss.matchAll(/@import '\.\/([\w-]+\.css)'/g)].map(match => match[1]).filter(name => !shared.has(name))
}
