// Every adapter typechecks its suite with its own settings, and this import of the contract is all they share.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./html-parity-cases.d.ts" />
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// Brings the types of Node.js, which the adapters do not install.
import type {} from 'vite'
import { HOST, htmlDifference } from './html-difference.js'
import { installTopLayer } from './top-layer.js'

const ID_REFERENCES = new Set([
  'for', 'list', 'form', 'popovertarget', 'commandfor',
  'aria-labelledby', 'aria-describedby', 'aria-details', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-errormessage',
])

const isGlobalAttribute = (name: string) => /^(?:aria-|data-|(?:class|dir|hidden|id|inert|lang|popover|role|style|tabindex|title)$)/.test(name)

const BOOLEAN_ATTRIBUTES = new Set([
  'allowfullscreen', 'async', 'autofocus', 'autoplay', 'controls', 'default', 'disabled', 'formnovalidate', 'inert',
  'loop', 'multiple', 'muted', 'novalidate', 'open', 'playsinline', 'readonly', 'required', 'reversed',
])

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])

/** ARIA defines these values as the default, so writing them out changes nothing. */
const ARIA_DEFAULTS = new Map([
  ...['aria-atomic', 'aria-busy', 'aria-disabled', 'aria-invalid', 'aria-modal', 'aria-multiline', 'aria-multiselectable',
    'aria-readonly', 'aria-required'].map(name => [name, 'false'] as const),
  ['aria-live', 'off'],
])

/** Default values that HTML and ARIA define for one element or role only. */
function isElementDefault(element: Element, name: string, value: string): boolean {
  switch (name) {
    case 'role': return IMPLICIT_ROLES.get(element.localName) === value
    case 'aria-orientation': return value === 'horizontal' && (element.localName === 'hr' || element.getAttribute('role') === 'tablist')
    case 'aria-required': return value === 'false' || element.hasAttribute('required')
    case 'rows': return value === '2'
    case 'placeholder': return value === ''
    // Svelte writes an empty `dir` when there is no direction. It is not a valid value, so browsers ignore it.
    case 'dir': return value === ''
    case 'tabindex': return value === '0' && element.matches(TAB_STOPS)
    // Vue writes this value as an attribute too, which HTML does not define.
    case 'value': return element.localName === 'select' || element.localName === 'textarea'
    default: return ARIA_DEFAULTS.get(name) === value
  }
}

/** Elements that are in the Tab order without `tabindex="0"`. */
const TAB_STOPS = 'a[href], button, input, select, textarea, summary'

/** Roles that these elements have by themselves. */
const IMPLICIT_ROLES = new Map([['hr', 'separator'], ['dialog', 'dialog'], ['nav', 'navigation'], ['button', 'button']])

/** Parts that an adapter always renders, because it cannot see whether content was passed. Their styles hide an empty one. */
const HIDDEN_WHEN_EMPTY = '.alert-icon, .app-frame-aside, .app-frame-bottom, .chat-message-actions, .chat-message-avatar, .page-header-actions, '
  + '.page-header-badge, .page-header-extra, .progress-circle-content, .stat-extra'

/** Optional parts that some adapters leave out and others keep in the page with `hidden` until they are needed. */
const OPTIONAL_PARTS = '.avatar-count, .calendar-pickers, .chat-message-sources, .color-picker-opacity, .form-wizard-draft-banner, '
  + '.form-wizard-button, .rating-clear, .repeat-rule-field, .repeat-rule-preview-empty, .select-clear-btn, .slider-value, .slug-field-follow'

/** Compiler markers and slot names, which no stylesheet, script or assistive technology reads. */
const isAuthoringAttribute = (name: string) => /^(?:_ng|ng-|um-|data-v-|data-hk$|slot$)/.test(name)

const isHidden = (element: Element) => element.getAttribute('hidden') === '' || (element as HTMLElement).style?.display === 'none'

const cssDirectory = resolve(import.meta.dirname, '../src/css')

/** Every selector in a stylesheet. A nested one follows the selectors it is nested in. */
function readSelectors(css: string): string[] {
  const selectors: string[] = []
  const open: string[] = []
  for (const [, prelude, end] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]*)([{};])/g)) {
    if (end === '}') open.pop()
    if (end !== '{') continue
    const own = prelude!.replace(/\s+/g, ' ').trim()
    const nested = own.startsWith('@') ? '' : own
    const parents = open.filter(Boolean).join(' ')
    selectors.push(...nested.split(/, ?(?![^(]*\))/).filter(Boolean).map(selector => `${parents} ${selector}`.trim()))
    open.push(nested)
  }
  return selectors
}

/** The selectors of the core stylesheets that read a data attribute, by the attribute's name. */
const dataSelectors = new Map<string, { selector: string; test: string }[]>()
for (const file of readdirSync(cssDirectory).filter(name => name.endsWith('.css'))) {
  for (const selector of readSelectors(readFileSync(resolve(cssDirectory, file), 'utf8'))) {
    for (const [test, name] of selector.matchAll(/\[(data-[\w-]+)[^\]]*\]/g)) {
      const uses = dataSelectors.get(name!) ?? []
      uses.push({ selector, test })
      dataSelectors.set(name!, uses)
    }
  }
}

/**
 * How the styles of an element read one of its data attributes: by its value, only by its presence, or not at all.
 * What no style reads is an adapter's own note, such as the key of a listener.
 */
function styleUse(element: Element, name: string): 'value' | 'presence' | undefined {
  const classes = [...element.classList].map(item => new RegExp(`\\.${item.replace(/[^\w-]/g, '\\$&')}(?![\\w-])`))
  const tests = dataSelectors.get(name)?.filter(({ selector, test }) =>
    element.matches(test) && (!classes.length || classes.some(pattern => pattern.test(selector))))
  if (!tests?.length) return undefined
  // A value is the default when every style for it also applies without the attribute, and the other way round.
  const absent = `:not([${name}])`
  const present = `[${name}="${element.getAttribute(name)}"]`
  const selectors = new Set(dataSelectors.get(name)!.map(({ selector }) => selector))
  const isDefault = tests.every(({ selector, test }) => selector.includes(`${absent}, ${present}`)
    || (selector.includes(absent) ? selectors.has(selector.replace(absent, present)) : test === present && selectors.has(selector.replace(present, absent))))
  if (isDefault) return undefined
  return tests.some(({ test }) => test.includes('=')) ? 'value' : 'presence'
}

/** Web Components keep optional parts in the page and hide them. A hidden part without text is the same as no part. */
const isEmptyPlaceholder = (element: Element) =>
  isHidden(element) && (!element.textContent?.trim() || element.matches(OPTIONAL_PARTS))
  || element.matches(HIDDEN_WHEN_EMPTY) && !element.firstElementChild && !element.textContent?.trim()

/** How a decorative icon is drawn is left to the screenshot suite. Its place, classes and state are compared. */
const isIcon = (element: Element) =>
  element.localName === 'svg' && element.closest('[aria-hidden="true"]') !== null && !element.querySelector('[class]')

function sortedStyle(element: Element): string {
  const { style } = element as HTMLElement
  return Array.from(style, name => `${name}: ${style.getPropertyValue(name)}${style.getPropertyPriority(name) ? ' !important' : ''}`)
    .sort().join('; ')
}

/** Current state of a form control. One adapter may set the property and another the attribute. */
function controlState(element: Element): [string, string | null][] {
  if (element instanceof HTMLInputElement) {
    if (element.type === 'checkbox' || element.type === 'radio') {
      return [
        ['value', element.value],
        ...element.checked ? [['checked', null] satisfies [string, null]] : [],
        ...element.indeterminate ? [['indeterminate', null] satisfies [string, null]] : [],
      ]
    }
    return element.type === 'file' || element.value === '' ? [] : [['value', element.value]]
  }
  if (element instanceof HTMLOptionElement) {
    return [['value', element.value], ...element.selected ? [['selected', null] satisfies [string, null]] : []]
  }
  return []
}

/**
 * The HTML a browser, a stylesheet and a screen reader get, without what only a framework needs: custom element
 * hosts, comments, compiler attributes, generated names, attribute order and white space. A value that HTML or
 * ARIA defines as the default counts as absent. Everything else is a difference.
 */
export function normalizeAdapterHtml(container: Element): string {
  const document = container.ownerDocument
  const referenced = new Set<string>()
  for (const element of container.querySelectorAll('*')) {
    for (const name of ID_REFERENCES) {
      for (const id of element.getAttribute(name)?.split(/\s+/) ?? []) referenced.add(id)
    }
  }
  const names = new Map<string, string>()
  const rename = (name: string, prefix: string) => {
    const renamed = names.get(name) ?? `${prefix}-${names.size + 1}`
    names.set(name, renamed)
    return renamed
  }
  const renameId = (id: string) => {
    const target = document.getElementById(id)
    if (!target) return 'missing-id'
    return isEmptyPlaceholder(target) ? '' : rename(id, 'id')
  }
  const renameInValue = (value: string) => value
    .replace(/url\(["']?#([^"')]+)["']?\)/g, (_, id: string) => `url(#${renameId(id)})`)
    .replace(/(anchor-name|position-anchor): (--[\w-]+)/g, (_, property: string, anchor: string) => `${property}: --${rename(anchor, 'anchor')}`)

  const attributes = (element: Element) => {
    const result: [string, string | null][] = controlState(element)
    const hasState = element instanceof HTMLInputElement || element instanceof HTMLOptionElement
    // Other attributes of a component's own element, such as `<um-tab-panel label>` or `<ol um-timeline label>`, are its inputs.
    const isComponent = element.localName.includes('-') || element.getAttributeNames().some(name => name.startsWith('um-'))
    const icon = isIcon(element)
    // In the order of their names, so that generated ids are numbered the same way.
    for (const { name, value } of Array.from(element.attributes).sort((a, b) => a.name < b.name ? -1 : 1)) {
      if ((isComponent || icon) && !isGlobalAttribute(name)) continue
      if (name.startsWith('data-')) {
        const use = styleUse(element, name)
        if (use) result.push([name, use === 'value' ? value : null])
        continue
      }
      // Inside a hidden part, hiding a child once more changes nothing.
      if (name === 'aria-hidden' && element.parentElement?.closest('[aria-hidden="true"]')) continue
      if (isAuthoringAttribute(name) || isElementDefault(element, name, value)) continue
      if (hasState && (name === 'value' || name === 'checked' || name === 'selected')) continue
      if (name === 'class') {
        const classes = value.split(/\s+/).filter(item => item && !/^(?:ng-|svelte-)/.test(item)).sort()
        if (classes.length) result.push([name, classes.join(' ')])
      } else if (name === 'style') {
        const style = renameInValue(sortedStyle(element))
        if (style && style !== 'display: contents') result.push([name, style])
      } else if (name === 'id') {
        if (referenced.has(value)) result.push([name, renameId(value)])
      } else if (ID_REFERENCES.has(name)) {
        const ids = value.split(/\s+/).map(id => id && renameId(id)).filter(Boolean)
        // An empty `form` detaches a control from its form.
        if (ids.length || value === '') result.push([name, ids.join(' ')])
      } else if (BOOLEAN_ATTRIBUTES.has(name) || (name === 'hidden' && value !== 'until-found')) {
        result.push([name, null])
      } else {
        result.push([name, renameInValue(value)])
      }
    }
    return result.sort(([a], [b]) => a < b ? -1 : 1)
      .map(([name, value]) => value === null ? ` ${name}` : ` ${name}="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`).join('')
  }

  // One line per element and text, so that a difference reads as a line.
  const lines: string[] = []
  let text = ''
  const flushText = (indent: string) => {
    const normalized = text.replace(/\s+/g, ' ').trim()
    if (normalized) lines.push(indent + normalized)
    text = ''
  }
  const visit = (nodes: Iterable<Node>, indent: string) => {
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.nodeValue ?? ''
        continue
      }
      if (!(node instanceof Element) || isEmptyPlaceholder(node)) continue
      const isHost = node.localName.includes('-')
      const own = attributes(node)
      // A group without attributes draws nothing, and an element that only lays out as its children adds nothing.
      const isTransparent = isHost ? !node.hasAttribute('class') && /^(?:none|presentation)?$/.test(node.getAttribute('role') ?? '')
        : !own && (node.localName === 'g' || (node as HTMLElement).style?.display === 'contents')
      if (node.localName === 'defs' && !node.hasChildNodes()) continue
      if (isTransparent) {
        visit(node.childNodes, indent)
        continue
      }
      flushText(indent)
      const tag = isHost ? HOST : node.localName
      lines.push(`${indent}<${tag}${own}>`)
      if (VOID_ELEMENTS.has(tag)) continue
      const start = lines.length
      if (node instanceof HTMLTextAreaElement) text = node.value
      else if (!isIcon(node)) visit(node.childNodes, `${indent}  `)
      flushText(`${indent}  `)
      if (lines.length === start) lines[start - 1] += `</${tag}>`
      else lines.push(`${indent}</${tag}>`)
    }
  }
  visit(container.childNodes, '')
  flushText('')
  return `${lines.join('\n')}\n`
}

/** The browser features and the date that the examples need to render the same HTML every time. Returns the cleanup. */
export function prepareParityPage({ topLayer = true } = {}) {
  const removeTopLayer = topLayer ? installTopLayer() : undefined
  // Calendars open on the current month.
  vi.useFakeTimers({ now: new Date(2026, 9, 1, 12), toFake: ['Date'] })
  // jsdom has no layout, so there is no size to report.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  return () => {
    // An open dialog closes when it leaves the page.
    document.body.replaceChildren()
    removeTopLayer?.()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
}

/** Some components ask the browser what it supports, which answers after a few steps. */
export async function settle() {
  for (let step = 0; step < 10; step++) await Promise.resolve()
}

export interface HtmlParityHarness {
  container: HTMLElement
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

type KnownDifferences = Record<string, Record<string, { reason: string; lines: string[] }>>

const directory = resolve(import.meta.dirname, 'html-parity')

/**
 * Compares every documented example with the HTML that the adapters share. `pnpm html-parity:update` collects
 * the HTML of all seven, writes what most of them agree on, and records the lines in which the others differ.
 */
export function htmlParityContract<Module>(
  adapter: string,
  cases: Record<string, unknown>,
  mount: (example: Module) => HtmlParityHarness | Promise<HtmlParityHarness>,
) {
  describe(`${adapter} HTML parity`, () => {
    const output = process.env.UMSTACK_HTML_PARITY_OUT
    const known: KnownDifferences = output ? {} : JSON.parse(readFileSync(resolve(directory, 'differences.json'), 'utf8'))
    let mounted: HtmlParityHarness | undefined

    beforeEach(() => prepareParityPage())

    afterEach(async () => {
      await mounted?.destroy()
      mounted = undefined
    })

    for (const [name, example] of Object.entries(cases)) {
      it(`renders the shared HTML of ${name}`, async () => {
        mounted = await mount(example as Module)
        await mounted.flush()
        // Long work, such as comparing two texts, runs in steps and says when it is done.
        const { container } = mounted
        await vi.waitFor(() => expect(container.querySelector('[aria-busy="true"]')).toBeNull())
        await settle()
        await mounted.flush()
        const html = normalizeAdapterHtml(container)
        if (output) {
          mkdirSync(resolve(output, adapter), { recursive: true })
          writeFileSync(resolve(output, adapter, `${name}.html`), html)
          return
        }
        const shared = readFileSync(resolve(directory, `${name}.html`), 'utf8')
        expect(htmlDifference(shared, html), `${adapter} renders other HTML for ${name} than the other adapters. Fix the adapter; see "HTML parity" in packages/core/test-support/AGENTS.md`)
          .toEqual(known[name]?.[adapter]?.lines ?? [])
      })
    }
  })
}
