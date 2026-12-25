import { componentSlug } from './component-catalog-source.mjs'

const FIGMA_NODE_URL = /^https:\/\/(?:www\.)?figma\.com\/(?:design|file)\/[A-Za-z0-9_-]+(?:\/[^?\s]*)?\?(?:[^#\s]*&)?node-id=[0-9A-Za-z:%-]+(?:&[^#\s]*)?$/

const COLORS = { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' }
const FIELD_VARIANTS = { Flat: 'flat', Bordered: 'bordered', Faded: 'faded', Underlined: 'underlined' }
const SIZES = { Small: 'sm', Medium: 'md', Large: 'lg' }

/**
 * How the properties of a Figma component could map to `@umstack/react` props. The Figma names are a proposal,
 * because no umstack library exists in Figma yet. An object lists the values of a Figma variant, `true` is a Figma
 * boolean and a string is the name of a Figma text property. `children` goes between the tags.
 */
const PROPS = {
  Alert: { variant: { Solid: 'solid', Flat: 'flat', Faded: 'faded', Bordered: 'bordered' }, color: COLORS, title: 'Title', children: 'Description' },
  Badge: { variant: { Solid: 'solid', Flat: 'flat', Faded: 'faded', Shadow: 'shadow' }, color: COLORS, content: 'Content' },
  Button: {
    variant: { Solid: 'solid', Bordered: 'bordered', Light: 'light', Flat: 'flat', Faded: 'faded', Shadow: 'shadow', Ghost: 'ghost' },
    color: COLORS,
    size: SIZES,
    radius: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg', Full: 'full' },
    disabled: true,
    loading: true,
    children: 'Label',
  },
  Card: { radius: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg' }, shadow: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg' } },
  Checkbox: { color: COLORS, size: SIZES, disabled: true, children: 'Label' },
  Chip: {
    variant: { Solid: 'solid', Bordered: 'bordered', Light: 'light', Flat: 'flat', Faded: 'faded', Shadow: 'shadow', Dot: 'dot' },
    color: COLORS,
    size: SIZES,
    children: 'Label',
  },
  Input: { variant: FIELD_VARIANTS, color: COLORS, size: SIZES, label: 'Label', placeholder: 'Placeholder', disabled: true, required: true },
  Link: {
    color: { Foreground: 'foreground', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' },
    underline: { None: 'none', Hover: 'hover', Always: 'always', Active: 'active', Focus: 'focus' },
    children: 'Label',
  },
  Modal: { size: { Small: 'sm', Medium: 'md', Large: 'lg', XL: 'xl', Full: 'full' }, backdrop: { Transparent: 'transparent', Opaque: 'opaque', Blur: 'blur' } },
  Select: { variant: FIELD_VARIANTS, size: SIZES, label: 'Label', placeholder: 'Placeholder', disabled: true },
  Switch: { color: COLORS, size: SIZES, disabled: true, children: 'Label' },
}

/** Code an example needs besides its Figma properties. */
const EXTRAS = {
  Badge: { inside: '<span>Inbox</span>' },
  Card: { inside: '...' },
  Link: { attributes: ' href="/"' },
  Modal: { attributes: ' open={open} onOpenChange={setOpen}', inside: '...' },
  Select: { attributes: ' options={options}' },
}

/** Reads `component-urls.json`: the linked components, and every entry that cannot be used. */
export function readComponentUrls(urls, reactComponents) {
  const errors = []
  const linked = []
  if (typeof urls !== 'object' || urls === null || Array.isArray(urls)) return { linked, errors: ['The file must hold one JSON object.'] }
  for (const [component, url] of Object.entries(urls)) {
    if (!reactComponents.includes(component)) errors.push(`${component}: @umstack/react has no such component.`)
    else if (url === null) continue
    else if (typeof url !== 'string' || !FIGMA_NODE_URL.test(url)) errors.push(`${component}: this is not a link to a Figma component. It must hold "node-id".`)
    else linked.push({ component, url })
  }
  return { linked, errors }
}

function readProperty(prop, spec) {
  const figmaName = typeof spec === 'string' ? spec : prop[0].toUpperCase() + prop.slice(1)
  if (typeof spec === 'string') return `layer.getString('${figmaName}')`
  if (spec === true) return `layer.getBoolean('${figmaName}')`
  return `layer.getEnum('${figmaName}', {\n${Object.entries(spec).map(([name, value]) => `  ${name}: '${value}',\n`).join('')}})`
}

export function templateFileName(component) {
  return `${componentSlug(component)}.figma.ts`
}

/** Renders a Code Connect template file. Version 2 of the Figma CLI reads only this format. */
export function renderTemplateFile({ component, url }) {
  const props = Object.entries(PROPS[component] ?? {})
  const { attributes = '', inside } = EXTRAS[component] ?? {}
  const shown = props.filter(([name]) => name !== 'children')
    .map(([name, spec]) => spec === true ? `\${${name} ? ' ${name}' : ''}` : `\${${name} ? figma.code\` ${name}="\${${name}}"\` : ''}`)
  const children = 'children' in (PROPS[component] ?? {}) ? '${children}' : inside
  const opening = `<${component}${attributes}${shown.join('')}`
  const example = children === undefined ? `${opening} />` : `${opening}>${children}</${component}>`
  return `// url=${url}
// component=${component}
import figma from 'figma'
${props.length === 0 ? '' : `
// The quoted names and the names before the colons must match the properties of the component in Figma.
const layer = figma.selectedInstance
${props.map(([name, spec]) => `const ${name} = ${readProperty(name, spec)}\n`).join('')}`}
export default {
  example: figma.code\`${example}\`,
  imports: ["import { ${component} } from '@umstack/react'"],
  id: '${componentSlug(component)}',
  metadata: { nestable: true },
}
`
}
