import {
  applyDensity,
  auditChartPalette,
  colorVisionTypes,
  cvdSafeChartPalettes,
  densities,
  formatColor,
  generateThemeFromBrand,
  motionDurationNames,
  motionDurations,
  motionEasingNames,
  motionEasings,
  parseColor,
  renderEmailHtml,
  simulateColorVision,
  type ColorVisionType,
  type Density,
} from '@umstack/core'
import {
  iconAlertCircle,
  iconAlertTriangle,
  iconArrowDown,
  iconArrowUp,
  iconCalendar,
  iconCheck,
  iconCheckCircle,
  iconChevronDown,
  iconChevronLeft,
  iconChevronRight,
  iconChevronUp,
  iconCopy,
  iconDownload,
  iconExternalLink,
  iconFile,
  iconFolder,
  iconGlobe,
  iconInfo,
  iconMenu,
  iconMinus,
  iconMoon,
  iconPause,
  iconPlay,
  iconPlus,
  iconRefresh,
  iconRotateCw,
  iconSearch,
  iconSun,
  iconUpload,
  iconUser,
  iconUsers,
  iconX,
  iconZoomIn,
  iconZoomOut,
  renderIconSvg,
  type IconDefinition,
} from '@umstack/icons'
import swiftTokensRaw from '../../docs/native/UmstackTokens.swift?raw'
import kotlinTokensRaw from '../../docs/native/UmstackTokens.kt?raw'
import { copyTextToClipboard } from './clipboard'
import { section, showcase } from './showcase'
import { el } from './ui'

const allIcons: readonly IconDefinition[] = [
  iconX, iconCheck, iconCopy, iconSearch, iconChevronUp, iconChevronDown, iconChevronLeft, iconChevronRight,
  iconArrowUp, iconArrowDown, iconExternalLink, iconPlay, iconPause, iconDownload, iconZoomIn, iconZoomOut,
  iconRotateCw, iconAlertCircle, iconAlertTriangle, iconInfo, iconCheckCircle, iconUpload, iconCalendar,
  iconUser, iconUsers, iconFolder, iconFile, iconMenu, iconSun, iconMoon, iconGlobe, iconRefresh, iconPlus, iconMinus,
]

const defaultChartColors = [
  'hsl(212.02 100% 46.67%)',
  'hsl(21 90.16% 47.84%)',
  'hsl(169.51 85.63% 32.75%)',
  'hsl(40.91 100% 34.51%)',
  'hsl(334.17 70.89% 58.24%)',
  'hsl(130 100% 27.06%)',
  'hsl(252 72.12% 59.22%)',
  'hsl(359.63 69.57% 54.9%)',
] as const

/** Item 674: Library-wide compact and comfortable density on any parent, including nested overrides. */
export function densityPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Interactive parent density (data-density)', `
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-block-end:1rem;">
        <um-button size="sm" variant="bordered" data-set-density="compact">Compact</um-button>
        <um-button size="sm" variant="solid" color="primary" data-set-density="default">Default (unchanged)</um-button>
        <um-button size="sm" variant="bordered" data-set-density="comfortable">Comfortable</um-button>
        <output data-density-status aria-live="polite" style="font-size:0.85rem;color:var(--um-default-600);">Active: default</output>
      </div>
      <div data-density-scope style="display:grid;gap:1rem;width:100%;">
        <um-card shadow="sm">
          <um-card-header>Course enrollment</um-card-header>
          <um-card-body>
            <div style="display:grid;gap:0.75rem;">
              <um-input label="Course title" value="Algorithms & Data Structures" variant="bordered"></um-input>
              <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
                <um-button color="primary">Save</um-button>
                <um-button variant="bordered">Preview</um-button>
                <um-chip color="success" variant="flat">Published</um-chip>
                <um-chip color="primary" variant="flat">24 students</um-chip>
              </div>
              <um-tabs color="primary" default-selected-key="a">
                <um-tab-list aria-label="Density tabs"><um-tab tab-id="a">Overview</um-tab><um-tab tab-id="b">Roster</um-tab></um-tab-list>
                <um-tab-panel tab-id="a">Controls scale from any ancestor with data-density.</um-tab-panel>
                <um-tab-panel tab-id="b" hidden>24 enrolled students.</um-tab-panel>
              </um-tabs>
            </div>
          </um-card-body>
        </um-card>
        <div data-density="comfortable" style="border:1px dashed var(--um-divider);border-radius:var(--um-radius-medium);padding:0.75rem;">
          <p style="margin:0 0 0.5rem;font-size:0.8rem;color:var(--um-default-600);">Nested child locked to <code>data-density="comfortable"</code>:</p>
          <um-button color="secondary">Always comfortable</um-button>
        </div>
      </div>
    `),
  )
  const scope = container.querySelector<HTMLElement>('[data-density-scope]')!
  const status = container.querySelector('[data-density-status]')!
  const buttons = [...container.querySelectorAll<HTMLElement>('[data-set-density]')]
  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const value = btn.dataset.setDensity as Density
      if (!densities.includes(value)) return
      applyDensity(scope, value)
      status.textContent = `Active: ${value}`
      for (const other of buttons) {
        const active = other === btn
        other.setAttribute('variant', active ? 'solid' : 'bordered')
        other.setAttribute('color', active ? 'primary' : 'default')
      }
    })
  }
}

/** Item 682: Named speeds and curves for motion in one place. */
export function motionTokensPreview(container: HTMLElement) {
  let activeDuration = 'normal'
  let activeEasing = 'standard'
  let moved = false

  const root = el('div', { style: 'display:grid;gap:1.25rem;width:100%;' })
  const controls = el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;' })

  const durSelect = el('select', {
    'aria-label': 'Motion duration',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => { activeDuration = (event.target as HTMLSelectElement).value; syncTrack() },
  }, ...motionDurationNames.map(name => el('option', { value: name }, `--um-motion-${name} (${motionDurations[name]}ms)`))) as HTMLSelectElement
  durSelect.value = activeDuration

  const easeSelect = el('select', {
    'aria-label': 'Motion easing curve',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => { activeEasing = (event.target as HTMLSelectElement).value; syncTrack() },
  }, ...motionEasingNames.map(name => el('option', { value: name }, `--um-motion-ease-${name}`))) as HTMLSelectElement
  easeSelect.value = activeEasing

  const puck = el('div', {
    style: 'inline-size:3rem;block-size:2rem;border-radius:var(--um-radius-small);background:var(--um-primary);transform:translateX(0);',
  })
  const track = el('div', {
    style: 'padding:0.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium);background:var(--um-content2);overflow:hidden;',
  }, puck)
  const label = el('output', { 'aria-live': 'polite', style: 'font-family:var(--font-mono, monospace);font-size:0.82rem;color:var(--um-default-600);' })

  const syncTrack = () => {
    puck.style.transitionProperty = 'transform'
    puck.style.transitionDuration = `var(--um-motion-${activeDuration})`
    puck.style.transitionTimingFunction = `var(--um-motion-ease-${activeEasing})`
    label.textContent = `transition: transform var(--um-motion-${activeDuration}) var(--um-motion-ease-${activeEasing}); /* ${motionDurations[activeDuration as keyof typeof motionDurations]}ms ${motionEasings[activeEasing as keyof typeof motionEasings]} */`
  }

  const playBtn = el('um-button', {
    size: 'sm',
    color: 'primary',
    onClick: () => {
      moved = !moved
      puck.style.transform = moved ? 'translateX(calc(var(--um-inline-sign) * 12rem))' : 'translateX(0)'
    },
  }, 'Play motion')

  controls.append(durSelect, easeSelect, playBtn)
  syncTrack()

  const rows = motionDurationNames.map(name =>
    el('tr', null,
      el('td', { style: 'padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);font-family:monospace;' }, `--um-motion-${name}`),
      el('td', { style: 'padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);' }, `${motionDurations[name]}ms`),
    ),
  )
  const curveRows = motionEasingNames.map(name =>
    el('tr', null,
      el('td', { style: 'padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);font-family:monospace;' }, `--um-motion-ease-${name}`),
      el('td', { style: 'padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);font-family:monospace;font-size:0.8rem;' }, motionEasings[name]),
    ),
  )

  root.append(
    controls,
    track,
    label,
    el('table', { style: 'width:100%;border-collapse:collapse;font-size:0.85rem;' },
      el('thead', null, el('tr', null,
        el('th', { style: 'text-align:start;padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);' }, 'Token'),
        el('th', { style: 'text-align:start;padding:0.4rem 0.75rem;border-bottom:1px solid var(--um-divider);' }, 'Value'),
      )),
      el('tbody', null, ...rows, ...curveRows),
    ),
  )
  container.replaceChildren(root)
}

/** Item 679: Colour-blind-safe chart palette with live CVD simulator and existing markers/textures. */
export function chartColorblindPreview(container: HTMLElement) {
  let vision: ColorVisionType = 'normal'
  let useCvdPalette = true

  const root = el('div', { style: 'display:grid;gap:1rem;width:100%;' })
  const controls = el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;' })

  const paletteToggle = el('um-switch', { size: 'sm', checked: '' }, 'Use colour-blind-safe palette (data-chart-palette="colorblind")') as HTMLElement & { checked: boolean }
  const visionSelect = el('select', {
    'aria-label': 'Simulated colour vision',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => {
      vision = (event.target as HTMLSelectElement).value as ColorVisionType
      renderSimulation()
    },
  }, ...colorVisionTypes.map(type => el('option', { value: type }, type))) as HTMLSelectElement

  const swatches = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:0.5rem;' })
  const auditNote = el('p', { role: 'status', style: 'margin:0;font-size:0.85rem;color:var(--um-default-600);' })
  const chartHost = el('div', { 'data-chart-palette': 'colorblind' })
  chartHost.innerHTML = `<um-bar-chart
    label="Quarterly revenue by region"
    description="Textures and markers stay active alongside the colour-blind-safe palette."
    categories='["Q1","Q2","Q3","Q4"]'
    series='[{"name":"North","values":[42,58,64,71]},{"name":"South","values":[31,44,49,55]},{"name":"East","values":[28,35,41,46]},{"name":"West","values":[19,26,33,39]}]'
    height="240"
  ></um-bar-chart>`

  const renderSimulation = () => {
    const palette = useCvdPalette ? cvdSafeChartPalettes.light : defaultChartColors
    if (useCvdPalette) chartHost.setAttribute('data-chart-palette', 'colorblind')
    else chartHost.removeAttribute('data-chart-palette')

    const audit = auditChartPalette(palette, ['#ffffff'], { minContrast: 3, minDistance: 0.1 })
    const key = vision === 'achromatopsia' ? 'deuteranopia' : vision
    const info = audit.visions[key]
    auditNote.textContent = `${useCvdPalette ? 'CVD-safe' : 'Default'} palette — min contrast ${audit.minContrast.toFixed(2)}:1, ${vision} min OKLab distance ${info.minDistance.toFixed(3)} (${info.passes ? 'PASS >= 0.10' : 'BELOW 0.10'})`

    swatches.replaceChildren(...palette.map((raw, index) => {
      const rgb = parseColor(raw)!
      const simulated = formatColor(simulateColorVision(rgb, vision))
      return el('div', {
        style: 'display:grid;gap:0.25rem;padding:0.4rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);text-align:center;font-size:0.75rem;',
      },
        el('div', { style: `height:2rem;border-radius:4px;background:${simulated};` }),
        el('span', null, `Series ${index + 1}`),
        el('code', null, simulated),
      )
    }))
  }

  paletteToggle.addEventListener('um-change', () => {
    useCvdPalette = paletteToggle.checked
    renderSimulation()
  })

  controls.append(paletteToggle, visionSelect)
  root.append(controls, auditNote, swatches, chartHost)
  renderSimulation()
  container.replaceChildren(root)
}

/** Item 680: Searchable @umstack/icons gallery with 7-framework import copy and RTL mirror toggle. */
export function iconsPreview(container: HTMLElement) {
  let query = ''
  let size = 22
  let rtl = false
  let framework = 'react'

  const root = el('div', { style: 'display:grid;gap:1rem;width:100%;' })
  const toolbar = el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;' })

  const searchInput = el('input', {
    type: 'search',
    placeholder: `Filter ${allIcons.length} icons…`,
    'aria-label': 'Filter icons',
    style: 'padding:0.4rem 0.7rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onInput: (event: Event) => {
      query = (event.target as HTMLInputElement).value.trim().toLowerCase()
      renderGrid()
    },
  })

  const fwSelect = el('select', {
    'aria-label': 'Framework snippet',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => {
      framework = (event.target as HTMLSelectElement).value
      updateSnippet(selected)
    },
  }, ...(['web', 'react', 'vue', 'remix', 'svelte', 'solid', 'angular'] as const).map(fw =>
    el('option', { value: fw }, fw),
  )) as HTMLSelectElement
  fwSelect.value = framework

  const rtlBtn = el('um-button', {
    size: 'sm',
    variant: 'bordered',
    onClick: () => {
      rtl = !rtl
      grid.dir = rtl ? 'rtl' : 'ltr'
      rtlBtn.textContent = rtl ? 'Direction: RTL' : 'Direction: LTR'
    },
  }, 'Direction: LTR')

  const sizeRange = el('input', {
    type: 'range',
    min: '16',
    max: '36',
    value: String(size),
    'aria-label': 'Icon size in pixels',
    onInput: (event: Event) => {
      size = Number((event.target as HTMLInputElement).value)
      renderGrid()
    },
  })

  const snippet = el('pre', { style: 'margin:0;padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content2);overflow:auto;font-size:0.8rem;' })
  const status = el('output', { 'aria-live': 'polite', style: 'font-size:0.8rem;color:var(--um-default-600);' })
  const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:0.5rem;' })

  let selected: IconDefinition = iconCheck

  const exportName = (icon: IconDefinition) =>
    `icon${icon.name.replace(/(^|-)([a-z])/g, (_, __, ch: string) => ch.toUpperCase())}`

  const updateSnippet = (icon: IconDefinition) => {
    selected = icon
    const sym = exportName(icon)
    const snippets: Record<string, string> = {
      web: `import { ${sym} } from '@umstack/icons'\nimport { registerIcons, registerUmIcon } from '@umstack/icons/web'\nregisterIcons([${sym}]); registerUmIcon()\n// <um-icon name="${icon.name}" size="${size}"></um-icon>`,
      react: `import { ${sym} } from '@umstack/icons'\nimport { UmIcon } from '@umstack/icons/react'\n<UmIcon icon={${sym}} size={${size}} />`,
      vue: `import { ${sym} } from '@umstack/icons'\nimport { UmIcon } from '@umstack/icons/vue'\n// <UmIcon :icon="${sym}" :size="${size}" />`,
      remix: `import { ${sym} } from '@umstack/icons'\nimport { UmIcon } from '@umstack/icons/remix'\n<UmIcon icon={${sym}} size={${size}} />`,
      svelte: `import { ${sym} } from '@umstack/icons'\nimport { umIcon } from '@umstack/icons/svelte'\n// <span {@attach umIcon({ icon: ${sym}, size: ${size} })}></span>`,
      solid: `import { ${sym} } from '@umstack/icons'\nimport { UmIcon } from '@umstack/icons/solid'\n<UmIcon icon={${sym}} size={${size}} />`,
      angular: `import { ${sym} } from '@umstack/icons'\nimport { mountUmIcon } from '@umstack/icons/angular'\nmountUmIcon(hostEl, ${sym}, { size: ${size} })`,
    }
    snippet.textContent = snippets[framework] ?? snippets.react!
  }

  const renderGrid = () => {
    const matches = allIcons.filter(icon => !query || icon.name.includes(query))
    grid.replaceChildren(...matches.map(icon => {
      const btn = el('button', {
        type: 'button',
        style: 'display:grid;place-items:center;gap:0.35rem;padding:0.6rem 0.4rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);cursor:pointer;font-size:0.75rem;',
        onClick: async () => {
          updateSnippet(icon)
          const copied = await copyTextToClipboard(snippet.textContent ?? '')
          status.textContent = copied
            ? `Copied ${icon.name} (${icon.license.spdx}) snippet for ${framework}.`
            : `Selected ${icon.name} (${icon.license.spdx}).`
        },
      })
      const preview = el('span')
      preview.innerHTML = renderIconSvg(icon, { size })
      btn.append(preview, el('span', null, icon.name))
      return btn
    }))
  }

  toolbar.append(searchInput, fwSelect, sizeRange, rtlBtn)
  updateSnippet(iconCheck)
  renderGrid()
  const remixDemo = el('div')
  root.append(toolbar, snippet, status, grid, el('h3', { className: 'showcase__label' }, 'Remix'), remixDemo)
  container.replaceChildren(root)

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-icons').then(({ mountRemixIcons }) => {
    if (!disposed) dispose = mountRemixIcons(remixDemo)
  })
  return () => { disposed = true; dispose?.() }
}

/** Item 676: Swift (SwiftUI) and Kotlin (Jetpack Compose) design token export viewer. */
export function nativeTokensPreview(container: HTMLElement) {
  let lang: 'swift' | 'kotlin' = 'swift'
  const root = el('div', { style: 'display:grid;gap:1rem;width:100%;' })
  const actions = el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;' })
  const code = el('pre', { style: 'margin:0;max-block-size:24rem;overflow:auto;padding:1rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium);background:var(--um-content2);font-size:0.78rem;line-height:1.5;' })
  const status = el('output', { 'aria-live': 'polite', style: 'font-size:0.8rem;color:var(--um-default-600);' })

  const sync = () => {
    code.textContent = lang === 'swift' ? swiftTokensRaw : kotlinTokensRaw
  }
  const swiftBtn = el('um-button', {
    size: 'sm', color: 'primary',
    onClick: () => { lang = 'swift'; swiftBtn.setAttribute('variant', 'solid'); kotlinBtn.setAttribute('variant', 'bordered'); sync() },
  }, 'SwiftUI (UmstackTokens.swift)')
  const kotlinBtn = el('um-button', {
    size: 'sm', variant: 'bordered',
    onClick: () => { lang = 'kotlin'; kotlinBtn.setAttribute('variant', 'solid'); swiftBtn.setAttribute('variant', 'bordered'); sync() },
  }, 'Jetpack Compose (UmstackTokens.kt)')
  const copyBtn = el('um-button', {
    size: 'sm', variant: 'flat',
    onClick: async () => {
      const ok = await copyTextToClipboard(code.textContent ?? '')
      status.textContent = ok ? `Copied ${lang === 'swift' ? 'UmstackTokens.swift' : 'UmstackTokens.kt'}.` : 'Copy failed.'
    },
  }, 'Copy file')

  actions.append(swiftBtn, kotlinBtn, copyBtn)
  sync()
  root.append(
    el('p', { style: 'margin:0;font-size:0.85rem;color:var(--um-default-600);' }, 'Generated from packages/core/src/css/ via pnpm tokens:native (verified with pnpm tokens:native --check).'),
    actions,
    status,
    code,
  )
  container.replaceChildren(root)
}

/** Item 684: Inline-only email styles derived from umstack design tokens (no CSS variables). */
export function emailStylesPreview(container: HTMLElement) {
  let brand = '#006fee'
  let scheme: 'light' | 'dark' = 'light'
  let lang: 'en' | 'uk' = 'en'

  const root = el('div', { style: 'display:grid;gap:1rem;width:100%;' })
  const controls = el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;' })

  const picker = el('input', {
    type: 'color',
    value: brand,
    'aria-label': 'Email brand colour',
    onInput: (event: Event) => { brand = (event.target as HTMLInputElement).value; renderEmail() },
  })
  const schemeSelect = el('select', {
    'aria-label': 'Email colour scheme',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => { scheme = (event.target as HTMLSelectElement).value as 'light' | 'dark'; renderEmail() },
  }, el('option', { value: 'light' }, 'Light email'), el('option', { value: 'dark' }, 'Dark email'))
  const langSelect = el('select', {
    'aria-label': 'Email language',
    style: 'padding:0.4rem 0.6rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content1);color:var(--um-foreground);',
    onChange: (event: Event) => { lang = (event.target as HTMLSelectElement).value as 'en' | 'uk'; renderEmail() },
  }, el('option', { value: 'en' }, 'English'), el('option', { value: 'uk' }, 'Українська'))

  const previewFrame = el('iframe', {
    title: 'Rendered email preview',
    sandbox: '',
    style: 'width:100%;min-height:22rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium);background:#fff;',
  }) as HTMLIFrameElement
  const checkNote = el('p', { role: 'status', style: 'margin:0;font-size:0.82rem;color:var(--um-default-600);' })
  const code = el('pre', { style: 'margin:0;max-block-size:16rem;overflow:auto;padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-small);background:var(--um-content2);font-size:0.75rem;' })

  const renderEmail = () => {
    const generated = generateThemeFromBrand(brand)
    const html = renderEmailHtml(
      lang === 'uk'
        ? {
          title: 'Запрошення на курс',
          badge: { text: 'Новий семестр', color: 'primary' },
          heading: 'Вітаємо у курсі «Алгоритми»',
          paragraphs: ['Розклад занять уже доступний у вашому кабінеті.', 'Усі стилі цього листа вбудовані без CSS-змінних.'],
          alert: { text: 'Перша лекція відбудеться у понеділок о 10:00.', color: 'warning' },
          action: { label: 'Відкрити курс', href: 'https://example.com/courses/algorithms', color: 'primary' },
          footer: 'Надіслано через umstack email styles',
          lang: 'uk',
        }
        : {
          title: 'Course invitation',
          badge: { text: 'New semester', color: 'primary' },
          heading: 'Welcome to Algorithms 101',
          paragraphs: ['Your syllabus and studio schedule are ready.', 'Every style in this HTML email is inlined with hex colors and px units—zero CSS variables.'],
          alert: { text: 'First lecture starts Monday at 10:00.', color: 'warning' },
          action: { label: 'Open course', href: 'https://example.com/courses/algorithms', color: 'primary' },
          footer: 'Sent with umstack email styles',
          lang: 'en',
        },
      { scheme, tokens: generated[scheme] },
    )
    previewFrame.srcdoc = html
    code.textContent = html
    const hasCssVars = html.includes('var(--') || html.includes('<style')
    checkNote.textContent = hasCssVars
      ? 'Warning: CSS variables detected.'
      : `Verified inline-only HTML (${html.length} chars, 0 CSS variables, 0 <style> tags).`
  }

  controls.append(picker, schemeSelect, langSelect)
  renderEmail()
  root.append(controls, checkNote, previewFrame, code)
  container.replaceChildren(root)
}
