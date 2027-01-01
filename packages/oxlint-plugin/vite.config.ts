import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { collectWorkspaceCatalog } from '../../scripts/component-catalog-source.mjs'
import { legacyProps } from './src/legacy-props.ts'

const { interactiveControls, accentColors, webTags, angularTags } = collectWorkspaceCatalog()

/** Only the props that `no-deprecated-props` asks about, so the plugin stays small. */
function readTemplateProps() {
  const { components } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../docs/props-manifest.json'), 'utf8'))
  const names = new Set(legacyProps.flatMap(({ old, current }) => [old, current]))
  const affected = new Set(legacyProps.flatMap(entry => entry.components))
  const camelCase = name => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
  return Object.fromEntries(['vue', 'svelte', 'angular', 'web'].map(framework => [framework, Object.fromEntries(components
    .filter(({ name, frameworks }) => affected.has(name) && frameworks[framework] !== undefined)
    .map(({ name, frameworks }) => [name, frameworks[framework].props.map(prop => camelCase(prop.name)).filter(prop => names.has(prop))]))]))
}

export default defineConfig({
  define: {
    __UMSTACK_OXLINT_CATALOG__: JSON.stringify({ interactiveControls, accentColors, webTags, angularTags, templateProps: readTemplateProps() }),
  },
  build: {
    rolldownOptions: { external: /^node:/ },
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
  },
})
