import { describe, expect, it } from 'vitest'
import * as vuePackage from '../src/index.js'
import umstackNuxtModule, {
  resolveUmstackNuxtOptions,
  toKebabCase,
  umstackNuxtComponents,
  umstackNuxtComposables,
  type NuxtComponentRegistration,
  type NuxtImportPreset,
  type NuxtImportRegistration,
  type NuxtLike,
  type UmstackNuxtOptions,
} from '../src/nuxt.js'

function createFakeNuxt(umstack?: UmstackNuxtOptions) {
  const hooks = new Map<string, ((...args: any[]) => void)[]>()
  const nuxt: NuxtLike = {
    options: {
      css: [],
      build: { transpile: [] },
      ...(umstack ? { umstack } : {}),
    },
    hook(name, callback) {
      const list = hooks.get(name)
      if (list) list.push(callback)
      else hooks.set(name, [callback])
    },
  }
  return {
    nuxt,
    runComponentsExtend(initial: NuxtComponentRegistration[] = []) {
      const list = [...initial]
      for (const callback of hooks.get('components:extend') ?? []) callback(list)
      return list
    },
    /** Runs the hooks in Nuxt's order. `later` stands for presets other modules add after ours. */
    runImportsExtend(initial: NuxtImportRegistration[] = [], presets: NuxtImportPreset[] = [], later: NuxtImportPreset[] = []) {
      const sources = [...presets]
      for (const callback of hooks.get('imports:sources') ?? []) callback(sources)
      sources.push(...later)
      const list = [...initial]
      for (const callback of hooks.get('imports:extend') ?? []) callback(list)
      return list
    },
  }
}

describe('@umstack/vue/nuxt Nuxt 4 auto-import module (Item 709)', () => {
  it('exposes Nuxt 4 compatible module metadata and option resolution', () => {
    expect(umstackNuxtModule.meta).toEqual({
      name: '@umstack/vue/nuxt',
      configKey: 'umstack',
      compatibility: { nuxt: '>=4.0.0' },
    })
    expect(umstackNuxtModule.getMeta()).toEqual(umstackNuxtModule.meta)

    const { nuxt } = createFakeNuxt({ prefix: 'Ui', css: false })
    expect(resolveUmstackNuxtOptions({ css: true }, nuxt)).toEqual({
      prefix: 'Ui',
      css: true,
      composables: true,
      include: undefined,
      exclude: [],
    })
  })

  it('automatically discovers every public Vue component exported by @umstack/vue', () => {
    const manifestNames = new Set(umstackNuxtComponents.map(item => item.name))
    const exportedComponentNames = Object.entries(vuePackage)
      .filter(([name, value]) => /^[A-Z]/.test(name) && value != null && (typeof value === 'object' || typeof value === 'function'))
      .map(([name]) => name)

    expect(exportedComponentNames.length).toBeGreaterThan(50)
    const missing = exportedComponentNames.filter(name => !manifestNames.has(name))
    expect(missing).toEqual([])
    // Nothing else may be registered: a constant or class would become a broken component tag.
    expect([...manifestNames].filter(name => !exportedComponentNames.includes(name))).toEqual([])
  })

  it('registers components with tree-shakeable subpaths, kebab names, CSS, transpile, and composables', () => {
    const harness = createFakeNuxt()
    umstackNuxtModule(undefined, harness.nuxt)

    expect(harness.nuxt.options.css).toEqual(['@umstack/core/css'])
    expect(harness.nuxt.options.build?.transpile).toEqual(['@umstack/vue', '@umstack/core'])

    const components = harness.runComponentsExtend()
    const byName = new Map(components.map(item => [item.pascalName, item]))

    expect(byName.get('UmButton')).toMatchObject({
      pascalName: 'UmButton',
      kebabName: 'um-button',
      export: 'Button',
      filePath: '@umstack/vue/button',
    })
    expect(byName.get('UmInputOTP')).toMatchObject({
      pascalName: 'UmInputOTP',
      kebabName: 'um-input-otp',
      export: 'InputOTP',
      filePath: '@umstack/vue/input-otp',
    })
    expect(byName.get('UmModalHeader')).toMatchObject({
      pascalName: 'UmModalHeader',
      kebabName: 'um-modal-header',
      export: 'ModalHeader',
      filePath: '@umstack/vue/modal',
    })

    const imports = harness.runImportsExtend()
    const importByName = new Map(imports.map(item => [item.name, item]))
    expect(importByName.get('useDisclosure')).toEqual({
      name: 'useDisclosure',
      as: 'useDisclosure',
      from: '@umstack/vue/hooks',
    })
    expect(importByName.get('useToast')).toEqual({
      name: 'useToast',
      as: 'useToast',
      from: '@umstack/vue/toast',
    })
    expect(umstackNuxtComposables.length).toBeGreaterThanOrEqual(8)
  })

  it('keeps the composables that Nuxt itself auto-imports and adds ours under a prefixed name', () => {
    const harness = createFakeNuxt()
    umstackNuxtModule(undefined, harness.nuxt)

    const imports = harness.runImportsExtend([], [{ imports: ['useAnnouncer', 'useState'] }], [
      { imports: [{ name: 'copy', as: 'useCopy' }, { imports: ['useHotkey'] }] },
    ])
    const names = imports.map(item => item.as)
    expect(names).not.toContain('useAnnouncer')
    expect(names).not.toContain('useCopy')
    expect(names).not.toContain('useHotkey')
    expect(imports).toContainEqual({ name: 'useAnnouncer', as: 'useUmAnnouncer', from: '@umstack/vue/hooks' })
    expect(names).toContain('useUmCopy')
    expect(names).toContain('useUmHotkey')
    expect(names).toContain('useDisclosure')
  })

  it('supports empty or custom prefix, include/exclude filters, and disabling CSS or composables', () => {
    const harness = createFakeNuxt({
      prefix: '',
      css: false,
      composables: false,
      include: ['Button', 'Input', 'Select'],
      exclude: ['Select'],
    })
    umstackNuxtModule(undefined, harness.nuxt)

    expect(harness.nuxt.options.css).toEqual([])
    const components = harness.runComponentsExtend()
    expect(components.map(item => item.pascalName)).toEqual(['Button', 'Input'])
    expect(components.map(item => item.kebabName)).toEqual(['button', 'input'])
    expect(harness.runImportsExtend()).toEqual([])
  })

  it('preserves user-defined components with the same name and avoids duplicate CSS/transpile entries', () => {
    const harness = createFakeNuxt()
    umstackNuxtModule(undefined, harness.nuxt)
    umstackNuxtModule(undefined, harness.nuxt)

    expect(harness.nuxt.options.css).toEqual(['@umstack/core/css'])
    expect(harness.nuxt.options.build?.transpile).toEqual(['@umstack/vue', '@umstack/core'])

    const customButton: NuxtComponentRegistration = {
      pascalName: 'UmButton',
      kebabName: 'um-button',
      export: 'default',
      filePath: '~/components/UmButton.vue',
      shortPath: 'components/UmButton.vue',
      chunkName: 'components/um-button',
      prefetch: false,
      preload: false,
    }
    const components = harness.runComponentsExtend([customButton])
    const buttons = components.filter(item => item.pascalName === 'UmButton')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]!.filePath).toBe('~/components/UmButton.vue')
  })

  it('converts PascalCase and acronyms to kebab-case cleanly', () => {
    expect(toKebabCase('UmButton')).toBe('um-button')
    expect(toKebabCase('UmInputOTP')).toBe('um-input-otp')
    expect(toKebabCase('UmDatePicker')).toBe('um-date-picker')
    expect(toKebabCase('Button')).toBe('button')
  })
})
