import { t } from './i18n'
import { getResolvedTheme, subscribeTheme, toggleTheme, type ResolvedTheme } from './theme'
import { el } from './ui'

export const PREVIEW_THEMES = ['inherit', 'light', 'dark'] as const
export type PreviewTheme = (typeof PREVIEW_THEMES)[number]

const SVG_NS = 'http://www.w3.org/2000/svg'

function createSvgIcon(className: string, shapes: Array<[string, Record<string, string>]>): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', className)
  svg.setAttribute('width', '18')
  svg.setAttribute('height', '18')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag)
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, value)
    }
    svg.appendChild(node)
  }
  return svg
}

function createSunIcon(): SVGSVGElement {
  return createSvgIcon('playground-theme-toggle__icon playground-theme-toggle__icon--sun', [
    ['circle', { cx: '12', cy: '12', r: '4' }],
    ['path', { d: 'M12 2v2' }],
    ['path', { d: 'M12 20v2' }],
    ['path', { d: 'm4.93 4.93 1.41 1.41' }],
    ['path', { d: 'm17.66 17.66 1.41 1.41' }],
    ['path', { d: 'M2 12h2' }],
    ['path', { d: 'M20 12h2' }],
    ['path', { d: 'm6.34 17.66-1.41 1.41' }],
    ['path', { d: 'm19.07 4.93-1.41 1.41' }],
  ])
}

function createMoonIcon(): SVGSVGElement {
  return createSvgIcon('playground-theme-toggle__icon playground-theme-toggle__icon--moon', [
    ['path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' }],
  ])
}

export interface ThemeToggleControl {
  readonly element: HTMLButtonElement
  sync: () => void
  dispose: () => void
}

export function createThemeToggleButton(options: {
  id?: string
  getResolved?: () => ResolvedTheme
  onToggle?: () => void
  subscribe?: (listener: () => void) => () => void
} = {}): ThemeToggleControl {
  const id = options.id ?? 'playground-theme-toggle'
  const getResolved = options.getResolved ?? getResolvedTheme
  const onToggle = options.onToggle ?? (() => { toggleTheme() })
  const subscribe = options.subscribe ?? subscribeTheme

  const icons = el(
    'span',
    { className: 'playground-theme-toggle__icons', 'aria-hidden': 'true' },
    createSunIcon(),
    createMoonIcon(),
  )

  const button = el(
    'button',
    {
      id,
      type: 'button',
      className: 'playground-theme-toggle',
      onClick() {
        onToggle()
      },
    },
    icons,
  ) as HTMLButtonElement

  const sync = () => {
    const resolved = getResolved()
    const isDark = resolved === 'dark'
    button.setAttribute('aria-pressed', String(isDark))
    button.setAttribute('aria-label', t('theme.toggleLabel'))
    button.setAttribute('title', isDark ? t('theme.switchToLight') : t('theme.switchToDark'))
    button.dataset.resolvedTheme = resolved
  }

  sync()
  const unsubscribe = subscribe(sync)

  return {
    element: button,
    sync,
    dispose() {
      unsubscribe()
    },
  }
}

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

function isElementRtl(element: Element): boolean {
  if (typeof getComputedStyle === 'function') {
    const direction = getComputedStyle(element).direction
    if (direction === 'rtl') return true
    if (direction === 'ltr') return false
  }
  const nearestDir = element.closest('[dir]')?.getAttribute('dir')?.toLowerCase()
  return nearestDir === 'rtl'
}

function nextPreviewThemeIndex(current: number, key: string, rtl: boolean): number | null {
  const count = PREVIEW_THEMES.length
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  if (key === 'ArrowDown') return (current + 1) % count
  if (key === 'ArrowUp') return (current - 1 + count) % count
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
  const backward = rtl ? 'ArrowRight' : 'ArrowLeft'
  if (key === forward) return (current + 1) % count
  if (key === backward) return (current - 1 + count) % count
  return null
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
  const buttons = new Map<PreviewTheme, HTMLButtonElement>()

  const group = el('div', {
    className: 'preview__theme-switch',
    role: 'radiogroup',
    'aria-label': t('preview.themeLabel'),
  })

  const updateCheckedState = () => {
    for (const [mode, button] of buttons) {
      const checked = mode === current
      button.setAttribute('aria-checked', String(checked))
      button.setAttribute('tabindex', checked ? '0' : '-1')
    }
  }

  const selectMode = (next: PreviewTheme, { focus = false, notify = true } = {}) => {
    const changed = next !== current
    current = next
    updateCheckedState()
    if (focus) buttons.get(next)?.focus()
    if (changed && notify) options.onChange(next)
  }

  PREVIEW_THEMES.forEach((mode, index) => {
    const button = el(
      'button',
      {
        type: 'button',
        role: 'radio',
        id: `${idPrefix}-${mode}`,
        className: 'preview__theme-option',
        'data-preview-theme': mode,
        'aria-checked': String(mode === current),
        tabindex: mode === current ? '0' : '-1',
        onClick() {
          selectMode(mode)
        },
        onKeyDown(event: KeyboardEvent) {
          const nextIndex = nextPreviewThemeIndex(index, event.key, isElementRtl(group))
          if (nextIndex === null) return
          event.preventDefault()
          const targetMode = PREVIEW_THEMES[nextIndex]
          if (targetMode) selectMode(targetMode, { focus: true })
        },
      },
      previewThemeOptionLabel(mode),
    ) as HTMLButtonElement
    buttons.set(mode, button)
    group.appendChild(button)
  })

  return {
    element: group,
    getValue: () => current,
    setValue: selectMode,
    syncLocale() {
      group.setAttribute('aria-label', t('preview.themeLabel'))
      for (const [mode, button] of buttons) {
        button.textContent = previewThemeOptionLabel(mode)
      }
    },
  }
}
