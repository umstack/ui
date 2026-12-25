import { collectWorkspaceCatalog, componentSlug } from './component-catalog-source.mjs'

export const FIGMA_NODE_URL_PATTERN = /^https:\/\/(?:www\.)?figma\.com\/(?:design|file)\/[A-Za-z0-9_-]+(?:\/[^?\s]*)?\?(?:[^#\s]*&)?node-id=[0-9A-Za-z:%-]+(?:&[^#\s]*)?$/

/** Component-specific Figma Code Connect prop mappings grounded in @umstack/react props. */
const COMPONENT_PROP_SPECS = {
  Button: {
    props: {
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Solid: 'solid', Bordered: 'bordered', Light: 'light', Flat: 'flat', Faded: 'faded', Shadow: 'shadow', Ghost: 'ghost' } },
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      radius: { kind: 'enum', figmaName: 'Radius', mapping: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg', Full: 'full' } },
      disabled: { kind: 'boolean', figmaName: 'Disabled' },
      loading: { kind: 'boolean', figmaName: 'Loading' },
      children: { kind: 'string', figmaName: 'Label' },
    },
    example: '({ variant, color, size, radius, disabled, loading, children }) => (\n      <Button variant={variant} color={color} size={size} radius={radius} disabled={disabled} loading={loading}>\n        {children}\n      </Button>\n    )',
  },
  Input: {
    props: {
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Flat: 'flat', Bordered: 'bordered', Faded: 'faded', Underlined: 'underlined' } },
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      label: { kind: 'string', figmaName: 'Label' },
      placeholder: { kind: 'string', figmaName: 'Placeholder' },
      disabled: { kind: 'boolean', figmaName: 'Disabled' },
      required: { kind: 'boolean', figmaName: 'Required' },
    },
    example: '({ variant, color, size, label, placeholder, disabled, required }) => (\n      <Input variant={variant} color={color} size={size} label={label} placeholder={placeholder} disabled={disabled} required={required} />\n    )',
  },
  Checkbox: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      disabled: { kind: 'boolean', figmaName: 'Disabled' },
      children: { kind: 'string', figmaName: 'Label' },
    },
    example: '({ color, size, disabled, children }) => (\n      <Checkbox color={color} size={size} disabled={disabled}>{children}</Checkbox>\n    )',
  },
  Switch: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      disabled: { kind: 'boolean', figmaName: 'Disabled' },
      children: { kind: 'string', figmaName: 'Label' },
    },
    example: '({ color, size, disabled, children }) => (\n      <Switch color={color} size={size} disabled={disabled}>{children}</Switch>\n    )',
  },
  Select: {
    props: {
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Flat: 'flat', Bordered: 'bordered', Faded: 'faded', Underlined: 'underlined' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      label: { kind: 'string', figmaName: 'Label' },
      placeholder: { kind: 'string', figmaName: 'Placeholder' },
      disabled: { kind: 'boolean', figmaName: 'Disabled' },
    },
    example: '({ variant, size, label, placeholder, disabled }) => (\n      <Select variant={variant} size={size} label={label} placeholder={placeholder} disabled={disabled} options={[]} />\n    )',
  },
  Badge: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Solid: 'solid', Flat: 'flat', Faded: 'faded', Shadow: 'shadow' } },
      content: { kind: 'string', figmaName: 'Content' },
    },
    example: '({ color, variant, content }) => (\n      <Badge color={color} variant={variant} content={content}><span /></Badge>\n    )',
  },
  Chip: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Solid: 'solid', Bordered: 'bordered', Light: 'light', Flat: 'flat', Faded: 'faded', Shadow: 'shadow', Dot: 'dot' } },
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg' } },
      children: { kind: 'string', figmaName: 'Label' },
    },
    example: '({ color, variant, size, children }) => (\n      <Chip color={color} variant={variant} size={size}>{children}</Chip>\n    )',
  },
  Alert: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Default: 'default', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      variant: { kind: 'enum', figmaName: 'Variant', mapping: { Solid: 'solid', Flat: 'flat', Faded: 'faded', Bordered: 'bordered' } },
      title: { kind: 'string', figmaName: 'Title' },
      children: { kind: 'string', figmaName: 'Description' },
    },
    example: '({ color, variant, title, children }) => (\n      <Alert color={color} variant={variant} title={title}>{children}</Alert>\n    )',
  },
  Card: {
    props: {
      radius: { kind: 'enum', figmaName: 'Radius', mapping: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg' } },
      shadow: { kind: 'enum', figmaName: 'Shadow', mapping: { None: 'none', Small: 'sm', Medium: 'md', Large: 'lg' } },
      children: { kind: 'children', figmaName: '*' },
    },
    example: '({ radius, shadow, children }) => (\n      <Card radius={radius} shadow={shadow}>{children}</Card>\n    )',
  },
  Modal: {
    props: {
      size: { kind: 'enum', figmaName: 'Size', mapping: { Small: 'sm', Medium: 'md', Large: 'lg', XL: 'xl', Full: 'full' } },
      backdrop: { kind: 'enum', figmaName: 'Backdrop', mapping: { Transparent: 'transparent', Opaque: 'opaque', Blur: 'blur' } },
      children: { kind: 'children', figmaName: '*' },
    },
    example: '({ size, backdrop, children }) => (\n      <Modal open size={size} backdrop={backdrop}>{children}</Modal>\n    )',
  },
  Link: {
    props: {
      color: { kind: 'enum', figmaName: 'Color', mapping: { Foreground: 'foreground', Primary: 'primary', Secondary: 'secondary', Success: 'success', Warning: 'warning', Danger: 'danger' } },
      underline: { kind: 'enum', figmaName: 'Underline', mapping: { None: 'none', Hover: 'hover', Always: 'always', Active: 'active', Focus: 'focus' } },
      children: { kind: 'string', figmaName: 'Label' },
    },
    example: '({ color, underline, children }) => (\n      <Link href="#" color={color} underline={underline}>{children}</Link>\n    )',
  },
}

export function isValidFigmaNodeUrl(url) {
  return typeof url === 'string' && FIGMA_NODE_URL_PATTERN.test(url.trim())
}

export function validateComponentUrls(urlConfig) {
  const errors = []
  if (!urlConfig || typeof urlConfig !== 'object') {
    return ['component-urls.json must be a JSON object.']
  }
  const components = urlConfig.components ?? {}
  if (typeof components !== 'object' || Array.isArray(components)) {
    return ['component-urls.json "components" must be an object mapping component names to Figma URLs or null.']
  }
  for (const [name, url] of Object.entries(components)) {
    if (url === null || url === '') continue
    if (!isValidFigmaNodeUrl(url)) {
      errors.push(`Invalid Figma component URL for ${name}: ${String(url)}`)
    }
  }
  return errors
}

export function buildFigmaConfig(urlConfig = {}) {
  const fileKey = typeof urlConfig.fileKey === 'string' && urlConfig.fileKey.trim()
    ? urlConfig.fileKey.trim()
    : '<FIGMA_FILE_KEY>'
  return {
    codeConnect: {
      include: ['docs/figma/code-connect/**/*.figma.tsx'],
      exclude: ['**/node_modules/**', '**/dist/**'],
      parser: 'react',
      importPaths: {
        'packages/react/src/*': '@umstack/react',
      },
      documentUrlSubstitutions: {
        '<FIGMA_FILE_KEY>': fileKey,
      },
    },
  }
}

export function buildCodeConnectManifest(catalog = collectWorkspaceCatalog(), urlConfig = {}) {
  const urls = urlConfig.components ?? {}
  const webByComponent = new Map(
    Object.entries(catalog.webTags).map(([tag, name]) => [name, tag]),
  )
  const reactExports = catalog.adapters.react ?? []

  const entries = reactExports.map(name => {
    const slug = componentSlug(name)
    const rawUrl = urls[name]
    const figmaUrl = typeof rawUrl === 'string' && rawUrl.trim() ? rawUrl.trim() : null
    const spec = COMPONENT_PROP_SPECS[name]
    return {
      component: name,
      slug,
      importPath: '@umstack/react',
      webTag: webByComponent.get(name) ?? null,
      figmaName: `umstack/${name}`,
      status: figmaUrl ? 'linked' : 'unlinked',
      figmaUrl,
      props: spec?.props ?? {},
    }
  })

  const linked = entries.filter(e => e.status === 'linked').length
  return {
    schemaVersion: 1,
    parser: 'react',
    package: '@umstack/react',
    totalComponents: entries.length,
    linkedComponents: linked,
    unlinkedComponents: entries.length - linked,
    components: entries,
  }
}

function renderPropBinding(prop) {
  if (prop.kind === 'enum') {
    const pairs = Object.entries(prop.mapping)
      .map(([figmaKey, codeVal]) => `      ${JSON.stringify(figmaKey)}: ${JSON.stringify(codeVal)},`)
      .join('\n')
    return `figma.enum(${JSON.stringify(prop.figmaName)}, {\n${pairs}\n    })`
  }
  if (prop.kind === 'boolean') return `figma.boolean(${JSON.stringify(prop.figmaName)})`
  if (prop.kind === 'string') return `figma.string(${JSON.stringify(prop.figmaName)})`
  if (prop.kind === 'children') return `figma.children(${JSON.stringify(prop.figmaName)})`
  return 'figma.string("Label")'
}

/**
 * Renders a valid `@figma/code-connect` `.figma.tsx` source file for one manifest entry.
 */
export function renderCodeConnectFile(entry, fallbackUrl) {
  const url = entry.figmaUrl ?? fallbackUrl ?? `https://www.figma.com/design/<FIGMA_FILE_KEY>/umstack?node-id=0-1`
  const spec = COMPONENT_PROP_SPECS[entry.component]
  const propEntries = Object.entries(entry.props ?? {})

  const propsBlock = propEntries.length > 0
    ? `  props: {\n${propEntries.map(([key, prop]) => `    ${key}: ${renderPropBinding(prop)},`).join('\n')}\n  },\n`
    : ''

  const exampleFn = spec?.example ?? `() => <${entry.component} />`

  return `import figma from '@figma/code-connect'
import { ${entry.component} } from '${entry.importPath}'

figma.connect(${entry.component}, ${JSON.stringify(url)}, {
${propsBlock}  example: ${exampleFn},
})
`
}
