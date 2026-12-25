import { afterEach, describe, expect, it } from 'vitest'

const ID_ATTRS = new Set([
  'id',
  'for',
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
  'aria-errormessage',
  'popovertarget',
])

const BOOLEAN_ATTRS = new Set([
  'disabled',
  'hidden',
  'required',
  'readonly',
  'checked',
  'open',
  'multiple',
  'novalidate',
  'selected',
  'inert',
])

const FRAMEWORK_ATTR_PATTERNS = [
  /^_ngcontent-/,
  /^_nghost-/,
  /^ng-reflect-/,
  /^ng-version$/,
  /^data-v-/,
  /^svelte-/,
]

function isFrameworkOnlyAttr(name: string, value: string): boolean {
  if (FRAMEWORK_ATTR_PATTERNS.some(re => re.test(name))) return true
  if (name === 'style' && value.replace(/\s+/g, '') === 'display:contents;') return true
  if (name === 'style' && value.replace(/\s+/g, '') === 'display:contents') return true
  return false
}

/**
 * Normalize rendered DOM from any of the seven umstack adapters into canonical HTML.
 *
 * - Unwraps `um-*` custom element hosts (Web Components and Angular component hosts).
 * - Strips framework comment anchors and framework-private attributes (`_ng*`, `data-v-*`).
 * - Remaps dynamic IDs (`id`, `for`, `aria-*`, `popovertarget`) deterministically in document order
 *   so ID relationships are strictly verified while random suffixes are ignored.
 * - Sorts class lists and attributes alphabetically for deterministic comparison.
 */
export function normalizeAdapterHtml(container: Element): string {
  const idMap = new Map<string, string>()
  let nextId = 1

  const mapToken = (raw: string): string => {
    const trimmed = raw.trim()
    if (!trimmed) return ''
    let mapped = idMap.get(trimmed)
    if (!mapped) {
      mapped = `id-${nextId++}`
      idMap.set(trimmed, mapped)
    }
    return mapped
  }

  // Pass 1: collect all declared `id` attributes in document order so forward references resolve consistently.
  const collectIds = (node: Node) => {
    if (node.nodeType === 1) {
      const el = node as Element
      const tag = el.tagName.toLowerCase()
      if (!tag.includes('-')) {
        const id = el.getAttribute('id')
        if (id) mapToken(id)
      }
      for (const child of Array.from(el.childNodes)) collectIds(child)
    }
  }
  for (const child of Array.from(container.childNodes)) collectIds(child)

  const serialize = (node: Node): string => {
    if (node.nodeType === 3) {
      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
      return text
    }
    if (node.nodeType !== 1) return ''

    const el = node as Element
    const tag = el.tagName.toLowerCase()

    // Unwrap custom element hosts (`um-*`) so Web Components and Angular match native adapter markup.
    if (tag.includes('-')) {
      return Array.from(el.childNodes).map(serialize).filter(Boolean).join('')
    }

    const attrs: Array<[string, string | null]> = []
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      let value = attr.value
      if (isFrameworkOnlyAttr(name, value)) continue

      if (name === 'class') {
        const classes = value
          .split(/\s+/)
          .filter(c => c && !/^ng-/.test(c) && !/^svelte-/.test(c))
          .sort()
        if (classes.length === 0) continue
        value = classes.join(' ')
      } else if (name === 'style') {
        const cleaned = value
          .split(';')
          .map(part => part.trim())
          .filter(Boolean)
          .sort()
          .join('; ')
        if (!cleaned) continue
        value = cleaned
      } else if (ID_ATTRS.has(name)) {
        const tokens = value.trim().split(/\s+/).filter(Boolean).map(t => idMap.get(t) ?? mapToken(t))
        if (tokens.length === 0) continue
        value = tokens.join(' ')
      } else if (BOOLEAN_ATTRS.has(name)) {
        attrs.push([name, null])
        continue
      }

      attrs.push([name, value])
    }

    attrs.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    const attrText = attrs
      .map(([name, value]) => (value === null ? name : `${name}="${value.replace(/"/g, '&quot;')}"`))
      .join(' ')

    const open = attrText ? `<${tag} ${attrText}>` : `<${tag}>`
    const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
    if (voidTags.has(tag)) return open

    const inner = Array.from(el.childNodes).map(serialize).filter(Boolean).join('')
    return `${open}${inner}</${tag}>`
  }

  return Array.from(container.childNodes).map(serialize).filter(Boolean).join('')
}

/**
 * Canonical structural selectors and required attributes shared across all seven adapters.
 * Every adapter must produce matching semantic root tags, CSS classes, ARIA roles, and `data-*` contracts.
 */
export interface HtmlParityCase {
  slug: string
  /** Verify semantic tags, classes, ARIA attributes, and normalized HTML structure. */
  assertStructure: (container: HTMLElement, normalized: string) => void
}

export const HTML_PARITY_CASES: readonly HtmlParityCase[] = [
  {
    slug: 'button',
    assertStructure: (container, normalized) => {
      const btn = container.querySelector('button.btn')
      expect(btn, `button root missing in ${normalized}`).not.toBeNull()
      expect(btn!.getAttribute('data-variant')).toBe('solid')
      expect(btn!.getAttribute('data-color')).toBe('primary')
      expect(btn!.getAttribute('data-size')).toBe('md')
      expect(btn!.textContent?.trim()).toBe('Save')
    },
  },
  {
    slug: 'badge',
    assertStructure: (container, normalized) => {
      const badge = container.querySelector('.badge-content, .badge')
      expect(badge, `badge missing in ${normalized}`).not.toBeNull()
      expect(normalized).toContain('New')
    },
  },
  {
    slug: 'alert',
    assertStructure: (container, normalized) => {
      const alert = container.querySelector('.alert')
      expect(alert, `alert root missing in ${normalized}`).not.toBeNull()
      expect(alert!.getAttribute('role')).toBe('alert')
      expect(alert!.getAttribute('data-color')).toBe('warning')
      expect(normalized).toContain('Heads up')
    },
  },
  {
    slug: 'divider',
    assertStructure: (container, normalized) => {
      const hr = container.querySelector('hr.divider, [role="separator"].divider')
      expect(hr, `divider missing in ${normalized}`).not.toBeNull()
    },
  },
  {
    slug: 'code',
    assertStructure: (container, normalized) => {
      const code = container.querySelector('code.code')
      expect(code, `code element missing in ${normalized}`).not.toBeNull()
      expect(code!.textContent?.trim()).toBe('pnpm test')
    },
  },
  {
    slug: 'kbd',
    assertStructure: (container, normalized) => {
      const kbd = container.querySelector('kbd.kbd')
      expect(kbd, `kbd element missing in ${normalized}`).not.toBeNull()
      expect(kbd!.textContent?.trim()).toContain('K')
    },
  },
  {
    slug: 'spinner',
    assertStructure: (container, normalized) => {
      const spinner = container.querySelector('.spinner')
      expect(spinner, `spinner missing in ${normalized}`).not.toBeNull()
      expect(spinner!.getAttribute('role')).toBe('status')
    },
  },
  {
    slug: 'progress',
    assertStructure: (container, normalized) => {
      const bar = container.querySelector('[role="progressbar"], progress')
      expect(bar, `progress control missing in ${normalized}`).not.toBeNull()
      expect(container.querySelector('.progress')).not.toBeNull()
    },
  },
  {
    slug: 'skeleton',
    assertStructure: (container, normalized) => {
      const sk = container.querySelector('.skeleton')
      expect(sk, `skeleton missing in ${normalized}`).not.toBeNull()
    },
  },
  {
    slug: 'link',
    assertStructure: (container, normalized) => {
      const link = container.querySelector('a.link')
      expect(link, `anchor.link missing in ${normalized}`).not.toBeNull()
      expect(link!.getAttribute('href')).toBe('https://example.com')
      expect(link!.textContent?.trim()).toBe('Docs')
    },
  },
  {
    slug: 'chip',
    assertStructure: (container, normalized) => {
      const chip = container.querySelector('.chip')
      expect(chip, `chip missing in ${normalized}`).not.toBeNull()
      expect(chip!.getAttribute('data-color')).toBe('primary')
      expect(chip!.textContent?.trim()).toContain('Beta')
    },
  },
  {
    slug: 'card',
    assertStructure: (container, normalized) => {
      const card = container.querySelector('.card')
      expect(card, `card missing in ${normalized}`).not.toBeNull()
      expect(card!.textContent?.trim()).toContain('Summary')
    },
  },
  {
    slug: 'input',
    assertStructure: (container, normalized) => {
      const wrapper = container.querySelector('.input-wrapper')
      const input = container.querySelector<HTMLInputElement>('input.input')
      const label = container.querySelector<HTMLLabelElement>('label.input-label')
      expect(wrapper, `input-wrapper missing in ${normalized}`).not.toBeNull()
      expect(input, `input.input missing in ${normalized}`).not.toBeNull()
      expect(label, `input-label missing in ${normalized}`).not.toBeNull()
      expect(label!.htmlFor).toBe(input!.id)
      expect(input!.name).toBe('email')
    },
  },
  {
    slug: 'textarea',
    assertStructure: (container, normalized) => {
      const ta = container.querySelector<HTMLTextAreaElement>('textarea.textarea')
      const label = container.querySelector<HTMLLabelElement>('label.textarea-label')
      expect(ta, `textarea.textarea missing in ${normalized}`).not.toBeNull()
      expect(label, `textarea-label missing in ${normalized}`).not.toBeNull()
      expect(label!.htmlFor).toBe(ta!.id)
    },
  },
  {
    slug: 'select',
    assertStructure: (container, normalized) => {
      const sel = container.querySelector<HTMLSelectElement>('select.select-native')
      const label = container.querySelector<HTMLLabelElement>('label.select-label')
      expect(sel, `select-native missing in ${normalized}`).not.toBeNull()
      expect(label, `select-label missing in ${normalized}`).not.toBeNull()
      expect(label!.htmlFor).toBe(sel!.id)
      expect(Array.from(sel!.options).some(o => o.value === 'kyiv' && o.textContent === 'Kyiv')).toBe(true)
    },
  },
  {
    slug: 'checkbox',
    assertStructure: (container, normalized) => {
      const cb = container.querySelector<HTMLInputElement>('input[type="checkbox"]')
      expect(cb, `checkbox input missing in ${normalized}`).not.toBeNull()
      expect(container.textContent?.trim()).toContain('Accept')
    },
  },
  {
    slug: 'switch',
    assertStructure: (container, normalized) => {
      const sw = container.querySelector<HTMLInputElement>('input[type="checkbox"][role="switch"]')
      expect(sw, `switch input missing in ${normalized}`).not.toBeNull()
      expect(container.textContent?.trim()).toContain('Alerts')
    },
  },
  {
    slug: 'tabs',
    assertStructure: (container, normalized) => {
      const tablist = container.querySelector('[role="tablist"]')
      const tabs = container.querySelectorAll('[role="tab"]')
      const panels = container.querySelectorAll('[role="tabpanel"]')
      expect(tablist, `tablist missing in ${normalized}`).not.toBeNull()
      expect(tabs.length).toBe(2)
      expect(panels.length).toBe(2)
      expect(tabs[0]!.getAttribute('aria-controls')).toBe(panels[0]!.id)
      expect(panels[0]!.getAttribute('aria-labelledby')).toBe(tabs[0]!.id)
    },
  },
  {
    slug: 'pagination',
    assertStructure: (container, normalized) => {
      const nav = container.querySelector('nav.pagination')
      const current = container.querySelector('button[aria-current="page"]')
      expect(nav, `pagination nav missing in ${normalized}`).not.toBeNull()
      expect(current?.textContent?.trim()).toBe('1')
    },
  },
  {
    slug: 'modal',
    assertStructure: (container, normalized) => {
      const dialog = container.querySelector('dialog.modal')
      expect(dialog, `dialog.modal missing in ${normalized}`).not.toBeNull()
      expect(dialog!.getAttribute('aria-modal')).toBe('true')
      expect(dialog!.querySelector('.modal-close-btn')).not.toBeNull()
    },
  },
  {
    slug: 'empty-state',
    assertStructure: (container, normalized) => {
      const el = container.querySelector('.empty-state')
      expect(el, `empty-state missing in ${normalized}`).not.toBeNull()
      expect(el!.textContent).toContain('No items')
    },
  },
  {
    slug: 'stat',
    assertStructure: (container, normalized) => {
      const el = container.querySelector('.stat')
      expect(el, `stat missing in ${normalized}`).not.toBeNull()
      expect(el!.textContent).toContain('42')
    },
  },
  {
    slug: 'banner',
    assertStructure: (container, normalized) => {
      const el = container.querySelector('.banner')
      expect(el, `banner missing in ${normalized}`).not.toBeNull()
      expect(el!.textContent).toContain('Maintenance')
    },
  },
] as const

export interface HtmlParityHarness {
  container: HTMLElement
  destroy: () => void | Promise<void>
}

export function htmlParityContract(
  adapterName: string,
  mountComponent: (slug: string) => Promise<HtmlParityHarness>,
) {
  describe(`${adapterName} HTML parity contract`, () => {
    let mounted: HtmlParityHarness | undefined

    afterEach(async () => {
      await mounted?.destroy()
      mounted = undefined
      document.body.replaceChildren()
    })

    for (const testCase of HTML_PARITY_CASES) {
      it(`renders canonical HTML structure for ${testCase.slug}`, async () => {
        mounted = await mountComponent(testCase.slug)
        const normalized = normalizeAdapterHtml(mounted.container)
        expect(normalized.length).toBeGreaterThan(0)
        testCase.assertStructure(mounted.container, normalized)
      })
    }
  })
}
