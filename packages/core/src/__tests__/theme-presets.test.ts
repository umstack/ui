import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateRuntimeTheme } from '../runtime-theme.js'
import { createPresetTheme, formatPresetThemeCss, themePreset, themePresetIds, type ThemePresetId } from '../theme-presets.js'

const directory = join(import.meta.dirname, '../css/themes')

describe('theme presets', () => {
  it.each(themePresetIds)('%s passes its contrast limit and is a valid runtime theme', id => {
    const theme = createPresetTheme(id)
    expect(theme.audit.failures).toEqual([])
    expect(theme.audit.minRatio).toBeGreaterThanOrEqual(themePreset(id).minContrast)
    expect(validateRuntimeTheme(theme)).toMatchObject({ valid: true, errors: [], theme: { id, shared: theme.shared } })
  })

  it('has one committed stylesheet for each preset, with the values of the source', () => {
    expect(readdirSync(directory).sort()).toEqual(themePresetIds.map(id => `${id}.css`).sort())
    const { exports } = JSON.parse(readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8'))
    expect(Object.keys(exports).filter(key => key.startsWith('./css/themes/'))).toEqual(themePresetIds.map(id => `./css/themes/${id}`))
    for (const id of themePresetIds) {
      const css = readFileSync(join(directory, `${id}.css`), 'utf8')
      expect(css.slice(css.indexOf('\n') + 1), 'Run `pnpm css:themes`').toBe(`${formatPresetThemeCss(id)}\n`)
    }
  })

  it('asks for more contrast in the high contrast theme only', () => {
    expect(themePresetIds.filter(id => themePreset(id).minContrast >= 7)).toEqual(['contrast'])
  })

  it('keeps a scoped theme inside its scope, corners included', () => {
    const css = formatPresetThemeCss('rose', { scopeSelector: ' .checkout ' })
    expect(css).toMatch(/^\.checkout,\n\.checkout :is\(\[data-theme\], \.light, \.dark\) \{\n {2}--um-radius-small: 14px;/)
    expect(css).not.toContain(':root')
    expect(formatPresetThemeCss('rose', { scopeSelector: '.a, .b' })).toMatch(/^:is\(\.a, \.b\),/)
  })

  it.each(['toString', 'missing'])('rejects the unknown name %s', id => {
    expect(() => createPresetTheme(id as ThemePresetId)).toThrow('Unknown theme preset')
  })
})
