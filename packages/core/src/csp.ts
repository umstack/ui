import { supportsTrustedTypes, type BrowserFeatureEnv } from './browser-features.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

export interface SvgChildSpec {
  readonly tag: 'path' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon'
  readonly attrs: Readonly<Record<string, string>>
}

export interface SvgIconSpec {
  readonly viewBox: string
  readonly className?: string
  readonly width?: string
  readonly height?: string
  readonly strokeWidth?: string
  readonly strokeLinecap?: 'butt' | 'round' | 'square'
  readonly strokeLinejoin?: 'miter' | 'round' | 'bevel'
  readonly children: readonly SvgChildSpec[]
}

/**
 * Builds an SVG element strictly through DOM APIs (`createElementNS`), with zero
 * `innerHTML` or inline style attributes so it passes strict CSP and Trusted Types.
 */
export function createSvgIcon(spec: SvgIconSpec, doc: Document = document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg')
  if (spec.className) svg.setAttribute('class', spec.className)
  if (spec.width) svg.setAttribute('width', spec.width)
  if (spec.height) svg.setAttribute('height', spec.height)
  svg.setAttribute('viewBox', spec.viewBox)
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', spec.strokeWidth ?? '2')
  if (spec.strokeLinecap) svg.setAttribute('stroke-linecap', spec.strokeLinecap)
  if (spec.strokeLinejoin) svg.setAttribute('stroke-linejoin', spec.strokeLinejoin)
  svg.setAttribute('aria-hidden', 'true')
  for (const child of spec.children) {
    const node = doc.createElementNS(SVG_NS, child.tag)
    for (const [name, value] of Object.entries(child.attrs)) node.setAttribute(name, value)
    svg.append(node)
  }
  return svg
}

export interface TrustedHtmlPolicyHandle {
  readonly mode: 'native' | 'fallback'
  readonly policyName: string
  createHTML: (input: string) => unknown
}

interface TrustedTypesGlobalLike {
  createPolicy: (name: string, rules: { createHTML: (input: string) => string }) => {
    createHTML: (input: string) => unknown
  }
}

/**
 * Escapes HTML special characters for text-only Trusted Types policies.
 * Prefer DOM creation (`createElement` / `textContent`) over HTML strings whenever possible.
 */
export function escapeTrustedHtmlText(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Creates an optional Trusted Types policy when the browser exposes `trustedTypes.createPolicy`.
 * Defaults to escaping HTML so untrusted strings cannot inject markup.
 * Create each name once: the browser throws when the `trusted-types` directive does not list the name, or lists it
 * without 'allow-duplicates' and it is already used.
 */
export function createTrustedHtmlPolicy(
  policyName = 'umstack-text',
  sanitize: (input: string) => string = escapeTrustedHtmlText,
  env?: BrowserFeatureEnv,
): TrustedHtmlPolicyHandle {
  if (!supportsTrustedTypes(env)) {
    return {
      mode: 'fallback',
      policyName,
      createHTML: input => sanitize(input),
    }
  }
  const tt = (env && 'trustedTypes' in env
    ? env.trustedTypes
    : (globalThis as { trustedTypes?: TrustedTypesGlobalLike }).trustedTypes) as TrustedTypesGlobalLike
  const policy = tt.createPolicy(policyName, { createHTML: sanitize })
  return {
    mode: 'native',
    policyName,
    createHTML: input => policy.createHTML(input),
  }
}

export interface AdoptedStyleResult {
  readonly mode: 'adopted' | 'unsupported'
  readonly active: boolean
}

/**
 * Manages dynamic CSS rules via Constructable Stylesheets (`adoptedStyleSheets`)
 * without inserting `<style>` tags or inline `style=""` attributes.
 */
export class AdoptedStyleManager {
  private sheet: CSSStyleSheet | null = null

  constructor(private readonly root: Document | ShadowRoot = document) {}

  get supported(): boolean {
    return typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in this.root
  }

  setRules(cssText: string): AdoptedStyleResult {
    if (!this.supported) return { mode: 'unsupported', active: false }
    if (!this.sheet) {
      this.sheet = new CSSStyleSheet()
      this.root.adoptedStyleSheets = [...this.root.adoptedStyleSheets, this.sheet]
    }
    this.sheet.replaceSync(cssText)
    return { mode: 'adopted', active: true }
  }

  dispose(): void {
    if (!this.sheet || !this.supported) return
    this.root.adoptedStyleSheets = this.root.adoptedStyleSheets.filter(item => item !== this.sheet)
    this.sheet = null
  }
}
