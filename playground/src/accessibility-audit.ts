import { checkLabelInName } from '@umstack/core'

export type HeadingRegionIssueKind =
  | 'missing-h1'
  | 'multiple-h1'
  | 'skipped-heading-level'
  | 'empty-heading'
  | 'missing-main'
  | 'multiple-main'
  | 'nested-main'
  | 'duplicate-unlabeled-landmark'

export interface HeadingRegionIssue {
  kind: HeadingRegionIssueKind
  detail: string
  selector?: string
}

export interface HeadingInfo {
  level: number
  text: string
  tag: string
}

export interface LandmarkInfo {
  role: string
  label: string
  tag: string
}

export interface HeadingRegionAuditResult {
  ok: boolean
  headings: HeadingInfo[]
  landmarks: LandmarkInfo[]
  issues: HeadingRegionIssue[]
}

export interface HeadingRegionAuditOptions {
  /** When auditing a fragment rather than a full screen, allow zero `<main>` elements. */
  requireMain?: boolean
  /** Require exactly one `<h1>` heading. Defaults to true. */
  requireH1?: boolean
}

export interface LabelInNameViolation {
  tag: string
  role: string
  visibleText: string
  accessibleName: string
  normalizedVisible: string
  normalizedName: string
}

export interface LabelInNameAuditResult {
  ok: boolean
  checked: number
  violations: LabelInNameViolation[]
}

const sectioningAncestors = 'article, aside, main, nav, section'
const interactiveSelector = [
  'button',
  'a[href]',
  'summary',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
].join(', ')

function isElementHidden(element: Element): boolean {
  if (element.hasAttribute('hidden') || element.getAttribute('aria-hidden') === 'true') return true
  const el = element as HTMLElement
  if (el.inert) return true
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return true
  if (typeof getComputedStyle === 'function') {
    const style = getComputedStyle(element)
    if (style.display === 'none' || style.visibility === 'hidden') return true
  }
  return false
}

function hasHiddenAncestor(element: Element, stopAt: Node): boolean {
  let current: Element | null = element
  while (current && current !== stopAt) {
    if (isElementHidden(current)) return true
    current = current.parentElement
  }
  return false
}

function isVisuallyHiddenClass(element: Element): boolean {
  for (const cls of element.classList) {
    if (cls === 'sr-only' || cls.endsWith('-sr-only') || cls.endsWith('-hidden') || cls === 'visually-hidden') {
      return true
    }
  }
  return false
}

function textFromIdRefs(root: Document | Element, ids: string | null): string {
  if (!ids) return ''
  const doc = root.nodeType === 9 ? (root as Document) : root.ownerDocument
  return ids
    .trim()
    .split(/\s+/)
    .map(id => doc?.getElementById(id)?.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ')
}

/** Extract visible text presented on screen, excluding screen-reader-only and hidden nodes. */
export function extractVisibleText(element: Element, skip?: Element): string {
  const parts: string[] = []
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      const value = node.textContent ?? ''
      if (value.trim()) parts.push(value)
      return
    }
    if (node.nodeType !== 1 || node === skip) return
    const child = node as Element
    const tag = child.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') return
    if (isElementHidden(child) || isVisuallyHiddenClass(child)) return
    for (const grand of child.childNodes) walk(grand)
  }
  walk(element)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** The text a person sees as the name of a field: its caption when it is a button, otherwise its labels without the field itself. */
function visibleLabelText(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  if (['button', 'submit', 'reset'].includes(field.type)) return field.value.trim()
  return Array.from(field.labels ?? [])
    .filter(label => !isVisuallyHiddenClass(label))
    .map(label => extractVisibleText(label, field))
    .filter(Boolean)
    .join(' ')
}

/** Extract text from subtree for accessible name calculation (keeps sr-only, skips aria-hidden). */
function extractAccessibleSubtreeText(element: Element): string {
  const parts: string[] = []
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      const value = node.textContent ?? ''
      if (value.trim()) parts.push(value)
      return
    }
    if (node.nodeType !== 1) return
    const child = node as Element
    const tag = child.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') return
    if (isElementHidden(child)) return
    if (tag === 'img') {
      const alt = child.getAttribute('alt')?.trim()
      if (alt) parts.push(alt)
      return
    }
    for (const grand of child.childNodes) walk(grand)
  }
  walk(element)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** Approximate accessible name calculation for DOM/jsdom auditing. */
export function computeAccessibleName(element: Element, root: Document | Element): string {
  const labelledBy = textFromIdRefs(root, element.getAttribute('aria-labelledby'))
  if (labelledBy) return labelledBy

  const ariaLabel = element.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel

  const tag = element.tagName.toLowerCase()
  if (tag === 'input') {
    const input = element as HTMLInputElement
    if (input.type === 'button' || input.type === 'submit' || input.type === 'reset') {
      if (input.value) return input.value.trim()
    }
    if (input.labels && input.labels.length > 0) {
      const labelText = Array.from(input.labels)
        .map(label => extractAccessibleSubtreeText(label))
        .filter(Boolean)
        .join(' ')
      if (labelText) return labelText
    }
  } else if (tag === 'select' || tag === 'textarea') {
    const control = element as HTMLSelectElement | HTMLTextAreaElement
    if (control.labels && control.labels.length > 0) {
      const labelText = Array.from(control.labels)
        .map(label => extractAccessibleSubtreeText(label))
        .filter(Boolean)
        .join(' ')
      if (labelText) return labelText
    }
  }

  // Fallback for controls inside a <label> or linked by id when jsdom labels is empty.
  if (tag === 'input' || tag === 'select' || tag === 'textarea') {
    const id = element.getAttribute('id')
    const doc = root.nodeType === 9 ? (root as Document) : root.ownerDocument
    if (id && doc) {
      const label = doc.querySelector(`label[for="${CSS.escape(id)}"]`)
      if (label) {
        const text = extractAccessibleSubtreeText(label)
        if (text) return text
      }
    }
    const wrappingLabel = element.closest('label')
    if (wrappingLabel) {
      const text = extractAccessibleSubtreeText(wrappingLabel)
      if (text) return text
    }
  }

  const subtree = extractAccessibleSubtreeText(element)
  if (subtree) return subtree

  const title = element.getAttribute('title')?.trim()
  return title ?? ''
}

function implicitLandmarkRole(element: Element, root: Document | Element): string | null {
  const explicit = element.getAttribute('role')?.trim().toLowerCase()
  if (explicit === 'none' || explicit === 'presentation') return null
  if (
    explicit === 'main' ||
    explicit === 'navigation' ||
    explicit === 'banner' ||
    explicit === 'contentinfo' ||
    explicit === 'complementary' ||
    explicit === 'search' ||
    explicit === 'region'
  ) {
    return explicit
  }

  const tag = element.tagName.toLowerCase()
  if (tag === 'main') return 'main'
  if (tag === 'nav') return 'navigation'
  if (tag === 'aside') return 'complementary'
  if (tag === 'search') return 'search'
  if (tag === 'header' && !element.closest(sectioningAncestors)) return 'banner'
  if (tag === 'footer' && !element.closest(sectioningAncestors)) return 'contentinfo'
  if (tag === 'section') {
    const name = computeLandmarkLabel(element, root)
    if (name) return 'region'
  }
  return null
}

function computeLandmarkLabel(element: Element, root: Document | Element): string {
  const labelledBy = textFromIdRefs(root, element.getAttribute('aria-labelledby'))
  if (labelledBy) return labelledBy
  return element.getAttribute('aria-label')?.trim() ?? ''
}

/** Item 663: Audit heading hierarchy and landmark regions on a page or example screen. */
export function auditHeadingsAndRegions(
  root: Document | Element,
  options: HeadingRegionAuditOptions = {},
): HeadingRegionAuditResult {
  const requireMain = options.requireMain ?? true
  const requireH1 = options.requireH1 ?? true
  const issues: HeadingRegionIssue[] = []
  const headings: HeadingInfo[] = []
  const landmarks: LandmarkInfo[] = []

  const headingNodes = root.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')
  let h1Count = 0
  let previousLevel = 0

  for (const node of headingNodes) {
    if (hasHiddenAncestor(node, root)) continue
    const tag = node.tagName.toLowerCase()
    const level = tag.startsWith('h') && tag.length === 2
      ? Number(tag[1])
      : Number(node.getAttribute('aria-level') ?? 2)
    if (!Number.isInteger(level) || level < 1 || level > 6) continue
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
    headings.push({ level, text, tag })

    if (!text) {
      issues.push({ kind: 'empty-heading', detail: `Empty <${tag}> heading has no accessible text.`, selector: tag })
    }
    if (level === 1) h1Count++
    if (previousLevel > 0 && level > previousLevel + 1) {
      issues.push({
        kind: 'skipped-heading-level',
        detail: `Heading level jumped from h${previousLevel} to h${level} ("${text}").`,
        selector: tag,
      })
    }
    previousLevel = level
  }

  if (requireH1 && h1Count === 0) {
    issues.push({ kind: 'missing-h1', detail: 'Screen has no visible <h1> heading.' })
  } else if (h1Count > 1) {
    issues.push({ kind: 'multiple-h1', detail: `Screen has ${h1Count} visible <h1> headings; expected one.` })
  }

  const landmarkSelector = 'main, nav, header, footer, aside, section, search, [role="main"], [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"], [role="search"], [role="region"]'
  const landmarkNodes = root.querySelectorAll(landmarkSelector)
  const byRole = new Map<string, LandmarkInfo[]>()
  let mainCount = 0

  for (const node of landmarkNodes) {
    if (hasHiddenAncestor(node, root)) continue
    const role = implicitLandmarkRole(node, root)
    if (!role) continue
    const label = computeLandmarkLabel(node, root)
    const info: LandmarkInfo = { role, label, tag: node.tagName.toLowerCase() }
    landmarks.push(info)

    const list = byRole.get(role)
    if (list) list.push(info)
    else byRole.set(role, [info])

    if (role === 'main') {
      mainCount++
      if (node.parentElement?.closest(sectioningAncestors)) {
        issues.push({
          kind: 'nested-main',
          detail: '<main> landmark must not be nested inside article, aside, nav, section, or another main.',
          selector: info.tag,
        })
      }
    }
  }

  if (requireMain && mainCount === 0) {
    issues.push({ kind: 'missing-main', detail: 'Screen has no visible <main> landmark.' })
  } else if (mainCount > 1) {
    issues.push({ kind: 'multiple-main', detail: `Screen has ${mainCount} visible <main> landmarks; expected one.` })
  }

  for (const [role, group] of byRole) {
    if (group.length < 2) continue
    const seenLabels = new Set<string>()
    for (const item of group) {
      const key = item.label.toLowerCase()
      if (!key) {
        issues.push({
          kind: 'duplicate-unlabeled-landmark',
          detail: `Multiple "${role}" landmarks exist (${group.length}); each needs an accessible name.`,
          selector: item.tag,
        })
      } else if (seenLabels.has(key)) {
        issues.push({
          kind: 'duplicate-unlabeled-landmark',
          detail: `Duplicate "${role}" landmark label "${item.label}"; sibling landmarks of the same role need unique names.`,
          selector: item.tag,
        })
      } else {
        seenLabels.add(key)
      }
    }
  }

  return { ok: issues.length === 0, headings, landmarks, issues }
}

/** Item 656: Audit visible interactive controls to ensure visible text is part of the spoken name. */
export function auditLabelInName(root: Document | Element): LabelInNameAuditResult {
  const controls = root.querySelectorAll(interactiveSelector)
  const violations: LabelInNameViolation[] = []
  let checked = 0

  for (const control of controls) {
    if (hasHiddenAncestor(control, root)) continue
    const tag = control.tagName.toLowerCase()
    // A combobox button shows its value, like a native select. Its name is the label next to it.
    const field = tag === 'input' || tag === 'select' || tag === 'textarea' || control.getAttribute('role') === 'combobox'
    const visibleText = field
      ? visibleLabelText(control as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)
      : extractVisibleText(control)
    if (!visibleText) continue

    const accessibleName = computeAccessibleName(control, root)
    const result = checkLabelInName(visibleText, accessibleName)
    if (!result.visible) continue
    checked++

    if (!result.matches) {
      violations.push({
        tag,
        role: control.getAttribute('role') ?? tag,
        visibleText,
        accessibleName,
        normalizedVisible: result.visible,
        normalizedName: result.name,
      })
    }
  }

  return { ok: violations.length === 0, checked, violations }
}
