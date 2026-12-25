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
          .filter(c => c && !c.startsWith('ng-') && !c.startsWith('svelte-'))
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
  /** Return any structural parity violations for the mounted adapter DOM. */
  checkStructure: (container: HTMLElement, normalized: string) => string[]
}

function check(condition: boolean, message: string, errors: string[]) {
  if (!condition) errors.push(message)
}

export const HTML_PARITY_CASES: readonly HtmlParityCase[] = [
  {
    slug: 'button',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const btn = container.querySelector('button.btn')
      check(btn !== null, `button.btn missing in ${normalized}`, errors)
      if (btn) {
        check(btn.getAttribute('data-variant') === 'solid', `expected data-variant="solid"`, errors)
        check(btn.getAttribute('data-color') === 'primary', `expected data-color="primary"`, errors)
        check(btn.getAttribute('data-size') === 'md', `expected data-size="md"`, errors)
        check(btn.textContent?.trim() === 'Save', `expected text "Save"`, errors)
      }
      return errors
    },
  },
  {
    slug: 'badge',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('.badge-content, .badge') !== null, `badge missing in ${normalized}`, errors)
      check(normalized.includes('New'), `badge text "New" missing in ${normalized}`, errors)
      return errors
    },
  },
  {
    slug: 'alert',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const alert = container.querySelector('.alert')
      check(alert !== null, `alert root missing in ${normalized}`, errors)
      if (alert) {
        check(alert.getAttribute('role') === 'alert', `expected role="alert"`, errors)
        check(alert.getAttribute('data-color') === 'warning', `expected data-color="warning"`, errors)
        check(normalized.includes('Heads up'), `expected title "Heads up"`, errors)
      }
      return errors
    },
  },
  {
    slug: 'divider',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('hr.divider, [role="separator"].divider') !== null, `divider missing in ${normalized}`, errors)
      return errors
    },
  },
  {
    slug: 'code',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const code = container.querySelector('code.code')
      check(code !== null, `code.code missing in ${normalized}`, errors)
      if (code) check(code.textContent?.trim() === 'pnpm test', `expected "pnpm test"`, errors)
      return errors
    },
  },
  {
    slug: 'kbd',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const kbd = container.querySelector('kbd.kbd')
      check(kbd !== null, `kbd.kbd missing in ${normalized}`, errors)
      if (kbd) check((kbd.textContent?.trim() ?? '').includes('K'), `expected "K"`, errors)
      return errors
    },
  },
  {
    slug: 'spinner',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const spinner = container.querySelector('.spinner')
      check(spinner !== null, `.spinner missing in ${normalized}`, errors)
      if (spinner) check(spinner.getAttribute('role') === 'status', `expected role="status"`, errors)
      return errors
    },
  },
  {
    slug: 'progress',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('[role="progressbar"], progress') !== null, `progressbar missing in ${normalized}`, errors)
      check(container.querySelector('.progress') !== null, `.progress missing in ${normalized}`, errors)
      return errors
    },
  },
  {
    slug: 'skeleton',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('.skeleton') !== null, `.skeleton missing in ${normalized}`, errors)
      return errors
    },
  },
  {
    slug: 'link',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const link = container.querySelector('a.link')
      check(link !== null, `a.link missing in ${normalized}`, errors)
      if (link) {
        check(link.getAttribute('href') === 'https://example.com', `expected href`, errors)
        check(link.textContent?.trim() === 'Docs', `expected "Docs"`, errors)
      }
      return errors
    },
  },
  {
    slug: 'chip',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const chip = container.querySelector('.chip')
      check(chip !== null, `.chip missing in ${normalized}`, errors)
      if (chip) {
        check(chip.getAttribute('data-color') === 'primary', `expected data-color="primary"`, errors)
        check((chip.textContent?.trim() ?? '').includes('Beta'), `expected "Beta"`, errors)
      }
      return errors
    },
  },
  {
    slug: 'card',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const card = container.querySelector('.card')
      check(card !== null, `.card missing in ${normalized}`, errors)
      if (card) check((card.textContent?.trim() ?? '').includes('Summary'), `expected "Summary"`, errors)
      return errors
    },
  },
  {
    slug: 'input',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const wrapper = container.querySelector('.input-wrapper')
      const input = container.querySelector<HTMLInputElement>('input.input')
      const label = container.querySelector<HTMLLabelElement>('label.input-label')
      check(wrapper !== null, `.input-wrapper missing in ${normalized}`, errors)
      check(input !== null, `input.input missing in ${normalized}`, errors)
      check(label !== null, `label.input-label missing in ${normalized}`, errors)
      if (input && label) {
        check(label.htmlFor === input.id, `label htmlFor must match input id`, errors)
        check(input.name === 'email', `expected name="email"`, errors)
      }
      return errors
    },
  },
  {
    slug: 'textarea',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const ta = container.querySelector<HTMLTextAreaElement>('textarea.textarea')
      const label = container.querySelector<HTMLLabelElement>('label.textarea-label')
      check(ta !== null, `textarea.textarea missing in ${normalized}`, errors)
      check(label !== null, `label.textarea-label missing in ${normalized}`, errors)
      if (ta && label) check(label.htmlFor === ta.id, `label htmlFor must match textarea id`, errors)
      return errors
    },
  },
  {
    slug: 'select',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const sel = container.querySelector<HTMLSelectElement>('select.select-native')
      const label = container.querySelector<HTMLLabelElement>('label.select-label')
      check(sel !== null, `select.select-native missing in ${normalized}`, errors)
      check(label !== null, `label.select-label missing in ${normalized}`, errors)
      if (sel && label) {
        check(label.htmlFor === sel.id, `label htmlFor must match select id`, errors)
        check(Array.from(sel.options).some(o => o.value === 'kyiv' && o.textContent === 'Kyiv'), `expected Kyiv option`, errors)
      }
      return errors
    },
  },
  {
    slug: 'checkbox',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('input[type="checkbox"]') !== null, `checkbox input missing in ${normalized}`, errors)
      check((container.textContent?.trim() ?? '').includes('Accept'), `expected "Accept"`, errors)
      return errors
    },
  },
  {
    slug: 'switch',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('input[type="checkbox"][role="switch"]') !== null, `switch input missing in ${normalized}`, errors)
      check((container.textContent?.trim() ?? '').includes('Alerts'), `expected "Alerts"`, errors)
      return errors
    },
  },
  {
    slug: 'tabs',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const tablist = container.querySelector('[role="tablist"]')
      const tabs = container.querySelectorAll('[role="tab"]')
      const panels = container.querySelectorAll('[role="tabpanel"]')
      check(tablist !== null, `tablist missing in ${normalized}`, errors)
      check(tabs.length === 2, `expected 2 tabs, got ${tabs.length}`, errors)
      check(panels.length === 2, `expected 2 panels, got ${panels.length}`, errors)
      if (tabs[0] && panels[0]) {
        check(tabs[0].getAttribute('aria-controls') === panels[0].id, `tab aria-controls must match panel id`, errors)
        check(panels[0].getAttribute('aria-labelledby') === tabs[0].id, `panel aria-labelledby must match tab id`, errors)
      }
      return errors
    },
  },
  {
    slug: 'pagination',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      check(container.querySelector('nav.pagination') !== null, `nav.pagination missing in ${normalized}`, errors)
      check(container.querySelector('button[aria-current="page"]')?.textContent?.trim() === '1', `expected active page 1`, errors)
      return errors
    },
  },
  {
    slug: 'modal',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const dialog = container.querySelector('dialog.modal')
      check(dialog !== null, `dialog.modal missing in ${normalized}`, errors)
      if (dialog) {
        check(dialog.getAttribute('aria-modal') === 'true', `expected aria-modal="true"`, errors)
        check(dialog.querySelector('.modal-close-btn') !== null, `expected .modal-close-btn`, errors)
      }
      return errors
    },
  },
  {
    slug: 'empty-state',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const el = container.querySelector('.empty-state')
      check(el !== null, `.empty-state missing in ${normalized}`, errors)
      if (el) check((el.textContent ?? '').includes('No items'), `expected "No items"`, errors)
      return errors
    },
  },
  {
    slug: 'stat',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const el = container.querySelector('.stat')
      check(el !== null, `.stat missing in ${normalized}`, errors)
      if (el) check((el.textContent ?? '').includes('42'), `expected "42"`, errors)
      return errors
    },
  },
  {
    slug: 'banner',
    checkStructure: (container, normalized) => {
      const errors: string[] = []
      const el = container.querySelector('.banner')
      check(el !== null, `.banner missing in ${normalized}`, errors)
      if (el) check((el.textContent ?? '').includes('Maintenance'), `expected "Maintenance"`, errors)
      return errors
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
        expect(testCase.checkStructure(mounted.container, normalized)).toEqual([])
      })
    }
  })
}
