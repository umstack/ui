import { t } from './i18n'
import { el } from './ui'

export const PREVIEW_THEMES = ['inherit', 'light', 'dark'] as const
export type PreviewTheme = (typeof PREVIEW_THEMES)[number]

export function applyPreviewTheme(target: HTMLElement, mode: PreviewTheme): void {
  if (mode === 'inherit') {
    delete target.dataset.theme
    target.classList.remove('light', 'dark')
    target.style.removeProperty('color-scheme')
    return
  }
  target.dataset.theme = mode
  target.classList.toggle('light', mode === 'light')
  target.classList.toggle('dark', mode === 'dark')
  target.style.colorScheme = mode
}

export function previewThemeAnnouncement(mode: PreviewTheme): string {
  if (mode === 'light') return t('preview.themeLightDone')
  if (mode === 'dark') return t('preview.themeDarkDone')
  return t('preview.themeInheritDone')
}

function previewThemeOptionLabel(mode: PreviewTheme): string {
  if (mode === 'light') return t('theme.light')
  if (mode === 'dark') return t('theme.dark')
  return t('preview.themeInherit')
}

export interface PreviewThemeSwitchControl {
  readonly element: HTMLElement
  getValue: () => PreviewTheme
  setValue: (next: PreviewTheme, options?: { focus?: boolean; notify?: boolean }) => void
  syncLocale: () => void
}

export function createPreviewThemeSwitch(options: {
  value: PreviewTheme
  onChange: (next: PreviewTheme) => void
  idPrefix?: string
}): PreviewThemeSwitchControl {
  const idPrefix = options.idPrefix ?? 'preview-theme'
  let current: PreviewTheme = options.value
  const inputs = new Map<PreviewTheme, HTMLInputElement>()
  const labels = new Map<PreviewTheme, HTMLElement>()

  const legend = el('legend', { className: 'sr-only' }, t('preview.themeLabel'))
  const group = el('fieldset', {
    className: 'preview__theme-switch',
  }, legend)

  const syncCheckedState = () => {
    for (const [mode, input] of inputs) {
      input.checked = mode === current
    }
  }

  const selectMode = (next: PreviewTheme, { focus = false, notify = true } = {}) => {
    const changed = next !== current
    current = next
    syncCheckedState()
    if (focus) {
      const targetInput = inputs.get(next)
      if (targetInput) targetInput.focus()
    }
    if (changed && notify) options.onChange(next)
  }

  for (const mode of PREVIEW_THEMES) {
    const input = el('input', {
      type: 'radio',
      id: `${idPrefix}-${mode}`,
      name: idPrefix,
      value: mode,
      className: 'preview__theme-input',
      'data-preview-theme': mode,
      checked: mode === current ? '' : null,
      onChange() {
        if (input.checked) selectMode(mode)
      },
    }) as HTMLInputElement
    const textSpan = el('span', { className: 'preview__theme-text' }, previewThemeOptionLabel(mode))
    const optionLabel = el('label', { className: 'preview__theme-option', for: input.id }, input, textSpan)
    inputs.set(mode, input)
    labels.set(mode, textSpan)
    group.appendChild(optionLabel)
  }

  return {
    element: group,
    getValue: () => current,
    setValue: selectMode,
    syncLocale() {
      legend.textContent = t('preview.themeLabel')
      for (const [mode, textSpan] of labels) {
        textSpan.textContent = previewThemeOptionLabel(mode)
      }
    },
  }
}
