// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  applyRuntimeTheme,
  createRuntimeThemeManager,
  renderRuntimeThemeInitScript,
  renderRuntimeThemeStyle,
  serializeRuntimeThemePayload,
  validateRuntimeTheme,
} from '../runtime-theme.js'
import { applyTextSize } from '../text-size.js'

afterEach(() => {
  document.documentElement.removeAttribute('style')
  document.documentElement.removeAttribute('data-um-theme-density')
  document.documentElement.removeAttribute('data-um-theme-text-size')
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-density')
  document.documentElement.removeAttribute('data-text-size')
  document.documentElement.removeAttribute('data-tenant')
  document.body.innerHTML = ''
  window.localStorage.clear()
})

describe('runtime multi-tenant themes', () => {
  it('validates allowed tokens and rejects hostile CSS injection or unknown properties', () => {
    const result = validateRuntimeTheme({
      id: 'acme-corp',
      light: {
        primary: '#0f766e',
        '--um-primary-foreground': '#ffffff',
        secondary: 'red; } body { display: none }',
        background: 'url(https://evil.example/x.png)',
        unknownToken: '#ff0000',
        __proto__: '#000000',
      },
      dark: {
        primary: '#14b8a6',
        divider: 'hsl(0 0% 100% / 0.2)',
      },
      shared: {
        'radius-medium': '8px',
        'radius-large': '999px', // out of range
        'opacity-hover': '0.85',
        'motion-normal': '180ms',
      },
      fontSans: ['Inter', 'sans-serif'],
      density: 'compact',
      textSize: 'lg',
    })

    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThanOrEqual(4)
    expect(result.theme.id).toBe('acme-corp')
    expect(result.theme.light).toEqual({
      primary: '#0f766e',
      'primary-foreground': '#ffffff',
    })
    expect(result.theme.dark).toEqual({
      primary: '#14b8a6',
      divider: '#ffffff33',
    })
    expect(result.theme.shared).toEqual({
      'radius-medium': '8px',
      'opacity-hover': '0.85',
      'motion-normal': '180ms',
      'font-sans': '"Inter", sans-serif',
    })
    expect(result.theme.density).toBe('compact')
    expect(result.theme.textSize).toBe('lg')
  })

  it('switches cleanly between customers without leaving stale CSS custom properties behind', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const manager = createRuntimeThemeManager({ target: host, scheme: 'light' })
    const events: (string | null)[] = []
    const unsub = manager.subscribe(theme => events.push(theme?.id ?? null))

    manager.setTheme({
      id: 'tenant-a',
      light: { primary: '#0f766e', secondary: '#7c3aed' },
      dark: { primary: '#2dd4bf' },
      shared: { 'radius-medium': '4px' },
      density: 'compact',
    })

    expect(host.getAttribute('data-tenant')).toBe('tenant-a')
    expect(host.getAttribute('data-density')).toBe('compact')
    expect(host.style.getPropertyValue('--um-primary')).toBe('#0f766e')
    expect(host.style.getPropertyValue('--um-secondary')).toBe('#7c3aed')
    expect(host.style.getPropertyValue('--um-radius-medium')).toBe('4px')

    // Switching scheme applies dark overrides cleanly
    manager.setScheme('dark')
    expect(host.style.getPropertyValue('--um-primary')).toBe('#2dd4bf')
    expect(host.style.getPropertyValue('--um-secondary')).toBe('')

    // Switching to Tenant B removes Tenant A's leftover tokens and density
    manager.setTheme({
      id: 'tenant-b',
      dark: { primary: '#f59e0b' },
      textSize: 'lg',
    })
    expect(host.getAttribute('data-tenant')).toBe('tenant-b')
    expect(host.hasAttribute('data-density')).toBe(false)
    expect(host.getAttribute('data-text-size')).toBe('lg')
    expect(host.style.getPropertyValue('--um-primary')).toBe('#f59e0b')
    expect(host.style.getPropertyValue('--um-radius-medium')).toBe('')

    manager.clear()
    expect(host.style.getPropertyValue('--um-primary')).toBe('')
    expect(host.hasAttribute('data-tenant')).toBe(false)
    expect(host.hasAttribute('data-text-size')).toBe(false)
    expect(events).toEqual(['tenant-a', 'tenant-b', null])
    unsub()
  })

  it('renders SSR CSS and executes the no-flash blocking init script cleanly before first paint', () => {
    const input = {
      id: 'kyiv-edu',
      light: { primary: '#1d4ed8', 'primary-foreground': '#ffffff' },
      dark: { primary: '#60a5fa', 'primary-foreground': '#000000' },
      shared: { 'radius-medium': '6px' },
      density: 'comfortable' as const,
      textSize: 'lg' as const,
    }

    const ssrCss = renderRuntimeThemeStyle(input, { scoped: true })
    expect(ssrCss).toContain('[data-tenant="kyiv-edu"]')
    expect(ssrCss).toContain('--um-primary: #1d4ed8;')
    expect(ssrCss).toContain('--um-primary: #60a5fa;')
    expect(ssrCss).not.toContain('</style>')

    // Embed serialized payload as server HTML would and execute the init script
    const payload = serializeRuntimeThemePayload(input)
    expect(payload).not.toContain('<')
    const scriptData = document.createElement('script')
    scriptData.id = 'um-runtime-theme-data'
    scriptData.type = 'application/json'
    scriptData.textContent = payload
    document.body.append(scriptData)

    document.documentElement.setAttribute('data-theme', 'dark')
    new Function(renderRuntimeThemeInitScript())()
    expect(document.documentElement.style.getPropertyValue('--um-primary')).toBe('#60a5fa')
    expect(document.documentElement.style.getPropertyValue('--um-radius-medium')).toBe('6px')
    expect(document.documentElement.getAttribute('data-density')).toBe('comfortable')
    expect(document.documentElement.getAttribute('data-text-size')).toBe('lg')

    // applyRuntimeTheme dispose only clears its own active application
    const h1 = applyRuntimeTheme({ light: { primary: '#111111' } }, { scheme: 'light' })
    const h2 = applyRuntimeTheme({ light: { primary: '#222222' } }, { scheme: 'light' })
    h1.dispose()
    expect(document.documentElement.style.getPropertyValue('--um-primary')).toBe('#222222')
    h2.dispose()
    expect(document.documentElement.style.getPropertyValue('--um-primary')).toBe('')
  })

  const hostile = '</style><script>alert(1)</script>'
  const attacks = [hostile, 'red; } body { display: none }', 'url(https://evil.example/x)', 'image-set("x")', '#fff\\', 'var(--um-primary, url(x))', 'expression(1)']

  it('checks a theme again when it only looks checked', () => {
    for (const attack of attacks) {
      // `fontSans` as an array is how a validated theme looks, and a customer can send that too.
      const forged = { id: `a"]${hostile}`, light: { primary: attack }, dark: { primary: attack }, shared: { [`x:${hostile}`]: attack }, fontSans: [attack] }
      const css = renderRuntimeThemeStyle(forged) + renderRuntimeThemeStyle(forged, { scoped: true }) + serializeRuntimeThemePayload(forged)
      expect(css).not.toMatch(/<|url|display|script|expression|image-set/i)
      const handle = applyRuntimeTheme(forged)
      expect(document.documentElement.getAttribute('style') ?? '').toBe('')
      expect(handle.errors.length).toBeGreaterThan(0)
      handle.dispose()
    }
  })

  it('reports odd input instead of failing', () => {
    for (const input of [{ fontSans: 5 }, { fontSans: { 0: 'Inter' } }, { shared: { toString: '5px', '--um-constructor': '5px', '--um-__proto__': '5px' } }, { light: [] }, { density: {}, textSize: 7 }]) {
      const result = validateRuntimeTheme(input)
      expect(result.valid).toBe(false)
      expect({ ...result.theme.light, ...result.theme.shared }).toEqual({})
    }
    const circle = validateRuntimeTheme({ light: { primary: 'var(--um-focus)', focus: 'var(--um-primary)', secondary: 'var(--um-secondary)', danger: '#ff0000' } })
    expect(circle.theme.light.danger).toBe('#ff0000')
    expect(circle.theme.light.secondary).toBeUndefined()
    expect(circle.theme.light.primary === undefined || circle.theme.light.focus === undefined).toBe(true)
  })

  it('writes colors in a form that is valid CSS', () => {
    expect(validateRuntimeTheme({ light: { primary: '0f766e', secondary: 'hsl(0, 100, 50)', divider: 'rgba(0,0,0,.5)' } }).theme.light)
      .toEqual({ primary: '#0f766e', secondary: '#ff0000', divider: '#00000080' })
  })

  it('keeps two customers apart when one server renders both at the same time', () => {
    const a = { id: 'a', light: { primary: '#aa0000' }, dark: { primary: '#ffaaaa' }, shared: { 'radius-medium': '4px' }, fontSans: ['Inter'] }
    const b = { id: 'b', light: { secondary: '#0000bb' } }
    const alone = [renderRuntimeThemeStyle(a, { scoped: true }), renderRuntimeThemeStyle(b, { scoped: true })]
    const payloads = [serializeRuntimeThemePayload(a), serializeRuntimeThemePayload(b)]
    for (let round = 0; round < 3; round++) {
      expect(renderRuntimeThemeStyle(a, { scoped: true })).toBe(alone[0])
      expect(renderRuntimeThemeStyle(b, { scoped: true })).toBe(alone[1])
      expect(serializeRuntimeThemePayload(a)).toBe(payloads[0])
      expect(serializeRuntimeThemePayload(b)).toBe(payloads[1])
    }
    expect(alone[1]).not.toMatch(/primary|radius|font|"a"/)
    expect(JSON.parse(payloads[1]!)).toEqual({ id: 'b', shared: {}, light: { '--um-secondary': '#0000bb' }, dark: {} })
  })

  it('gives each part of a page the colors of its own customer and of the nearest theme', () => {
    const colors = (id: string, light: string, dark: string) => renderRuntimeThemeStyle({ id, light: { primary: light }, dark: { primary: dark } }, { scoped: true })
    const css = `${colors('a', '#aa0001', '#aa0002')}\n${colors('b', '#bb0001', '#bb0002')}`
    const rules = [...css.matchAll(/([^{}]+)\{\s*--um-primary: (#\w+);\s*\}/g)].map(match => ({ selector: match[1]!.trim(), color: match[2]! }))
    expect(rules).toHaveLength(4)
    const colorOf = (id: string) => rules.filter(rule => document.getElementById(id)!.matches(rule.selector)).map(rule => rule.color)

    document.body.innerHTML = `
      <div data-tenant="a" id="plain"><p data-theme="dark" id="dark-inside"></p><p class="light" id="light-inside"></p></div>
      <div data-tenant="a" data-theme="dark" id="dark-itself"></div>
      <div class="dark"><div data-tenant="a" id="in-dark"></div><div data-tenant="a" class="light" id="light-in-dark"></div>
        <div data-theme="light"><div data-tenant="a" id="in-light-in-dark"></div></div></div>
      <div data-tenant="a"><div data-tenant="b" data-theme="dark" id="other"><p class="light" id="in-other"></p></div></div>`
    expect(Object.fromEntries(['plain', 'dark-inside', 'light-inside', 'dark-itself', 'in-dark', 'light-in-dark', 'in-light-in-dark', 'other', 'in-other'].map(id => [id, colorOf(id)]))).toEqual({
      plain: ['#aa0001'],
      'dark-inside': ['#aa0002'],
      'light-inside': ['#aa0001'],
      'dark-itself': ['#aa0002'],
      'in-dark': ['#aa0002'],
      'light-in-dark': ['#aa0001'],
      'in-light-in-dark': ['#aa0001'],
      other: ['#bb0002'],
      'in-other': ['#bb0001'],
    })
  })

  it('removes what the init script set when the customer changes or the theme is cleared', () => {
    const root = document.documentElement
    window.localStorage.setItem('umstack.runtime-theme', serializeRuntimeThemePayload({
      id: 'a', light: { primary: '#aa0000', secondary: '#00aa00' }, shared: { 'radius-medium': '4px' }, density: 'compact',
    }))
    new Function(renderRuntimeThemeInitScript())()
    expect(root.getAttribute('data-tenant')).toBe('a')
    expect(root.style.getPropertyValue('--um-secondary')).toBe('#00aa00')

    const manager = createRuntimeThemeManager()
    manager.setTheme({ light: { primary: '#0000bb' } })
    expect(root.getAttribute('style')).toBe('--um-primary: #0000bb;')
    expect(root.hasAttribute('data-tenant')).toBe(false)
    expect(root.hasAttribute('data-density')).toBe(false)
    manager.clear()
    expect(root.getAttribute('style') ?? '').toBe('')
    expect(root.getAttributeNames().filter(name => name.startsWith('data-um-'))).toEqual([])
  })

  it('ignores a cached theme with a value that the library did not write', () => {
    window.localStorage.setItem('umstack.runtime-theme', JSON.stringify({
      id: 'a"b', shared: { '--um-background': 'url(//evil.example)', '--um-primary': 'var(--um-focus)', color: 'red', '--um-radius-medium': '4px; color: red' },
    }))
    new Function(renderRuntimeThemeInitScript())()
    expect(document.documentElement.getAttribute('style')).toBe('--um-primary: var(--um-focus);')
    expect(document.documentElement.hasAttribute('data-tenant')).toBe(false)
  })

  it('treats the density and text size of a customer as defaults that the user can change', () => {
    const root = document.documentElement
    const theme = { id: 'a', density: 'compact', textSize: 'lg' }
    applyTextSize(root, 'xl')
    const first = applyRuntimeTheme(theme)
    expect([root.getAttribute('data-text-size'), root.getAttribute('data-density')]).toEqual(['xl', 'compact'])
    applyRuntimeTheme({ id: 'b', textSize: 'md', density: 'default' })
    expect([root.getAttribute('data-text-size'), root.getAttribute('data-density')]).toEqual(['xl', null])
    first.dispose()

    applyTextSize(root, 'md')
    const second = applyRuntimeTheme(theme)
    expect(root.getAttribute('data-text-size')).toBe('lg')
    // The user picks the size that the customer already had. It is now the user's.
    applyTextSize(root, 'lg')
    second.dispose()
    expect([root.getAttribute('data-text-size'), root.getAttribute('data-density')]).toEqual(['lg', null])
  })

  it('follows the light or dark theme of the page until it is cleared', async () => {
    const root = document.documentElement
    const manager = createRuntimeThemeManager()
    manager.setTheme({ light: { primary: '#aa0000' }, dark: { primary: '#ffaaaa' } })
    expect(root.style.getPropertyValue('--um-primary')).toBe('#aa0000')
    root.setAttribute('data-theme', 'dark')
    await Promise.resolve()
    expect(root.style.getPropertyValue('--um-primary')).toBe('#ffaaaa')
    manager.clear()
    root.setAttribute('data-theme', 'light')
    await Promise.resolve()
    expect(root.style.getPropertyValue('--um-primary')).toBe('')
  })
})
