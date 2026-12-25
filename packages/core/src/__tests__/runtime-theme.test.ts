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

afterEach(() => {
  document.documentElement.removeAttribute('style')
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-density')
  document.documentElement.removeAttribute('data-text-size')
  document.documentElement.removeAttribute('data-tenant')
  document.body.innerHTML = ''
  window.localStorage.clear()
})

describe('runtime multi-tenant themes (item 677)', () => {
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
      divider: 'hsl(0 0% 100% / 0.2)',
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
})
