import type { FrameworkId } from './framework-preference'

export interface GuideFile {
  readonly path: string
  readonly language: string
  readonly code: string
}

export interface ParsedFrameworkGuide {
  readonly framework: FrameworkId
  readonly language: string
  readonly code: string
  readonly imports: readonly string[]
  readonly fallback: boolean
  readonly registerWeb: boolean
  readonly vueCustomElement: boolean
  /** Files that the example imports. The person who copies the example needs all of them. */
  readonly files?: readonly GuideFile[]
}

const DOC_SLUG_ALIASES: Record<string, string | null> = {
  'icon-button': 'button',
  toggle: 'toggle-button',
  'file-upload': 'upload',
  'scroll-area': 'scroll-shadow',
  tag: 'chip',
  counter: 'number-input',
  list: 'listbox',
  breadcrumb: 'breadcrumbs',
  radio: 'radio-group',
  hooks: null,
  languages: null,
  'browser-features': null,
  'testing-helpers': null,
  'list-benchmark': null,
  'umsystem-workflow': null,
  'chart-zoom': null,
  'chart-export': null,
  density: null,
  'motion-tokens': null,
  'chart-colorblind': null,
  icons: null,
  'native-tokens': null,
  'email-styles': null,
  'nextjs-guide': null,
  'nuxt-module': null,
  'sveltekit-guide': null,
  'angular-ng-add': null,
  'aspnet-razor-guide': null,
  'astro-guide': null,
  'cdn-standalone': null,
  'tanstack-form-recipe': null,
  'angular-signal-forms-recipe': null,
  'html-form-participation': null,
  'settings-showcase': null,
  'dashboard-showcase': null,
  'data-workbench': null,
}

const SUBPATH_ALIASES: Record<string, string | null> = {
  'icon-button': './button',
  'button-group': './button',
  toggle: './toggle-button',
  'file-upload': './upload',
  'scroll-area': './scroll-shadow',
  tag: './chip',
  counter: './number-input',
  list: './listbox',
  breadcrumb: './breadcrumbs',
  stack: './layout',
  grid: './layout',
  container: './layout',
  'aspect-ratio': './layout',
  languages: null,
  'browser-features': null,
  'testing-helpers': null,
  'list-benchmark': null,
  'umsystem-workflow': null,
  'chart-zoom': null,
  'chart-export': null,
  density: null,
  'motion-tokens': null,
  'chart-colorblind': null,
  icons: null,
  'native-tokens': null,
  'email-styles': null,
  'nextjs-guide': null,
  'nuxt-module': './nuxt',
  'sveltekit-guide': null,
  'angular-ng-add': null,
  'aspnet-razor-guide': null,
  'astro-guide': null,
  'cdn-standalone': null,
  'tanstack-form-recipe': null,
  'angular-signal-forms-recipe': null,
  'html-form-participation': null,
  'settings-showcase': null,
  'dashboard-showcase': null,
  'data-workbench': null,
}

const HEADING_TO_FRAMEWORK: Record<string, FrameworkId> = {
  'Web Components': 'web',
  Remix: 'remix',
  React: 'react',
  Vue: 'vue',
  Svelte: 'svelte',
  Solid: 'solid',
  Angular: 'angular',
}

export function resolveDocSlug(slug: string): string | null {
  if (slug.startsWith('screen-')) return null
  if (slug in DOC_SLUG_ALIASES) return DOC_SLUG_ALIASES[slug] ?? null
  return slug
}

/** Finds the catalog page of `docs/components/<docSlug>/`, or null when no page shows it. */
export function componentSlugForDoc(docSlug: string, hasComponent: (slug: string) => boolean): string | null {
  if (hasComponent(docSlug)) return docSlug
  return Object.keys(DOC_SLUG_ALIASES).find(slug => DOC_SLUG_ALIASES[slug] === docSlug && hasComponent(slug)) ?? null
}

export function resolveExportSubpath(slug: string): string | null {
  if (slug.startsWith('screen-')) return null
  if (slug in SUBPATH_ALIASES) return SUBPATH_ALIASES[slug] ?? null
  return `./${slug}`
}

/** Extract `import ...` statements from JS/TS or embedded HTML/Vue/Svelte `<script>` blocks. */
export function extractImportLines(code: string): string[] {
  const lines = code.split('\n')
  const imports: string[] = []
  let buffer: string[] | null = null

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (buffer) {
      buffer.push(trimmed)
      if (/\bfrom\s+['"][^'"]+['"]/.test(trimmed) || /^['"][^'"]+['"]/.test(trimmed)) {
        imports.push(buffer.join(' ').replace(/\s+/g, ' ').replace(/\{\s+/g, '{ ').replace(/\s+\}/g, ' }'))
        buffer = null
      }
      continue
    }
    if (!trimmed.startsWith('import ')) continue
    if (/^import\s+['"][^'"]+['"]/.test(trimmed) || /\bfrom\s+['"][^'"]+['"]/.test(trimmed)) {
      imports.push(trimmed)
    } else {
      buffer = [trimmed]
    }
  }

  return imports
}

export function parseComponentGuide(markdown: string): Partial<Record<FrameworkId, ParsedFrameworkGuide>> {
  const result: Partial<Record<FrameworkId, ParsedFrameworkGuide>> = {}
  const sections = markdown.split(/^## /m).slice(1)

  for (const section of sections) {
    const newline = section.indexOf('\n')
    const heading = (newline === -1 ? section : section.slice(0, newline)).trim()
    const framework = HEADING_TO_FRAMEWORK[heading]
    if (!framework) continue

    const body = newline === -1 ? '' : section.slice(newline + 1)
    const fence = /```([\w-]*)\n([\s\S]*?)```/.exec(body)
    if (!fence) continue

    const language = fence[1] || 'ts'
    const code = (fence[2] ?? '').trimEnd()
    const proseBeforeFence = body.slice(0, fence.index)

    result[framework] = {
      framework,
      language,
      code,
      imports: extractImportLines(code),
      fallback: proseBeforeFence.includes('This example uses the Web Component inside the framework'),
      registerWeb: proseBeforeFence.includes('Register the underlying Web Components'),
      vueCustomElement: proseBeforeFence.includes('isCustomElement'),
    }
  }

  return result
}

const HOOKS_GUIDE: Record<FrameworkId, ParsedFrameworkGuide> = {
  web: {
    framework: 'web',
    language: 'ts',
    code: `import { CopyController, createMediaQuery, Debouncer } from '@umstack/core'

const dark = createMediaQuery('(prefers-color-scheme: dark)')
const stop = dark.subscribe(matches => console.log('Dark mode:', matches))

const copier = new CopyController({ text: () => 'https://umstack.dev' })
await copier.copy()
stop()`,
    imports: ["import { CopyController, createMediaQuery, Debouncer } from '@umstack/core'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  remix: {
    framework: 'remix',
    language: 'tsx',
    code: `import { on, type Handle } from '@remix-run/component'
import { useDisclosure } from '@umstack/remix'

export function DetailsToggle(handle: Handle) {
  const { isOpen, toggle } = useDisclosure(handle)
  return () => (
    <button type="button" aria-expanded={isOpen()} mix={on('click', toggle)}>
      {isOpen() ? 'Hide' : 'Show'}
    </button>
  )
}`,
    imports: [
      "import { on, type Handle } from '@remix-run/component'",
      "import { useDisclosure } from '@umstack/remix'",
    ],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  react: {
    framework: 'react',
    language: 'tsx',
    code: `import { useDisclosure } from '@umstack/react'

export function DetailsToggle() {
  const { isOpen, toggle } = useDisclosure({ defaultOpen: false })
  return (
    <button type="button" aria-expanded={isOpen} onClick={toggle}>
      {isOpen ? 'Hide' : 'Show'}
    </button>
  )
}`,
    imports: ["import { useDisclosure } from '@umstack/react'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  vue: {
    framework: 'vue',
    language: 'vue',
    code: `<script setup lang="ts">
import { useDisclosure } from '@umstack/vue'

const { isOpen, toggle } = useDisclosure()
</script>

<template>
  <button type="button" :aria-expanded="isOpen" @click="toggle">
    {{ isOpen ? 'Hide' : 'Show' }}
  </button>
</template>`,
    imports: ["import { useDisclosure } from '@umstack/vue'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  svelte: {
    framework: 'svelte',
    language: 'svelte',
    code: `<script lang="ts">
import { useDisclosure } from '@umstack/svelte'

const disclosure = useDisclosure()
</script>

<button type="button" aria-expanded={$disclosure} onclick={disclosure.toggle}>
  {$disclosure ? 'Hide' : 'Show'}
</button>`,
    imports: ["import { useDisclosure } from '@umstack/svelte'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  solid: {
    framework: 'solid',
    language: 'tsx',
    code: `import { useDisclosure } from '@umstack/solid'

export function DetailsToggle() {
  const { isOpen, toggle } = useDisclosure()
  return (
    <button type="button" aria-expanded={isOpen()} onClick={toggle}>
      {isOpen() ? 'Hide' : 'Show'}
    </button>
  )
}`,
    imports: ["import { useDisclosure } from '@umstack/solid'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  angular: {
    framework: 'angular',
    language: 'ts',
    code: `import { Component } from '@angular/core'
import { injectDisclosure } from '@umstack/angular'

@Component({
  selector: 'app-details-toggle',
  template: \`
    <button
      type="button"
      [attr.aria-expanded]="disclosure.isOpen()"
      (click)="disclosure.toggle()"
    >
      {{ disclosure.isOpen() ? 'Hide' : 'Show' }}
    </button>
  \`,
})
export class DetailsToggle {
  readonly disclosure = injectDisclosure()
}`,
    imports: [
      "import { Component } from '@angular/core'",
      "import { injectDisclosure } from '@umstack/angular'",
    ],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
}

export function getHooksGuide(): Record<FrameworkId, ParsedFrameworkGuide> {
  return HOOKS_GUIDE
}

const TESTING_HELPERS_GUIDE: Record<FrameworkId, ParsedFrameworkGuide> = {
  web: {
    framework: 'web',
    language: 'ts',
    code: `import '@umstack/web'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

const root = document.createElement('div')
root.innerHTML = \`
  <um-select label="City" options='[{"value":"lviv","label":"Lviv"}]'></um-select>
  <um-calendar label="Event date" focused-value="2026-05-01"></um-calendar>
\`
document.body.append(root)

await chooseInSelect(root, 'Lviv', { label: 'City' })
await pickDate(root, '2026-06-15', { label: 'Event date' })`,
    imports: ["import '@umstack/web'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  remix: {
    framework: 'remix',
    language: 'tsx',
    code: `import { createRoot } from '@remix-run/component'
import { Calendar, Select } from '@umstack/remix'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

const root = createRoot(container)
root.render(
  <div>
    <Select label="City" options={[{ value: 'lviv', label: 'Lviv' }]} />
    <Calendar label="Event date" defaultFocusedValue="2026-05-01" />
  </div>,
)
root.flush()

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date', flush: () => root.flush() })`,
    imports: ["import { Calendar, Select } from '@umstack/remix'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  react: {
    framework: 'react',
    language: 'tsx',
    code: `import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Calendar, Select } from '@umstack/react'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

const root = createRoot(container)
await act(async () => {
  root.render(
    <>
      <Select label="City" options={[{ value: 'lviv', label: 'Lviv' }]} />
      <Calendar label="Event date" defaultFocusedValue="2026-05-01" />
    </>,
  )
})

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date' })`,
    imports: ["import { Calendar, Select } from '@umstack/react'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  vue: {
    framework: 'vue',
    language: 'ts',
    code: `import { createApp, h, nextTick } from 'vue'
import { Calendar, Select } from '@umstack/vue'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

const app = createApp({
  render: () => h('div', [
    h(Select, { label: 'City', options: [{ value: 'lviv', label: 'Lviv' }] }),
    h(Calendar, { label: 'Event date', defaultFocusedValue: '2026-05-01' }),
  ]),
})
app.mount(container)
await nextTick()

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date', flush: () => nextTick() })`,
    imports: ["import { Calendar, Select } from '@umstack/vue'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  svelte: {
    framework: 'svelte',
    language: 'ts',
    code: `import { flushSync, mount } from 'svelte'
import { Calendar, Select } from '@umstack/svelte'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

mount(Select, { target: container, props: { label: 'City', options: [{ value: 'lviv', label: 'Lviv' }] } })
mount(Calendar, { target: container, props: { label: 'Event date', defaultFocusedValue: '2026-05-01' } })
flushSync()

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date', flush: () => flushSync() })`,
    imports: ["import { Calendar, Select } from '@umstack/svelte'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  solid: {
    framework: 'solid',
    language: 'tsx',
    code: `import { render } from '@solidjs/web'
import { Calendar, Select } from '@umstack/solid'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

render(() => (
  <div>
    <Select label="City" options={[{ value: 'lviv', label: 'Lviv' }]} />
    <Calendar label="Event date" defaultFocusedValue="2026-05-01" />
  </div>
), container)

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date' })`,
    imports: ["import { Calendar, Select } from '@umstack/solid'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
  angular: {
    framework: 'angular',
    language: 'ts',
    code: `import { UmCalendar, UmSelect } from '@umstack/angular'
import { chooseInSelect, pickDate } from '@umstack/core/testing'

// Inside a zoneless or TestBed Angular test:
await chooseInSelect(hostElement, 'Lviv', { label: 'City', flush: () => app.tick() })
await pickDate(hostElement, '2026-06-15', { label: 'Event date', flush: () => app.tick() })`,
    imports: ["import { UmCalendar, UmSelect } from '@umstack/angular'", "import { chooseInSelect, pickDate } from '@umstack/core/testing'"],
    fallback: false,
    registerWeb: false,
    vueCustomElement: false,
  },
}

export function getTestingHelpersGuide(): Record<FrameworkId, ParsedFrameworkGuide> {
  return TESTING_HELPERS_GUIDE
}

/**
 * Format the verified import snippet for a framework + component.
 * Prefers the parsed guide's `@umstack/*` imports; falls back to package manifest exports.
 */
export function buildImportSnippet(
  slug: string,
  framework: FrameworkId,
  packageName: string,
  availableExports: readonly string[],
  parsed?: ParsedFrameworkGuide,
): string {
  if (parsed && parsed.imports.length > 0) {
    const libraryImports = parsed.imports.filter(line => line.includes('@umstack/'))
    if (libraryImports.length > 0) return libraryImports.join('\n')
  }

  if (slug === 'hooks') {
    if (framework === 'web') return "import { CopyController, createMediaQuery } from '@umstack/core'"
    if (framework === 'angular') return "import { injectDisclosure } from '@umstack/angular'"
    return `import { useDisclosure } from '${packageName}'`
  }

  if (slug === 'languages') {
    return "import { amountInWords, convertKeyboardLayout, formatPlural, pseudolocalize, sortUkrainian, transliterateUkrainian } from '@umstack/core'"
  }

  if (slug === 'testing-helpers') {
    return "import { chooseInSelect, pickDate, selectTab } from '@umstack/core/testing'"
  }

  const subpath = resolveExportSubpath(slug)
  const hasSubpath = subpath !== null && availableExports.includes(subpath)

  if (framework === 'web') {
    return hasSubpath ? `import '${packageName}/${subpath.slice(2)}'` : `import '${packageName}'`
  }

  if (slug === 'umsystem-workflow') {
    const names = ['Form', 'Input', 'Button', 'Tabs', 'Card'].map(name => framework === 'angular' ? `Um${name}` : name)
    return `import '@umstack/core/css'\nimport { ${names.join(', ')} } from '${packageName}'`
  }

  if (slug === 'settings-showcase') {
    const names = ['Tabs', 'Switch', 'Select', 'Input', 'Slider', 'Alert', 'Badge', 'Button'].map(name => framework === 'angular' ? `Um${name}` : name)
    return `import '@umstack/core/css'\nimport { ${names.join(', ')} } from '${packageName}'`
  }

  if (slug === 'dashboard-showcase') {
    const names = ['Stat', 'LineChart', 'BarChart', 'DonutChart', 'Sparkline', 'Progress', 'Chip', 'Button'].map(name => framework === 'angular' ? `Um${name}` : name)
    return `import '@umstack/core/css'\nimport { ${names.join(', ')} } from '${packageName}'`
  }

  if (slug === 'data-workbench') {
    const names = ['SearchInput', 'Select', 'Checkbox', 'Table', 'Pagination', 'EmptyState', 'Badge', 'Button'].map(name => framework === 'angular' ? `Um${name}` : name)
    return `import '@umstack/core/css'\nimport { ${names.join(', ')} } from '${packageName}'`
  }

  return `import '@umstack/core/css'\nimport '${packageName}'`
}

/** Return the verified package subpath specifier (e.g. `@umstack/react/button`) when exported. */
export function getVerifiedSubpath(
  slug: string,
  packageName: string,
  availableExports: readonly string[],
): string | null {
  const subpath = resolveExportSubpath(slug)
  if (!subpath || !availableExports.includes(subpath)) return null
  return `${packageName}/${subpath.slice(2)}`
}
