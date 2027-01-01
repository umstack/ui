import { createIconElement, iconChevronLeft } from '@umstack/icons'
import {
  applyRuntimeTheme,
  applyTextSize,
  createPresetTheme,
  createTextSizePreference,
  formatGeneratedThemeCss,
  generateThemeFromBrand,
  previewFigmaTokenImport,
  renderRuntimeThemeInitScript,
  renderRuntimeThemeStyle,
  textSizes,
  themePreset,
  themePresetIds,
  validateRuntimeTheme,
  type AppliedRuntimeThemeHandle,
  type BrandHarmony,
  type GeneratedTheme,
  type RuntimeThemeInput,
  type TextSize,
  type ThemePresetId,
  type ValidatedRuntimeTheme,
} from '@umstack/core'
import themeCss from '../../../packages/core/src/css/theme.css?raw'
import preflightCss from '../../../packages/core/src/css/preflight.css?raw'
import { copyTextToClipboard } from '../clipboard'
import { normalizeHex, parseColor, toHex } from '../theme-color'
import {
  createDraft, isDefaultDraft, minimumContrast, parseFonts, schemes, ThemeModel,
  type ColorPair, type ResolvedColors, type Scheme, type SizeToken,
} from '../theme-model'
import { readSavedTheme, themeHash, ThemePersistence } from '../theme-persistence'
import { themePreviewMarkup } from '../theme-preview'
import { readDefaultFont, readThemeTokens } from '../theme-tokens'
import { clear, el } from '../ui'
import { themeText as t, tokenLabel } from './theme-builder-messages'
import './theme-builder.css'

function parseHslOrHex(value: string): string | null {
  const rgb = parseColor(value)
  return rgb ? toHex(rgb) : null
}

const model = new ThemeModel(readThemeTokens(themeCss))
const defaultFont = readDefaultFont(preflightCss)

type Colors = Record<Scheme, ResolvedColors>

/** `encoded` is the theme in the page address; without one the last saved theme opens. */
export function renderThemeBuilder(container: HTMLElement, encoded?: string): () => void {
  clear(container)
  const getStorage = () => window.localStorage
  const persistence = new ThemePersistence({ location: window.location, history: window.history, getStorage })
  const opened = model.decode(encoded ?? readSavedTheme({ getStorage }))
  let draft = opened.draft
  let beforeReset: typeof draft | null = null
  const textSizePref = createTextSizePreference({ storageKey: 'umstack.playground.text-size', target: null })
  let activeTextSize: TextSize = textSizePref.get()

  /** Lies over the draft in the previews and is not part of it. An edit ends it, so the edit is visible. */
  let customerTheme: ValidatedRuntimeTheme | null = null
  const status = el('p', { className: 'theme-builder__status', role: 'status' })

  /** Each control registers how to show the current draft; `update` runs them all. */
  const views: ((colors: Colors) => void)[] = []

  function update() {
    const colors = { light: model.resolve(draft, 'light'), dark: model.resolve(draft, 'dark') }
    for (const view of views) view(colors)
  }

  function edit(change: () => void) {
    change()
    customerTheme = null
    beforeReset = null
    status.textContent = ''
    update()
    persistence.save(model.encode(draft))
  }

  function resetButton(field: string, focusTarget: () => HTMLElement | null, reset: () => void) {
    const button = el('um-button', {
      size: 'sm', variant: 'light', 'icon-only': '', disabled: '',
      'aria-label': t('reset', { field }), title: t('reset', { field }),
      onClick: () => {
        // The button turns itself off, so keep focus on the value it reset.
        focusTarget()?.focus()
        edit(reset)
      },
    }, '↺')
    return { button, show: (changed: boolean) => { button.toggleAttribute('disabled', !changed) } }
  }

  /** A text field that applies valid input while typing and explains invalid input afterwards. */
  function textField(attributes: Record<string, string>, invalid: string, apply: (value: string) => boolean) {
    const host = el('um-input', { size: 'sm', variant: 'bordered', clearable: 'false', autocomplete: 'off', ...attributes })
    const input = () => host.querySelector('input')
    let shown = ''
    host.addEventListener('um-value-change', () => {
      if (apply(input()?.value ?? '')) host.removeAttribute('error-message')
    })
    host.addEventListener('change', () => {
      const field = input()
      if (!field) return
      if (apply(field.value)) field.value = shown
      else host.setAttribute('error-message', invalid)
    })
    return {
      host,
      input,
      show(value: string, force = false) {
        const changed = value !== shown
        shown = value
        const field = input()
        if (!field) return
        // Do not rewrite what someone is typing, and keep an entry that still has an error.
        const typing = document.activeElement === field && !force
        if (typing || (host.hasAttribute('error-message') && !changed && !force)) return
        field.value = value
        host.removeAttribute('error-message')
      },
    }
  }

  function colorField(scheme: Scheme, name: string, pairName: string, label: string): HTMLElement {
    const field = `${label}, ${tokenLabel(pairName)}, ${t(scheme)}`
    const set = (value: string) => {
      if (!normalizeHex(value)) return false
      edit(() => model.setColor(draft, scheme, name, value))
      return true
    }
    const text = textField({ label, 'aria-label': field, maxlength: '7', spellcheck: 'false' }, t('invalidColor'), set)
    const picker = el('input', {
      type: 'color', className: 'theme-builder__picker', 'aria-label': t('picker', { field }),
      onInput: (event: Event) => { set((event.target as HTMLInputElement).value) },
    }) as HTMLInputElement
    let resetting = false
    const reset = resetButton(field, text.input, () => {
      resetting = true
      draft.colors[scheme].delete(name)
    })
    views.push((colors) => {
      const value = colors[scheme].hex(name)
      picker.value = value
      text.show(value, resetting)
      resetting = false
      reset.show(draft.colors[scheme].has(name))
    })
    return el('div', { className: 'theme-builder__field' }, picker, text.host, reset.button)
  }

  function contrastLine(scheme: Scheme, label: string, first: string, second: string): HTMLElement {
    const result = el('span', { className: 'theme-builder__ratio' })
    views.push((colors) => {
      const ratio = colors[scheme].contrast(first, second)
      const passes = ratio >= minimumContrast
      // Round down, so a ratio just below the limit never reads as the limit.
      result.textContent = t(passes ? 'pass' : 'fail', { ratio: (Math.floor(ratio * 100) / 100).toFixed(2) })
      result.dataset.passes = String(passes)
    })
    return el('p', { className: 'theme-builder__contrast' }, `${label}: `, result)
  }

  function pairCard(pair: ColorPair): HTMLElement {
    return el('section', { className: 'theme-builder__pair' },
      el('h3', null, tokenLabel(pair.name)),
      el('div', { className: 'theme-builder__schemes' }, ...schemes.map(scheme =>
        el('div', null,
          el('h4', null, t(scheme)),
          colorField(scheme, pair.name, pair.name, t('color')),
          colorField(scheme, pair.text, pair.name, t('text')),
          contrastLine(scheme, t('onColor'), pair.text, pair.name),
          pair.labelShade ? contrastLine(scheme, t('asLabel'), pair.labelShade, 'background') : null,
        ))))
  }

  function sizeField(token: SizeToken, groupName: string, size: string): HTMLElement {
    const slider = el('um-slider', {
      label: `${tokenLabel(size)} (${token.unit})`, 'aria-label': `${tokenLabel(size)} (${token.unit}), ${groupName}`,
      min: token.min, max: token.max, step: token.step, value: token.value, 'show-value': '', size: 'sm',
    }) as HTMLElement & { value: number }
    slider.addEventListener('um-change', (event) => {
      const { value } = (event as CustomEvent<{ value: number }>).detail
      edit(() => model.setSize(draft, token.name, value))
    })
    const reset = resetButton(`${groupName}, ${tokenLabel(size)}`, () => slider.querySelector('input'), () => {
      draft.sizes.delete(token.name)
    })
    views.push(() => {
      const value = draft.sizes.get(token.name) ?? token.value
      if (slider.value !== value) slider.value = value
      reset.show(draft.sizes.has(token.name))
    })
    return el('div', { className: 'theme-builder__field' }, slider, reset.button)
  }

  function fontField(): HTMLElement {
    const text = textField({ label: t('fontLabel'), description: t('fontHint'), placeholder: defaultFont, spellcheck: 'false' },
      t('invalidFont'), (value) => {
        const fonts = parseFonts(value)
        if (!fonts) return false
        edit(() => { draft.fonts = fonts })
        return true
      })
    let resetting = false
    const reset = resetButton(t('fontLabel'), text.input, () => {
      resetting = true
      draft.fonts = []
    })
    views.push(() => {
      text.show(draft.fonts.join(', '), resetting)
      resetting = false
      reset.show(draft.fonts.length > 0)
    })
    return el('div', { className: 'theme-builder__field theme-builder__field--font' }, text.host, reset.button)
  }

  function shadesSwitch(): HTMLElement {
    const toggle = el('um-switch', { size: 'sm' }, t('shades')) as HTMLElement & { checked: boolean }
    toggle.addEventListener('um-change', () => { edit(() => { draft.shades = toggle.checked }) })
    views.push(() => { toggle.checked = draft.shades })
    return el('div', { className: 'theme-builder__shades' }, toggle, el('p', null, t('shadesHint')))
  }

  function previewPane(scheme: Scheme): HTMLElement {
    const pane = el('section', { className: 'theme-preview', 'data-theme': scheme, 'aria-label': `${t('preview')}: ${t(scheme)}` })
    pane.innerHTML = themePreviewMarkup(scheme)
    pane.prepend(el('h3', null, t(scheme)))
    pane.style.setProperty('--theme-preview-font', defaultFont)
    let applied: string[] = []
    let customer: AppliedRuntimeThemeHandle | undefined
    views.push((colors) => {
      customer?.dispose()
      customer = undefined
      // setProperty takes one value, so nothing here can add another rule or property.
      const next = new Map([...model.sharedOverrides(draft), ...colors[scheme].overrides])
      for (const name of applied) if (!next.has(name)) pane.style.removeProperty(`--um-${name}`)
      for (const [name, value] of next) pane.style.setProperty(`--um-${name}`, value)
      applied = [...next.keys()]
      applyTextSize(pane, activeTextSize)
      if (customerTheme) customer = applyRuntimeTheme(customerTheme, { target: pane, scheme })
    })
    return pane
  }

  function contrastSummary(): HTMLElement {
    const summary = el('p', { className: 'theme-builder__summary', role: 'status' })
    views.push((colors) => {
      const failing = schemes.flatMap(scheme => model.pairs.flatMap(pair => [
        colors[scheme].contrast(pair.text, pair.name),
        ...(pair.labelShade ? [colors[scheme].contrast(pair.labelShade, 'background')] : []),
      ])).filter(ratio => ratio < minimumContrast).length
      const message = failing ? t('someFail', { count: failing }) : t('allPass')
      if (summary.textContent !== message) summary.textContent = message
      summary.dataset.passes = String(failing === 0)
    })
    return summary
  }

  function output(): HTMLElement {
    const code = el('code')
    const copy = async (text: string, done: string, failed: string) => {
      status.textContent = await copyTextToClipboard(text) ? done : failed
    }
    const copyCss = el('um-button', {
      color: 'primary', size: 'sm', onClick: () => copy(model.toCss(draft), t('copiedCss'), t('copyFailed')),
    }, t('copyCss'))
    const copyLink = el('um-button', {
      size: 'sm',
      onClick: () => {
        persistence.flush()
        const { origin, pathname, search } = window.location
        return copy(`${origin}${pathname}${search}${themeHash(model.encode(draft))}`, t('copiedLink'), t('copyLinkFailed'))
      },
    }, t('copyLink'))
    const resetLabel = el('span')
    const resetAll = el('um-button', {
      size: 'sm', variant: 'bordered',
      onClick: () => {
        const restored = beforeReset
        const previous = draft
        edit(() => { draft = restored ?? createDraft() })
        beforeReset = restored ? null : previous
        update()
        status.textContent = t(restored ? 'resetUndone' : 'wasReset')
      },
    }, resetLabel)
    views.push(() => {
      const css = model.toCss(draft)
      code.textContent = css || t('cssEmpty')
      copyCss.toggleAttribute('disabled', !css)
      resetLabel.textContent = t(beforeReset ? 'undoReset' : 'resetAll')
      resetAll.toggleAttribute('disabled', !beforeReset && isDefaultDraft(draft))
    })
    return el('section', { className: 'theme-builder__output' },
      el('h2', null, t('css')), el('p', null, t('cssHint')),
      el('pre', { tabindex: '0', 'aria-label': t('css') }, code),
      el('div', { className: 'theme-builder__actions' }, copyCss, copyLink, resetAll),
      status)
  }

  /** Puts the colour pairs of a whole theme into the draft. The draft makes its own shades of them. */
  function useGeneratedColors(theme: GeneratedTheme): void {
    draft.shades = true
    for (const scheme of schemes) {
      for (const name of model.pairs.flatMap(pair => [pair.name, pair.text])) {
        const value = theme[scheme][name]
        const color = value && !value.startsWith('var(') ? parseHslOrHex(value) : null
        if (color) model.setColor(draft, scheme, name, color)
      }
    }
  }

  function readyThemesCard(): HTMLElement {
    const report = el('p', { className: 'theme-builder__contrast', role: 'status' })
    const code = el('code')
    const example = el('div', { className: 'theme-builder__mini-code', role: 'region', tabindex: '0', 'aria-label': t('readyCode'), hidden: '' }, code)
    const choose = (id: ThemePresetId) => {
      const theme = createPresetTheme(id)
      const previous = isDefaultDraft(draft) ? null : draft
      edit(() => {
        draft = createDraft()
        useGeneratedColors(theme)
        for (const [name, value] of Object.entries(theme.shared)) model.setSize(draft, name, parseFloat(value))
      })
      // A ready theme replaces the whole draft, so the earlier one can be brought back.
      beforeReset = previous
      update()
      code.textContent = `import '@umstack/core/css'\nimport '@umstack/core/css/themes/${id}'`
      example.hidden = false
      report.textContent = t('readyChosen', { name: t(`ready_${id}`), ratio: (Math.floor(theme.audit.minRatio * 100) / 100).toFixed(2) })
    }
    return el('section', { className: 'theme-builder__pair' },
      el('h3', null, t('readyTitle')),
      el('p', { className: 'theme-builder__hint' }, t('readyHint')),
      el('div', { className: 'theme-builder__actions' }, ...themePresetIds.map(id => {
        const swatch = el('span', { className: 'theme-builder__swatch', 'aria-hidden': 'true' })
        swatch.style.backgroundColor = themePreset(id).brand
        return el('um-button', { size: 'sm', variant: 'bordered', onClick: () => choose(id) }, swatch, t(`ready_${id}`))
      })),
      report, example)
  }

  function brandGeneratorCard(): HTMLElement {
    let brandHex = '#0f766e'
    let harmony: BrandHarmony = 'analogous'
    const picker = el('input', {
      type: 'color',
      value: brandHex,
      className: 'theme-builder__picker',
      'aria-label': t('brandColorLabel'),
      onInput: (event: Event) => {
        brandHex = (event.target as HTMLInputElement).value
        hexInput.value = brandHex
      },
    }) as HTMLInputElement
    const hexInput = el('input', {
      type: 'text',
      value: brandHex,
      maxLength: 7,
      className: 'theme-builder__text-input',
      'aria-label': `${t('brandColorLabel')} hex`,
      onInput: (event: Event) => {
        const normalized = normalizeHex((event.target as HTMLInputElement).value)
        if (normalized) {
          brandHex = normalized
          picker.value = normalized
        }
      },
    }) as HTMLInputElement
    const harmonySelect = el('select', {
      className: 'theme-builder__select',
      'aria-label': t('harmonyLabel'),
      onChange: (event: Event) => {
        harmony = (event.target as HTMLSelectElement).value as BrandHarmony
      },
    },
      el('option', { value: 'analogous' }, t('harmonyAnalogous')),
      el('option', { value: 'complementary' }, t('harmonyComplementary')),
      el('option', { value: 'triadic' }, t('harmonyTriadic')),
    ) as HTMLSelectElement
    const report = el('p', { className: 'theme-builder__contrast', role: 'status' })
    let generatedTheme: GeneratedTheme | undefined
    // The draft holds colour pairs and makes its own shades. This is the theme that was checked.
    const copyGenerated = el('um-button', {
      size: 'sm', variant: 'bordered', disabled: '',
      onClick: async () => {
        if (!generatedTheme) return
        report.textContent = await copyTextToClipboard(formatGeneratedThemeCss(generatedTheme)) ? t('copiedCss') : t('copyFailed')
      },
    }, t('brandCopyCss'))
    const generateBtn = el('um-button', {
      size: 'sm',
      color: 'primary',
      onClick: () => {
        const normalized = normalizeHex(hexInput.value) ?? brandHex
        const generated = generateThemeFromBrand(normalized, { harmony })
        edit(() => useGeneratedColors(generated))
        generatedTheme = generated
        copyGenerated.removeAttribute('disabled')
        const { audit } = generated
        report.textContent = t(audit.passes ? 'brandGenerated' : 'brandGeneratedFail', {
          color: generated.brand,
          count: audit.passes ? audit.light.length + audit.dark.length : audit.failures.length,
          ratio: (Math.floor(generated.audit.minRatio * 100) / 100).toFixed(2),
        })
      },
    }, t('generateTheme'))
    return el('section', { className: 'theme-builder__pair' },
      el('h3', null, t('brandGenTitle')),
      el('p', { className: 'theme-builder__hint' }, t('brandGenHint')),
      el('div', { className: 'theme-builder__inline' }, picker, hexInput, harmonySelect, generateBtn, copyGenerated),
      report,
    )
  }

  function textSizeCard(): HTMLElement {
    const labels: Record<TextSize, string> = {
      sm: t('textSizeSm'),
      md: t('textSizeMd'),
      lg: t('textSizeLg'),
      xl: t('textSizeXl'),
    }
    const select = el('select', {
      className: 'theme-builder__select',
      'aria-label': t('textSizeLabel'),
      onChange: (event: Event) => {
        activeTextSize = (event.target as HTMLSelectElement).value as TextSize
        textSizePref.set(activeTextSize)
        update()
      },
    }, ...textSizes.map(size => el('option', { value: size }, labels[size]))) as HTMLSelectElement
    views.push(() => {
      if (select.value !== activeTextSize) select.value = activeTextSize
    })
    return el('section', { className: 'theme-builder__pair' },
      el('h3', null, t('textSizeTitle')),
      el('p', { className: 'theme-builder__hint' }, t('textSizeHint')),
      select,
    )
  }

  function runtimeAndFigmaPanel(): HTMLElement[] {
    const presets: Record<'acme' | 'verdant', RuntimeThemeInput> = {
      acme: {
        id: 'acme-fintech',
        light: { primary: '#1d4ed8', 'primary-foreground': '#ffffff', secondary: '#0f766e', 'secondary-foreground': '#ffffff' },
        dark: { primary: '#60a5fa', 'primary-foreground': '#000000', secondary: '#2dd4bf', 'secondary-foreground': '#000000' },
        shared: { 'radius-small': '4px', 'radius-medium': '6px', 'radius-large': '8px' },
        density: 'compact',
      },
      verdant: {
        id: 'verdant-health',
        light: { primary: '#047857', 'primary-foreground': '#ffffff', secondary: '#0369a1', 'secondary-foreground': '#ffffff' },
        dark: { primary: '#34d399', 'primary-foreground': '#000000', secondary: '#38bdf8', 'secondary-foreground': '#000000' },
        shared: { 'radius-small': '12px', 'radius-medium': '16px', 'radius-large': '20px' },
        density: 'comfortable',
      },
    }
    const tenantInput = el('textarea', {
      className: 'theme-builder__textarea',
      rows: '6',
      'aria-label': t('tenantJsonLabel'),
      value: JSON.stringify(presets.acme, null, 2),
    }) as HTMLTextAreaElement
    tenantInput.value = JSON.stringify(presets.acme, null, 2)
    const tenantReport = el('p', { className: 'theme-builder__contrast', role: 'status' })
    const ssrCode = el('code')
    const removeTenant = el('um-button', {
      size: 'sm', variant: 'bordered', disabled: '',
      onClick: () => {
        customerTheme = null
        update()
      },
    }, t('tenantRemove'))
    views.push(() => {
      if (!customerTheme && !removeTenant.hasAttribute('disabled')) {
        ssrCode.textContent = ''
        tenantReport.textContent = t('tenantRemoved')
      }
      removeTenant.toggleAttribute('disabled', !customerTheme)
    })
    const applyTenant = (raw: RuntimeThemeInput) => {
      const checked = validateRuntimeTheme(raw)
      customerTheme = checked.theme
      update()
      ssrCode.textContent = `<style id="um-runtime-theme">\n${renderRuntimeThemeStyle(checked.theme, { scoped: true })}\n</style>\n<script>${renderRuntimeThemeInitScript()}</script>`
      tenantReport.textContent = checked.errors.length
        ? `${t('tenantApplied', { id: checked.theme.id ?? 'custom' })} ${t('tenantErrors', { count: checked.errors.length })}`
        : t('tenantApplied', { id: checked.theme.id ?? 'custom' })
    }
    const tenantCard = el('section', { className: 'theme-builder__pair' },
      el('h3', null, t('tenantTitle')),
      el('p', { className: 'theme-builder__hint' }, t('tenantHint')),
      el('div', { className: 'theme-builder__actions' },
        el('um-button', {
          size: 'sm', variant: 'bordered',
          onClick: () => { tenantInput.value = JSON.stringify(presets.acme, null, 2); applyTenant(presets.acme) },
        }, 'Acme FinTech'),
        el('um-button', {
          size: 'sm', variant: 'bordered',
          onClick: () => { tenantInput.value = JSON.stringify(presets.verdant, null, 2); applyTenant(presets.verdant) },
        }, 'Verdant Health'),
      ),
      tenantInput,
      el('div', { className: 'theme-builder__actions' },
        el('um-button', {
          size: 'sm', color: 'primary',
          onClick: () => {
            try {
              applyTenant(JSON.parse(tenantInput.value) as RuntimeThemeInput)
            } catch {
              tenantReport.textContent = t('figmaInvalidJson')
            }
          },
        }, t('tenantApply')),
        removeTenant,
      ),
      tenantReport,
      el('div', { className: 'theme-builder__mini-code', role: 'region', tabindex: '0', 'aria-label': t('tenantSsrLabel') }, ssrCode),
    )

    // Item 683: Figma token import preview & validation
    const sampleFigma = JSON.stringify({
      color: {
        primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [0.0588, 0.4627, 0.4314], alpha: 1, hex: '#0F766E' } },
      },
      dimension: {
        'radius-medium': { $type: 'dimension', $value: { value: 16, unit: 'px' } },
      },
    }, null, 2)
    const figmaInput = el('textarea', {
      className: 'theme-builder__textarea',
      rows: '6',
      'aria-label': t('figmaJsonLabel'),
    }) as HTMLTextAreaElement
    figmaInput.value = sampleFigma
    const figmaSummary = el('p', { className: 'theme-builder__contrast', role: 'status' })
    const figmaDiffList = el('ul', { className: 'theme-builder__diff-list' })
    let lastPreview: ReturnType<typeof previewFigmaTokenImport> | null = null
    // Changed text needs a new check before it can be applied.
    figmaInput.addEventListener('input', () => { lastPreview = null })
    const runFigmaPreview = () => {
      try {
        const parsed = JSON.parse(figmaInput.value) as unknown
        lastPreview = previewFigmaTokenImport(themeCss, { light: parsed })
        figmaSummary.textContent = lastPreview.changes.length === 0 && lastPreview.errors.length === 0
          ? t('figmaNoChanges')
          : t('figmaDiffSummary', {
            changed: lastPreview.changes.length,
            unchanged: lastPreview.unchangedCount,
            errors: lastPreview.errors.length,
            warnings: lastPreview.warnings.length,
          })
        figmaDiffList.replaceChildren(
          ...lastPreview.changes.map(c => el('li', null, `${c.cssProperty}: ${c.previousValue} → ${c.nextValue}`)),
          ...lastPreview.errors.map(e => el('li', { className: 'theme-builder__diff-error' }, `Error (${e.token}): ${e.message}`)),
          ...lastPreview.warnings.map(w => el('li', null, `Warning (${w.token}): ${w.message}`)),
        )
      } catch {
        lastPreview = null
        figmaSummary.textContent = t('figmaInvalidJson')
        figmaDiffList.replaceChildren()
      }
    }
    const figmaCard = el('section', { className: 'theme-builder__pair' },
      el('h3', null, t('figmaTitle')),
      el('p', { className: 'theme-builder__hint' }, t('figmaHint')),
      figmaInput,
      el('div', { className: 'theme-builder__actions' },
        el('um-button', {
          size: 'sm', variant: 'bordered',
          onClick: () => { figmaInput.value = sampleFigma; runFigmaPreview() },
        }, t('figmaSample')),
        el('um-button', { size: 'sm', variant: 'flat', onClick: runFigmaPreview }, t('figmaPreview')),
        el('um-button', {
          size: 'sm', color: 'primary',
          onClick: () => {
            if (!lastPreview) runFigmaPreview()
            if (!lastPreview?.valid || lastPreview.changes.length === 0) return
            let applied = 0
            edit(() => {
              for (const [name, val] of Object.entries(lastPreview!.lightOverrides)) {
                const hex = parseHslOrHex(val)
                if (hex ? model.setColor(draft, 'light', name, hex) : model.setSize(draft, name, parseFloat(val))) applied++
              }
            })
            figmaSummary.textContent = t('figmaApplied', { count: applied, skipped: lastPreview.changes.length - applied })
          },
        }, t('figmaApply')),
      ),
      figmaSummary,
      figmaDiffList,
    )
    return [tenantCard, figmaCard]
  }

  const isSurface = (pair: ColorPair) => pair.name === 'background' || pair.name.startsWith('content')
  const tabs: [id: string, label: string, content: HTMLElement[]][] = [
    ['brand', t('brand'), [readyThemesCard(), brandGeneratorCard(), shadesSwitch(), ...model.pairs.filter(pair => !isSurface(pair)).map(pairCard)]],
    ['surfaces', t('surfaces'), model.pairs.filter(isSurface).map(pairCard)],
    ['shape', t('shape'), [
      textSizeCard(),
      ...model.sizeGroups.map(({ prefix, tokens }) => el('section', { className: 'theme-builder__pair' },
        el('h3', null, t(prefix)),
        ...tokens.map(token => sizeField(token, t(prefix), token.name.slice(prefix.length + 1))))),
      el('section', { className: 'theme-builder__pair' }, el('h3', null, t('font')), fontField()),
    ]],
    ['runtime', t('runtime'), runtimeAndFigmaPanel()],
  ]

  container.append(el('article', { className: 'theme-builder' },
    el('header', null,
      el('a', { href: '#', className: 'getting-started-link' },
        createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
        el('span', null, t('back'))),
      el('h1', null, t('title')), el('p', null, t('intro'))),
    el('div', { className: 'theme-builder__layout' },
      el('div', { className: 'theme-builder__preview' },
        el('h2', { className: 'sr-only' }, t('preview')),
        ...schemes.map(previewPane)),
      el('div', { className: 'theme-builder__controls' },
        el('h2', { className: 'sr-only' }, t('controls')),
        contrastSummary(),
        el('um-tabs', { 'default-selected-key': 'brand', 'full-width': '', size: 'sm' },
          el('um-tab-list', { 'aria-label': t('controls') }, ...tabs.map(([id, label]) => el('um-tab', { 'tab-id': id }, label))),
          ...tabs.map(([id, , content], index) =>
            el('um-tab-panel', { 'tab-id': id, ...(index ? { hidden: '' } : {}) }, ...content))),
        output()))))
  update()
  if (opened.ignored) status.textContent = t('ignored', { count: opened.ignored })

  const flush = () => persistence.flush()
  window.addEventListener('pagehide', flush)
  return () => {
    window.removeEventListener('pagehide', flush)
    persistence.flush()
  }
}
