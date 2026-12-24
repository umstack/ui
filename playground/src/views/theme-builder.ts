import themeCss from '../../../packages/core/src/css/theme.css?raw'
import preflightCss from '../../../packages/core/src/css/preflight.css?raw'
import { copyTextToClipboard } from '../clipboard'
import { normalizeHex } from '../theme-color'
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

  const status = el('p', { className: 'theme-builder__status', role: 'status' })

  /** Each control registers how to show the current draft; `update` runs them all. */
  const views: ((colors: Colors) => void)[] = []

  function update() {
    const colors = { light: model.resolve(draft, 'light'), dark: model.resolve(draft, 'dark') }
    for (const view of views) view(colors)
  }

  function edit(change: () => void) {
    change()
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
    views.push((colors) => {
      // setProperty takes one value, so nothing here can add another rule or property.
      const next = new Map([...model.sharedOverrides(draft), ...colors[scheme].overrides])
      for (const name of applied) if (!next.has(name)) pane.style.removeProperty(`--um-${name}`)
      for (const [name, value] of next) pane.style.setProperty(`--um-${name}`, value)
      applied = [...next.keys()]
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

  const isSurface = (pair: ColorPair) => pair.name === 'background' || pair.name.startsWith('content')
  const tabs: [id: string, label: string, content: HTMLElement[]][] = [
    ['brand', t('brand'), [shadesSwitch(), ...model.pairs.filter(pair => !isSurface(pair)).map(pairCard)]],
    ['surfaces', t('surfaces'), model.pairs.filter(isSurface).map(pairCard)],
    ['shape', t('shape'), [
      ...model.sizeGroups.map(({ prefix, tokens }) => el('section', { className: 'theme-builder__pair' },
        el('h3', null, t(prefix)),
        ...tokens.map(token => sizeField(token, t(prefix), token.name.slice(prefix.length + 1))))),
      el('section', { className: 'theme-builder__pair' }, el('h3', null, t('font')), fontField()),
    ]],
  ]

  container.append(el('article', { className: 'theme-builder' },
    el('header', null,
      el('a', { href: '#', className: 'getting-started-link' }, t('back')),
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
