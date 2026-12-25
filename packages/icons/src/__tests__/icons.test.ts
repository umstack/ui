// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { brotliCompressSync } from 'node:zlib'
import { createRoot as createRemixRoot } from '@remix-run/component'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build as viteBuild } from 'vite'
import { createApp, h } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import * as allExports from '../index.js'
import {
  createIconElement,
  iconCheck,
  iconChevronRight,
  iconExternalLink,
  iconSearch,
  iconX,
  renderIconSvg,
  type IconDefinition,
} from '../index.js'
import { mountUmIcon } from '../angular.js'
import { UmIcon as ReactIcon } from '../react.js'
import { UmIcon as RemixIcon } from '../remix.js'
import { UmIcon as SolidIcon } from '../solid.js'
import { umIcon as svelteIconAction } from '../svelte.js'
import { UmIcon as VueIcon } from '../vue.js'
import { registerIcons, registerUmIcon, UmIcon as WebUmIcon } from '../web.js'

afterEach(() => {
  document.body.replaceChildren()
})

const allIcons: IconDefinition[] = Object.entries(allExports)
  .filter(([key]) => key.startsWith('icon') && key !== 'iconSvgAttributes' && key !== 'iconReactAttributes')
  .map(([, val]) => val as IconDefinition)

describe('@umstack/icons catalog and licensing', () => {
  it('records valid geometry, license metadata, and the same LICENSES.md entry for every icon', () => {
    expect(allIcons.length).toBe(34)
    const licensesDoc = readFileSync(resolve(__dirname, '../../LICENSES.md'), 'utf8')
    const names = new Set<string>()
    for (const icon of allIcons) {
      expect(icon.viewBox).toBe('0 0 24 24')
      expect(icon.nodes.length).toBeGreaterThan(0)
      expect(names.has(icon.name), `duplicate icon name ${icon.name}`).toBe(false)
      names.add(icon.name)
      const { spdx, author } = icon.license
      expect(licensesDoc, `${icon.name} in LICENSES.md`).toContain(`| \`${icon.name}\` | ${spdx} | ${author} (`)
    }
  })

  it('names Feather and Lucide where the shapes are theirs, with their notices', () => {
    const from = (author: string) => allIcons.filter(icon => icon.license.author === author).map(icon => icon.name).sort()
    // Compared with the shapes that both projects publish.
    expect(from('Cole Bemis')).toEqual([
      'alert-circle', 'alert-triangle', 'calendar', 'chevron-down', 'chevron-left', 'chevron-right', 'chevron-up', 'copy', 'info', 'minus', 'plus', 'x',
    ])
    expect(from('Lucide Icons and Contributors')).toEqual(['check-circle', 'sun'])
    const licensesDoc = readFileSync(resolve(__dirname, '../../LICENSES.md'), 'utf8')
    expect(licensesDoc).toContain('Copyright (c) 2013-2023 Cole Bemis')
    expect(licensesDoc).toMatch(/Copyright \(c\) \d{4} Lucide Icons and Contributors/)
  })

  it('handles decorative vs labeled accessibility and RTL mirroring consistently', () => {
    const decorative = renderIconSvg(iconCheck, { size: 20 })
    expect(decorative).toContain('aria-hidden="true"')
    expect(decorative).not.toContain('role="img"')
    expect(decorative).toContain('width="20"')

    const labeled = renderIconSvg(iconSearch, { label: 'Пошук' })
    expect(labeled).toContain('role="img"')
    expect(labeled).toContain('aria-label="Пошук"')
    expect(labeled).not.toContain('aria-hidden')

    // Directional icons carry .um-mirror-rtl by default and can opt out
    expect(renderIconSvg(iconChevronRight)).toContain('class="um-mirror-rtl"')
    expect(renderIconSvg(iconExternalLink, { mirrorRtl: false })).not.toContain('um-mirror-rtl')

    const svgEl = createIconElement(iconX, { size: '1.25rem', className: 'close-icon' })
    expect(svgEl.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(svgEl.getAttribute('class')).toBe('close-icon')
  })

  it('renders cleanly in all seven frameworks (Web, React, Vue, Remix, Solid, Svelte, Angular)', () => {
    // 1. Web Components
    registerIcons([iconCheck, iconX])
    registerUmIcon()
    const webEl = document.createElement('um-icon') as WebUmIcon
    webEl.setAttribute('name', 'check')
    webEl.setAttribute('size', '20')
    document.body.append(webEl)
    expect(webEl.querySelector('svg')?.getAttribute('width')).toBe('20')
    webEl.setAttribute('name', 'x')
    expect(webEl.querySelector('svg path')?.getAttribute('d')).toBe(iconX.nodes[0]!.attrs.d)

    // 2. React
    const reactHtml = renderToStaticMarkup(createElement(ReactIcon, { icon: iconCheck, size: 18, label: 'Done' }))
    expect(reactHtml).toContain('role="img"')
    expect(reactHtml).toContain('aria-label="Done"')
    expect(reactHtml).toContain('width="18"')

    // 3. Vue
    const vueHost = document.createElement('div')
    document.body.append(vueHost)
    const vueApp = createApp({ render: () => h(VueIcon, { icon: iconChevronRight, size: 16 }) })
    vueApp.mount(vueHost)
    expect(vueHost.querySelector('svg')?.getAttribute('class')).toBe('um-mirror-rtl')
    vueApp.unmount()

    // 4. Remix (@remix-run/component)
    const remixHost = document.createElement('div')
    document.body.append(remixHost)
    const remixRoot = createRemixRoot(remixHost)
    remixRoot.render(RemixIcon({ props: { icon: iconCheck, label: 'Saved' } } as never)())
    remixRoot.flush()
    expect(remixHost.querySelector('svg')?.getAttribute('aria-label')).toBe('Saved')
    remixRoot.dispose()

    // 5. Solid runs the returned function again when a prop changes
    const solidProps: { icon: IconDefinition; size: number } = { icon: iconSearch, size: 22 }
    const solidIcon = SolidIcon(solidProps)
    const solidSvg = solidIcon()
    expect(solidSvg.tagName.toLowerCase()).toBe('svg')
    expect(solidSvg.getAttribute('width')).toBe('22')
    solidProps.size = 30
    expect(solidIcon().getAttribute('width')).toBe('30')

    // 6. Svelte action
    const svelteHost = document.createElement('span')
    document.body.append(svelteHost)
    const action = svelteIconAction(svelteHost, { icon: iconCheck, size: 16 })
    expect(svelteHost.querySelector('svg path')?.getAttribute('d')).toBe(iconCheck.nodes[0]!.attrs.d)
    action.update({ icon: iconX, size: 24 })
    expect(svelteHost.querySelector('svg')?.getAttribute('width')).toBe('24')
    action.destroy()
    expect(svelteHost.children.length).toBe(0)

    // 7. Angular mount helper
    const angularHost = document.createElement('span')
    document.body.append(angularHost)
    const disposeAngular = mountUmIcon(angularHost, iconExternalLink, { label: 'Open link' })
    expect(angularHost.querySelector('svg')?.getAttribute('aria-label')).toBe('Open link')
    expect(angularHost.querySelector('svg')?.getAttribute('class')).toBe('um-mirror-rtl')
    disposeAngular()
    expect(angularHost.children.length).toBe(0)
  })

  it('shows a web icon that is registered or given later, and keeps the styles of the page', () => {
    registerUmIcon()
    const late = document.createElement('um-icon') as WebUmIcon
    late.setAttribute('name', 'external-link')
    late.style.display = 'none'
    document.body.append(late)
    expect(late.querySelector('svg')).toBeNull()
    registerIcons([iconExternalLink])
    expect(late.querySelector('svg')).not.toBeNull()
    expect(late.style.display).toBe('none')

    // `icon` was set by a framework before the element class was loaded.
    const early = document.createElement('early-icon') as WebUmIcon
    early.icon = iconSearch
    document.body.append(early)
    registerUmIcon('early-icon')
    expect(early.querySelector('path')?.getAttribute('d')).toBe(iconSearch.nodes[1]!.attrs.d)
  })

  it('tree-shakes unused icons out of a consumer bundle and keeps a single icon tiny', async () => {
    const entry = resolve(__dirname, '../index.ts')
    const result = await viteBuild({
      root: resolve(__dirname, '../..'),
      configFile: false,
      envFile: false,
      publicDir: false,
      logLevel: 'error',
      mode: 'production',
      plugins: [{
        name: 'virtual-entry',
        enforce: 'pre',
        resolveId: id => (id === 'virtual:single-icon' ? '\0single-icon' : undefined),
        load: id => (id === '\0single-icon'
          ? `import { iconCheck, renderIconSvg } from ${JSON.stringify(entry)}; export const out = () => renderIconSvg(iconCheck);`
          : undefined),
      }],
      build: {
        write: false,
        modulePreload: false,
        reportCompressedSize: false,
        rolldownOptions: { input: 'virtual:single-icon', preserveEntrySignatures: 'strict' },
      },
    })
    const first = Array.isArray(result) ? result[0]! : result
    if (!('output' in first)) throw new Error('Expected RolldownOutput')
    const code = first.output.flatMap(item => (item.type === 'chunk' ? [item.code] : [])).join('')
    expect(code).toContain('m5 12 4.5 4.5L19 7')
    // Unused icons must be completely shaken out
    expect(code).not.toContain('alert-triangle')
    expect(code).not.toContain('external-link')
    expect(code).not.toContain('zoom-in')
    const compressedBytes = brotliCompressSync(Buffer.from(code)).length
    expect(compressedBytes).toBeLessThan(650)
  })
})
