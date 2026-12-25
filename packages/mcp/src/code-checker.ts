import type { FrameworkId } from './catalog-types.js'
import type { FrameworkPropsInfo, PropInfo, PropsManifest } from './props-types.js'

export type IssueSeverity = 'error' | 'warning'

export interface CodeIssue {
  rule: string
  severity: IssueSeverity
  line: number
  column: number
  component?: string
  message: string
  suggestion?: string
}

export interface CodeCheckResult {
  ok: boolean
  framework: FrameworkId
  detectedComponents: string[]
  issueCount: number
  errorCount: number
  warningCount: number
  issues: CodeIssue[]
}

interface ParsedAttr {
  rawName: string
  name: string
  value?: string
  isLiteral: boolean
  isDynamic: boolean
  isEvent: boolean
  isDirective: boolean
  index: number
}

interface ParsedTag {
  tagName: string
  start: number
  end: number
  openEnd: number
  selfClosing: boolean
  attrs: ParsedAttr[]
  innerContent: string
}

interface ComponentLookupEntry {
  slug: string
  name: string
  info: FrameworkPropsInfo
  propMap: Map<string, PropInfo>
  eventSet: Set<string>
  slotSet: Set<string>
}

const CONTENT_NAMED_SLUGS = new Set(['button', 'link', 'toggle-button', 'floating-action'])
const CHILD_LABELLED_FIELD_SLUGS = new Set(['checkbox', 'radio', 'switch'])
const PROP_LABELLED_FIELD_SLUGS = new Set([
  'input', 'number-input', 'select', 'slider', 'textarea', 'date-input', 'date-picker',
  'calendar', 'autocomplete', 'multi-autocomplete', 'money-field', 'phone-field',
  'masked-input', 'search-input', 'color-picker', 'tree-select', 'input-otp', 'signature-pad',
])
const DIALOG_HEADINGS = new Map<string, { slug: string; partName: string; className: string }>([
  ['modal', { slug: 'modal-header', partName: 'ModalHeader', className: 'modal-header' }],
  ['drawer', { slug: 'drawer-header', partName: 'DrawerHeader', className: 'drawer-header' }],
  ['alert-dialog', { slug: 'alert-dialog-heading', partName: 'AlertDialogHeading', className: 'alert-dialog-heading' }],
])
const INTERACTIVE_SLUGS = new Set(['button', 'link', 'toggle-button', 'floating-action', 'nav-link'])

// Standard HTML, ARIA, and framework-level attributes allowed on any component.
const GLOBAL_ALLOWED_ATTRS = new Set([
  'id', 'class', 'className', 'style', 'title', 'role', 'tabIndex', 'tabindex', 'slot',
  'hidden', 'dir', 'lang', 'draggable', 'inert', 'key', 'ref', 'children', 'mix', 'setup',
  'is', 'part', 'name', 'form', 'popovertarget', 'popoverTarget', 'popovertargetaction', 'popoverTargetAction',
  'autofocus', 'autoFocus', 'contenteditable', 'contentEditable', 'spellcheck', 'spellCheck',
  'data-testid', 'data-dialog-close',
])

const COMMON_PROP_ALIASES: Record<string, string> = {
  isDisabled: 'disabled',
  isLoading: 'loading',
  isRequired: 'required',
  isReadOnly: 'readOnly',
  isInvalid: 'errorMessage',
  isOpen: 'open',
  isSelected: 'selected',
  isIconOnly: 'iconOnly',
  isClearable: 'clearable',
  isDismissable: 'dismissable',
  fullWidth: 'fullWidth',
  onChange: 'onValueChange',
  onPress: 'onClick',
}

function lineColumnAt(source: string, index: number): { line: number; column: number } {
  const safe = Math.max(0, Math.min(index, source.length))
  let line = 1
  let lastNewline = -1
  for (let i = 0; i < safe; i++) {
    if (source[i] === '\n') {
      line++
      lastNewline = i
    }
  }
  return { line, column: safe - lastNewline }
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  const curr = new Array<number>(b.length + 1)
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost)
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!
  }
  return prev[b.length]!
}

function suggestClosest(target: string, candidates: Iterable<string>): string | undefined {
  const alias = COMMON_PROP_ALIASES[target]
  const list = [...candidates]
  if (alias && list.includes(alias)) return alias
  const lower = target.toLowerCase()
  let best: string | undefined
  let bestDist = Infinity
  for (const candidate of list) {
    const dist = levenshtein(lower, candidate.toLowerCase())
    if (dist < bestDist) {
      bestDist = dist
      best = candidate
    }
  }
  return best && bestDist <= Math.max(2, Math.floor(target.length / 2)) ? best : undefined
}

function toCamelCase(input: string): string {
  return input.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
}

function toKebabCase(input: string): string {
  return input.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

/** Build tag-name and attribute-selector lookup tables from the props manifest for one framework. */
function buildLookup(framework: FrameworkId, manifest?: PropsManifest) {
  const byTag = new Map<string, ComponentLookupEntry>()
  const byAttrSelector = new Map<string, ComponentLookupEntry>()
  const bySlug = new Map<string, ComponentLookupEntry>()

  if (!manifest) return { byTag, byAttrSelector, bySlug }

  for (const comp of manifest.components) {
    const info = comp.frameworks[framework]
    if (!info) continue
    const propMap = new Map<string, PropInfo>()
    for (const prop of info.props) propMap.set(prop.name, prop)
    const entry: ComponentLookupEntry = {
      slug: comp.slug,
      name: comp.name,
      info,
      propMap,
      eventSet: new Set(info.events ?? []),
      slotSet: new Set(info.slots ?? []),
    }
    bySlug.set(comp.slug, entry)

    if (framework === 'web' || framework === 'angular') {
      const rawSelector = info.tagName
      if (rawSelector) {
        for (const part of rawSelector.split(',').map(s => s.trim())) {
          const attrMatch = /^([a-z0-9-]+)?\[([a-z0-9-]+)\]$/i.exec(part)
          if (attrMatch) {
            byAttrSelector.set(attrMatch[2]!.toLowerCase(), entry)
          } else {
            byTag.set(part.toLowerCase(), entry)
          }
        }
      }
      byTag.set(info.exportName, entry)
    } else {
      byTag.set(info.exportName, entry)
      if (framework === 'vue') {
        byTag.set(toKebabCase(info.exportName), entry)
      }
    }
  }

  return { byTag, byAttrSelector, bySlug }
}

/** Parse attributes inside an opening tag string (after `<TagName`). */
function parseAttributes(attrText: string, baseOffset: number, framework: FrameworkId): ParsedAttr[] {
  const attrs: ParsedAttr[] = []
  let i = 0
  while (i < attrText.length) {
    while (i < attrText.length && /\s/.test(attrText[i]!)) i++
    if (i >= attrText.length) break

    // Spread `{...props}` or Svelte shorthand `{value}`
    if (attrText[i] === '{') {
      const start = i
      let depth = 0
      while (i < attrText.length) {
        if (attrText[i] === '{') depth++
        else if (attrText[i] === '}') {
          depth--
          if (depth === 0) { i++; break }
        }
        i++
      }
      const inside = attrText.slice(start + 1, i - 1).trim()
      if (inside.startsWith('...')) {
        attrs.push({
          rawName: '...',
          name: '...',
          isLiteral: false,
          isDynamic: true,
          isEvent: false,
          isDirective: true,
          index: baseOffset + start,
        })
      } else if (framework === 'svelte' && /^[A-Za-z_$][\w$]*$/.test(inside)) {
        attrs.push({
          rawName: inside,
          name: inside,
          value: inside,
          isLiteral: false,
          isDynamic: true,
          isEvent: /^on[A-Za-z]/.test(inside),
          isDirective: false,
          index: baseOffset + start,
        })
      }
      continue
    }

    const nameStart = i
    while (i < attrText.length && !/[\s=/>]/.test(attrText[i]!)) i++
    const rawName = attrText.slice(nameStart, i)
    if (!rawName) { i++; continue }

    while (i < attrText.length && /\s/.test(attrText[i]!)) i++
    let value: string | undefined
    let isLiteral = false
    let isDynamic = false

    if (attrText[i] === '=') {
      i++
      while (i < attrText.length && /\s/.test(attrText[i]!)) i++
      const ch = attrText[i]
      if (ch === '"' || ch === "'") {
        const quote = ch
        i++
        const valStart = i
        while (i < attrText.length && attrText[i] !== quote) {
          if (attrText[i] === '\\') i++
          i++
        }
        value = attrText.slice(valStart, i)
        i++
        isLiteral = true
      } else if (ch === '{') {
        let depth = 0
        const valStart = i + 1
        while (i < attrText.length) {
          const c = attrText[i]
          if (c === "'" || c === '"' || c === '`') {
            const q = c
            i++
            while (i < attrText.length && attrText[i] !== q) {
              if (attrText[i] === '\\') i++
              i++
            }
            i++
            continue
          }
          if (c === '{') depth++
          else if (c === '}') {
            depth--
            if (depth === 0) {
              value = attrText.slice(valStart, i).trim()
              i++
              break
            }
          }
          i++
        }
        // Treat `variant={'primary'}` or `variant={"primary"}` as literal too
        const strLit = value ? /^(['"])([^'"]*)\1$/.exec(value) : null
        if (strLit) {
          value = strLit[2]
          isLiteral = true
        } else {
          isDynamic = true
        }
      } else {
        const valStart = i
        while (i < attrText.length && !/[\s/>]/.test(attrText[i]!)) i++
        value = attrText.slice(valStart, i)
        isLiteral = true
      }
    }

    attrs.push(normalizeAttr(rawName, value, isLiteral, isDynamic, baseOffset + nameStart, framework))
  }
  return attrs
}

function normalizeAttr(
  rawName: string,
  value: string | undefined,
  isLiteral: boolean,
  isDynamic: boolean,
  index: number,
  framework: FrameworkId,
): ParsedAttr {
  let name = rawName
  let isEvent = false
  let isDirective = false

  if (framework === 'vue') {
    if (rawName.startsWith('v-model:')) {
      name = rawName.slice('v-model:'.length)
      isDynamic = true
    } else if (rawName === 'v-model') {
      name = 'modelValue'
      isDynamic = true
    } else if (rawName.startsWith('@') || rawName.startsWith('v-on:')) {
      name = rawName.startsWith('@') ? rawName.slice(1) : rawName.slice('v-on:'.length)
      isEvent = true
    } else if (rawName.startsWith(':') || rawName.startsWith('v-bind:')) {
      name = rawName.startsWith(':') ? rawName.slice(1) : rawName.slice('v-bind:'.length)
      isDynamic = true
      // Static string inside `:variant="'primary'"`
      const strLit = value ? /^(['"])([^'"]*)\1$/.exec(value.trim()) : null
      if (strLit) { value = strLit[2]; isLiteral = true } else { isLiteral = false }
    } else if (rawName.startsWith('v-') || rawName.startsWith('#')) {
      isDirective = true
    }
  } else if (framework === 'svelte') {
    if (rawName.startsWith('bind:')) {
      name = rawName.slice('bind:'.length)
      isDynamic = true
    } else if (rawName.startsWith('on:')) {
      name = rawName.slice('on:'.length)
      isEvent = true
    } else if (/^(?:use|transition|in|out|animate|class|style):/.test(rawName)) {
      isDirective = true
    } else if (/^on[A-Za-z]/.test(rawName)) {
      isEvent = true
    }
  } else if (framework === 'angular') {
    if (rawName.startsWith('[(') && rawName.endsWith(')]')) {
      name = rawName.slice(2, -2)
      isDynamic = true
    } else if (rawName.startsWith('[') && rawName.endsWith(']')) {
      name = rawName.slice(1, -1)
      if (name.startsWith('attr.') || name.startsWith('class.') || name.startsWith('style.')) {
        isDirective = true
      } else {
        isDynamic = true
        const strLit = value ? /^(['"])([^'"]*)\1$/.exec(value.trim()) : null
        if (strLit) { value = strLit[2]; isLiteral = true } else { isLiteral = false }
      }
    } else if (rawName.startsWith('(') && rawName.endsWith(')')) {
      name = rawName.slice(1, -1)
      isEvent = true
    } else if (rawName.startsWith('*') || rawName.startsWith('#')) {
      isDirective = true
    }
  } else if (framework === 'react' || framework === 'remix' || framework === 'solid') {
    if (/^on:?[A-Za-z]/.test(rawName)) isEvent = true
  }

  return { rawName, name, value, isLiteral, isDynamic, isEvent, isDirective, index }
}

/** Extract markup region(s) from Vue SFC, Angular `@Component({ template })`, or full TSX/Svelte/HTML code. */
function extractMarkupRegions(code: string, framework: FrameworkId): { text: string; offset: number }[] {
  if (framework === 'vue') {
    const match = /<template\b[^>]*>([\s\S]*)<\/template>/.exec(code)
    if (match) {
      const innerOffset = match.index + match[0].indexOf('>') + 1
      return [{ text: match[1]!, offset: innerOffset }]
    }
  }
  if (framework === 'angular') {
    const regions: { text: string; offset: number }[] = []
    for (const match of code.matchAll(/\btemplate\s*:\s*`([\s\S]*?)`/g)) {
      const innerOffset = match.index + match[0].indexOf('`') + 1
      regions.push({ text: match[1]!, offset: innerOffset })
    }
    if (regions.length > 0) return regions
  }
  return [{ text: code, offset: 0 }]
}

/** Lightweight balanced tag scanner that skips comments, script/style blocks, and quoted strings. */
function parseTags(text: string, baseOffset: number, framework: FrameworkId): ParsedTag[] {
  const tags: ParsedTag[] = []
  const stack: { tag: ParsedTag; lower: string }[] = []
  let i = 0

  while (i < text.length) {
    // HTML comment `<!-- ... -->`
    if (text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4)
      i = end === -1 ? text.length : end + 3
      continue
    }

    // Skip `<script>...</script>` and `<style>...</style>` blocks in HTML/Svelte
    if (text[i] === '<' && /^<(?:script|style)\b/i.test(text.slice(i))) {
      const tag = /^<(script|style)\b/i.exec(text.slice(i))![1]!.toLowerCase()
      const close = new RegExp(`</${tag}\\s*>`, 'i').exec(text.slice(i))
      i = close ? i + close.index + close[0].length : text.length
      continue
    }

    // Closing tag `</TagName>`
    if (text[i] === '<' && text[i + 1] === '/') {
      const closeMatch = /^<\/([A-Za-z][A-Za-z0-9._-]*)\s*>/.exec(text.slice(i))
      if (closeMatch) {
        const lower = closeMatch[1]!.toLowerCase()
        for (let s = stack.length - 1; s >= 0; s--) {
          if (stack[s]!.lower === lower) {
            const popped = stack[s]!.tag
            popped.end = baseOffset + i + closeMatch[0].length
            popped.innerContent = text.slice(popped.openEnd - baseOffset, i)
            stack.splice(s, 1)
            break
          }
        }
        i += closeMatch[0].length
        continue
      }
    }

    // Opening tag `<TagName ...>`
    if (text[i] === '<' && /[A-Za-z]/.test(text[i + 1] ?? '')) {
      // Avoid TypeScript generic type arguments like `useState<string>(` or `ref<HTMLDivElement | null>(`
      const prevChar = text.slice(0, i).trimEnd().slice(-1)
      if (/[A-Za-z0-9_$)\]]/.test(prevChar) && !/\b(?:return|case|yield|await|of|in)$/.test(text.slice(Math.max(0, i - 16), i).trimEnd())) {
        i++
        continue
      }

      const nameMatch = /^<([A-Za-z][A-Za-z0-9._-]*)/.exec(text.slice(i))
      if (!nameMatch) { i++; continue }
      const tagName = nameMatch[1]!
      let j = i + nameMatch[0].length

      // Ensure tag name ends at whitespace, `>`, or `/`
      if (j < text.length && !/[\s/>]/.test(text[j]!)) {
        i++
        continue
      }

      let braceDepth = 0
      let closed = false
      let selfClosing = false
      while (j < text.length) {
        const c = text[j]
        if (c === "'" || c === '"' || c === '`') {
          const q = c
          j++
          while (j < text.length && text[j] !== q) {
            if (text[j] === '\\') j++
            j++
          }
          j++
          continue
        }
        if (c === '{') { braceDepth++; j++; continue }
        if (c === '}') { braceDepth = Math.max(0, braceDepth - 1); j++; continue }
        if (braceDepth === 0 && c === '/' && text[j + 1] === '>') {
          selfClosing = true
          j += 2
          closed = true
          break
        }
        if (braceDepth === 0 && c === '>') {
          j++
          closed = true
          break
        }
        j++
      }

      if (!closed) { i++; continue }

      const attrSliceEnd = selfClosing ? j - 2 : j - 1
      const attrText = text.slice(i + nameMatch[0].length, attrSliceEnd)
      const attrs = parseAttributes(attrText, baseOffset + i + nameMatch[0].length, framework)
      const tag: ParsedTag = {
        tagName,
        start: baseOffset + i,
        end: baseOffset + j,
        openEnd: baseOffset + j,
        selfClosing,
        attrs,
        innerContent: '',
      }
      tags.push(tag)
      if (!selfClosing) {
        stack.push({ tag, lower: tagName.toLowerCase() })
      }
      i = j
      continue
    }

    i++
  }

  return tags
}

function findAttr(tag: ParsedTag, ...names: string[]): ParsedAttr | undefined {
  const lowerNames = new Set(names.map(n => n.toLowerCase()))
  return tag.attrs.find(a => lowerNames.has(a.name.toLowerCase()) || lowerNames.has(a.rawName.toLowerCase()))
}

function hasSpreadAttr(tag: ParsedTag): boolean {
  return tag.attrs.some(a => a.rawName === '...' || a.rawName === 'v-bind')
}

function hasExplicitAccessibleName(tag: ParsedTag): boolean {
  for (const name of ['aria-label', 'aria-labelledby', 'ariaLabel', 'ariaLabelledby']) {
    const attr = findAttr(tag, name)
    if (attr && (attr.isDynamic || (attr.value && attr.value.trim().length > 0))) return true
  }
  return false
}

function hasVisibleInnerText(inner: string): boolean {
  // Strip <svg>...</svg>, <Icon .../>, HTML comments, and tags to check for real visible text or dynamic expressions
  const withoutIcons = inner
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
    .replace(/<[A-Z]\w*Icon\b[^>]*\/?>(?:<\/[A-Z]\w*Icon>)?/g, '')
    .replace(/<[^>]+>/g, ' ')
    .trim()
  if (withoutIcons.length === 0) return false
  // Single icon glyph / emoji-only or pure punctuation is still fine if letters/digits or interpolation exist
  if (/\{\{[\s\S]+\}\}|\{[\s\S]+\}/.test(withoutIcons)) return true
  return /[A-Za-z0-9\u0400-\u04FF]/.test(withoutIcons)
}

function isInsideTag(child: ParsedTag, parent: ParsedTag): boolean {
  return parent !== child && parent.start < child.start && child.end <= parent.end
}

/** Check a snippet of application code against umstack component rules and the props manifest. */
export function checkCode(code: string, framework: FrameworkId, manifest?: PropsManifest): CodeCheckResult {
  const issues: CodeIssue[] = []
  const lookup = buildLookup(framework, manifest)
  const detected = new Set<string>()

  const push = (index: number, issue: Omit<CodeIssue, 'line' | 'column'>) => {
    const { line, column } = lineColumnAt(code, index)
    issues.push({ ...issue, line, column })
  }

  // 1. Framework import & runtime boundary rules
  if (framework === 'remix') {
    for (const m of code.matchAll(/(?:from|import)\s+['"](react(?:-dom)?(?:\/[^'"]*)?)['"]/g)) {
      push(m.index, {
        rule: 'no-react-in-remix',
        severity: 'error',
        message: `Do not import "${m[1]}" in @umstack/remix code. Remix 3 uses @remix-run/component, not React.`,
        suggestion: 'Import Handle, on, ref from "@remix-run/component" and manage state via closure variables + handle.update().',
      })
    }
    for (const m of code.matchAll(/(?:from|import)\s+['"]remix['"]/g)) {
      push(m.index, {
        rule: 'no-react-in-remix',
        severity: 'error',
        message: 'Do not import from the "remix" meta-package.',
        suggestion: 'Import individual packages such as "@remix-run/component".',
      })
    }
  }

  if (framework === 'solid') {
    for (const m of code.matchAll(/(?:from|import)\s+['"]solid-js\/web['"]/g)) {
      push(m.index, {
        rule: 'no-solid1-in-solid',
        severity: 'error',
        message: 'Solid 2 uses "@solidjs/web", not Solid 1\'s "solid-js/web".',
        suggestion: 'Replace "solid-js/web" with "@solidjs/web".',
      })
    }
    for (const m of code.matchAll(/\bsplitProps\s*\(/g)) {
      push(m.index, {
        rule: 'no-solid1-in-solid',
        severity: 'error',
        message: 'Solid 2 replaces splitProps() with omit() from "solid-js".',
        suggestion: 'Use omit(props, ...keys) from "solid-js".',
      })
    }
  }

  // 2. Internal monorepo / dist import paths
  for (const m of code.matchAll(/(?:from|import)\s+['"]((?:packages\/|@umstack\/[^'"]+\/dist\/)[^'"]*)['"]/g)) {
    push(m.index, {
      rule: 'no-internal-imports',
      severity: 'error',
      message: `Avoid internal path "${m[1]}". Use a public @umstack/* package export instead.`,
      suggestion: `Import from "@umstack/${framework}" or "@umstack/core/css".`,
    })
  }

  // 3. Direct hardcoded colors in inline styles
  for (const m of code.matchAll(/style\s*=\s*(?:\{\{([\s\S]*?)\}\}|["']([^"']*)["'])/g)) {
    const body = m[1] ?? m[2] ?? ''
    const colorMatch = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(/.exec(body)
    if (colorMatch) {
      push(m.index + colorMatch.index, {
        rule: 'no-direct-color',
        severity: 'warning',
        message: `Hardcoded color "${colorMatch[0]}" in inline style bypasses theme tokens and dark mode.`,
        suggestion: 'Use semantic --um-* CSS custom properties (such as var(--um-primary), var(--um-foreground), var(--um-danger)).',
      })
    }
  }

  // 4. Parse tags across markup regions
  const allTags: { tag: ParsedTag; entry?: ComponentLookupEntry }[] = []
  for (const region of extractMarkupRegions(code, framework)) {
    for (const tag of parseTags(region.text, region.offset, framework)) {
      let entry = lookup.byTag.get(tag.tagName) ?? lookup.byTag.get(tag.tagName.toLowerCase())
      if (!entry && (framework === 'angular' || framework === 'web')) {
        for (const attr of tag.attrs) {
          const found = lookup.byAttrSelector.get(attr.name.toLowerCase())
          if (found) { entry = found; break }
        }
      }
      if (entry) detected.add(entry.slug)
      allTags.push({ tag, entry })
    }
  }

  // 5. Domain-specific checks (MoneyField + parseFloat, Phone via MaskedInput)
  if (detected.has('money-field') || /\bMoneyField\b|um-money-field/.test(code)) {
    for (const m of code.matchAll(/\bparseFloat\s*\(/g)) {
      push(m.index, {
        rule: 'money-no-parsefloat',
        severity: 'error',
        component: 'MoneyField',
        message: 'Do not use parseFloat() on MoneyField decimal strings; binary floating-point introduces rounding errors.',
        suggestion: 'Store the exact decimal string or convert to integer minor units with toMinorUnits() from "@umstack/core".',
      })
    }
  }

  // 6. Per-tag component rules
  const formTags = allTags.filter(({ tag, entry }) =>
    tag.tagName.toLowerCase() === 'form' || entry?.slug === 'form',
  )

  for (const { tag, entry } of allTags) {
    if (!entry) continue
    const slug = entry.slug
    const component = entry.name

    // 6a. Phone number in MaskedInput
    if (slug === 'masked-input') {
      const labelVal = `${findAttr(tag, 'label')?.value ?? ''} ${findAttr(tag, 'placeholder')?.value ?? ''} ${findAttr(tag, 'mask')?.value ?? ''}`
      if (/\b(?:phone|tel|mobile|телефон)\b|\+380|\+\d{1,3}\s*\(/i.test(labelVal)) {
        push(tag.start, {
          rule: 'phone-no-masked-input',
          severity: 'warning',
          component,
          message: 'Use PhoneField instead of MaskedInput for phone numbers.',
          suggestion: 'PhoneField handles country codes, formatting, and submits a normalized "+..." value.',
        })
      }
    }

    // 6b. Manifest-driven prop validation (unknown prop, enum values, Remix setup-vs-render)
    if (manifest && entry.info.props.length > 0) {
      for (const attr of tag.attrs) {
        if (attr.isDirective || attr.rawName === '...') continue
        if (attr.name.startsWith('aria-') || attr.name.startsWith('data-')) continue
        if (GLOBAL_ALLOWED_ATTRS.has(attr.name)) continue
        // Skip attribute selector itself (e.g. `um-timeline` on `<ol um-timeline>`)
        if (lookup.byAttrSelector.has(attr.name.toLowerCase())) continue

        // Events: allow declared events or native DOM event handlers
        if (attr.isEvent) {
          if (entry.eventSet.has(attr.name) || entry.eventSet.has(toCamelCase(attr.name))) continue
          if (/^(?:on)?(?:click|input|change|focus|blur|keydown|keyup|pointer|mouse|submit|reset|scroll|touch)/i.test(attr.name)) continue
        }

        // Look up exact prop name, camelCase (Vue/Angular kebab attributes), or kebab-case (Web)
        const prop = entry.propMap.get(attr.name)
          ?? (framework === 'vue' || framework === 'angular' ? entry.propMap.get(toCamelCase(attr.name)) : undefined)
          ?? (framework === 'web' ? entry.propMap.get(toKebabCase(attr.name)) : undefined)

        if (!prop) {
          // Allow named slots passed as props in Svelte
          if (entry.slotSet.has(attr.name)) continue
          // Allow Vue `modelValue` -> `v-model` and `update:*` events
          if (framework === 'vue' && entry.eventSet.has(attr.name)) continue
          // Allow Angular outputs bound as `(event)` already handled, or native DOM properties
          if (framework === 'angular' && attr.isEvent && entry.eventSet.has(attr.name)) continue

          const validNames = [...entry.propMap.keys(), ...entry.eventSet, ...entry.slotSet]
          const closest = suggestClosest(attr.name, validNames)
          push(attr.index, {
            rule: 'unknown-prop',
            severity: 'error',
            component,
            message: `Unknown prop "${attr.name}" on ${component} (${framework}).`,
            suggestion: closest ? `Did you mean "${closest}"?` : `Check ${component} props in @umstack/${framework}.`,
          })
          continue
        }

        // Remix setup-only prop passed directly at top level instead of `setup={{ ... }}`
        if (framework === 'remix' && prop.stage === 'setup') {
          push(attr.index, {
            rule: 'remix-setup-prop',
            severity: 'error',
            component,
            message: `"${prop.name}" is a setup-only prop on Remix ${component} and must be passed inside setup={{ ${prop.name}: ... }}.`,
            suggestion: `Move ${prop.name} into the setup object: <${component} setup={{ ${prop.name}: ${attr.isLiteral ? `'${attr.value ?? ''}'` : attr.value ?? '...'} }}>`,
          })
        }

        // Enum / string-literal union validation
        if (attr.isLiteral && attr.value !== undefined && prop.values && prop.values.length > 0) {
          if (!prop.values.includes(attr.value)) {
            let suggestion = `Allowed values: ${prop.values.map(v => `"${v}"`).join(', ')}.`
            // Check if the value belongs to a sibling enum prop (e.g. `variant="primary"` -> `color="primary"`)
            for (const sibling of entry.info.props) {
              if (sibling.name !== prop.name && sibling.values?.includes(attr.value)) {
                suggestion = `Did you mean ${sibling.name}="${attr.value}"? Valid ${prop.name} values: ${prop.values.join(', ')}.`
                break
              }
            }
            push(attr.index, {
              rule: 'invalid-prop-value',
              severity: 'error',
              component,
              message: `Invalid value "${attr.value}" for prop "${prop.name}" on ${component}.`,
              suggestion,
            })
          }
        }
      }
    }

    // 6c. Accessible name on icon-only buttons / links
    if (CONTENT_NAMED_SLUGS.has(slug) && !hasSpreadAttr(tag) && !hasExplicitAccessibleName(tag)) {
      const hasIconOnly = Boolean(findAttr(tag, 'iconOnly', 'icon-only'))
      const hasText = hasVisibleInnerText(tag.innerContent)
      const isFloatingWithoutLabel = slug === 'floating-action' && !findAttr(tag, 'label')
      if ((hasIconOnly && !hasText) || (!tag.selfClosing && !hasText && tag.innerContent.trim().length > 0) || isFloatingWithoutLabel) {
        push(tag.start, {
          rule: 'button-accessible-name',
          severity: 'error',
          component,
          message: `This ${component} has no accessible name, so screen readers announce only its role.`,
          suggestion: 'Add aria-label="..." (or visible text inside the control). A Tooltip describes a control but does not name it.',
        })
      }
    }

    // 6d. Accessible name on form fields
    if ((PROP_LABELLED_FIELD_SLUGS.has(slug) || CHILD_LABELLED_FIELD_SLUGS.has(slug)) && !hasSpreadAttr(tag) && !hasExplicitAccessibleName(tag)) {
      const hasId = Boolean(findAttr(tag, 'id'))
      const insideNativeLabel = allTags.some(parent => parent.tag.tagName.toLowerCase() === 'label' && isInsideTag(tag, parent.tag))
      if (!hasId && !insideNativeLabel) {
        if (CHILD_LABELLED_FIELD_SLUGS.has(slug)) {
          const hasLabelAttr = Boolean(findAttr(tag, 'label'))
          if (!hasLabelAttr && !hasVisibleInnerText(tag.innerContent)) {
            push(tag.start, {
              rule: 'field-accessible-name',
              severity: 'error',
              component,
              message: `This ${component} has no accessible label.`,
              suggestion: 'Add label text between its tags or pass aria-label.',
            })
          }
        } else {
          const labelAttr = findAttr(tag, 'label')
          const placeholderAttr = findAttr(tag, 'placeholder')
          const typeAttr = findAttr(tag, 'type')
          const isHidden = typeAttr?.isLiteral && typeAttr.value === 'hidden'
          const hasLabel = Boolean(labelAttr && (labelAttr.isDynamic || (labelAttr.value && labelAttr.value.trim().length > 0)))
          const hasPlaceholder = Boolean(placeholderAttr && (placeholderAttr.isDynamic || (placeholderAttr.value && placeholderAttr.value.trim().length > 0)))
          if (!isHidden && !hasLabel && !hasPlaceholder) {
            push(tag.start, {
              rule: 'field-accessible-name',
              severity: 'error',
              component,
              message: `This ${component} has no label, so screen-reader users cannot tell what it is for.`,
              suggestion: 'Add a label prop (preferred) or aria-label.',
            })
          }
        }
      }
    }

    // 6e. Dialog accessible name & controlled open handler
    const dialogMeta = DIALOG_HEADINGS.get(slug)
    if (dialogMeta && !hasSpreadAttr(tag)) {
      // Accessible name
      if (!hasExplicitAccessibleName(tag) && !tag.selfClosing) {
        const inner = tag.innerContent
        const hasHeadingPart = inner.includes(dialogMeta.partName)
          || inner.includes(dialogMeta.className)
          || inner.includes(`um-${dialogMeta.slug}`)
          || inner.includes(`um-${dialogMeta.slug.replace('modal', 'mdl')}`)
        if (!hasHeadingPart) {
          const hasAlertHeaderOnly = slug === 'alert-dialog' && inner.includes('AlertDialogHeader')
          push(tag.start, {
            rule: 'dialog-accessible-name',
            severity: 'error',
            component,
            message: hasAlertHeaderOnly
              ? 'AlertDialogHeader does not name the dialog. Put the title in AlertDialogHeading, or add aria-label.'
              : `This ${component} has no accessible name. Add ${dialogMeta.partName}, aria-label, or aria-labelledby.`,
            suggestion: `Include <${dialogMeta.partName}>Title</${dialogMeta.partName}> or pass aria-label.`,
          })
        }
      }

      // Controlled open handler
      const openAttr = findAttr(tag, 'open')
      const hasOpenControl = openAttr && openAttr.isDynamic && !(openAttr.isLiteral && openAttr.value === 'false')
      const isTwoWayBound = Boolean(
        openAttr && (
          openAttr.rawName === 'v-model:open'
          || openAttr.rawName === 'bind:open'
          || openAttr.rawName === '[(open)]'
        ),
      )
      if (hasOpenControl && !isTwoWayBound) {
        const hasCloseRequestHandler = Boolean(
          findAttr(tag, 'onOpenChange', 'onBeforeClose', 'openChange', 'update:open', 'um-open-change', 'mix'),
        )
        const onCloseAttr = findAttr(tag, 'onClose', 'close')
        if (!hasCloseRequestHandler) {
          if (onCloseAttr && !(slug === 'drawer' && framework !== 'remix')) {
            push(onCloseAttr.index, {
              rule: 'dialog-open-change',
              severity: 'error',
              component,
              message: `\`${onCloseAttr.name}\` runs only after ${component} has closed, so it cannot close a controlled dialog.`,
              suggestion: 'Update open state in `onOpenChange` (or two-way bind `v-model:open` / `bind:open` / `[(open)]`).',
            })
          } else if (!onCloseAttr) {
            push(tag.start, {
              rule: 'dialog-open-change',
              severity: 'error',
              component,
              message: `This controlled ${component} ignores Escape, backdrop click, and its close button because nothing handles close requests.`,
              suggestion: 'Add `onOpenChange` (or `v-model:open`, `bind:open`, `[(open)]`) to update your open state.',
            })
          }
        }
      }
    }

    // 6f. No nested interactive controls (button/link inside button/link, including native <a>/<button>)
    if (INTERACTIVE_SLUGS.has(slug)) {
      const interactiveAncestor = allTags.find(parent =>
        isInsideTag(tag, parent.tag) && (
          (parent.entry && INTERACTIVE_SLUGS.has(parent.entry.slug))
          || (!parent.entry && (parent.tag.tagName.toLowerCase() === 'button' || parent.tag.tagName.toLowerCase() === 'a'))
        ),
      )
      if (interactiveAncestor) {
        push(tag.start, {
          rule: 'no-nested-interactive',
          severity: 'error',
          component,
          message: `Do not nest ${component} inside <${interactiveAncestor.tag.tagName}>; nested interactive controls break keyboard and screen-reader behavior.`,
          suggestion: 'Place interactive actions as siblings rather than nesting one inside another.',
        })
      }

      const nativeInteractiveChild = allTags.find(child =>
        !child.entry
        && isInsideTag(child.tag, tag)
        && (child.tag.tagName.toLowerCase() === 'button' || child.tag.tagName.toLowerCase() === 'a'),
      )
      if (nativeInteractiveChild) {
        push(nativeInteractiveChild.tag.start, {
          rule: 'no-nested-interactive',
          severity: 'error',
          component,
          message: `Do not nest <${nativeInteractiveChild.tag.tagName}> inside ${component}; nested interactive controls break keyboard and screen-reader behavior.`,
          suggestion: 'Use Button\'s href prop for link buttons or place controls side by side.',
        })
      }
    }
  }

  // 7. Form submit button check: umstack Button defaults to type="button"
  for (const { tag: formTag } of formTags) {
    const expectsSubmit = Boolean(findAttr(formTag, 'onSubmit', 'submit', 'ngSubmit', 'action'))
      || /\bon\(\s*['"]submit['"]/.test(code.slice(formTag.start, formTag.openEnd))
    if (!expectsSubmit) continue

    const descendants = allTags.filter(item => isInsideTag(item.tag, formTag))
    const hasSubmitter = descendants.some(({ tag, entry }) => {
      const typeAttr = findAttr(tag, 'type')
      const setupAttr = findAttr(tag, 'setup')
      const hasRemixSubmit = Boolean(setupAttr?.value && /type\s*:\s*['"]submit['"]/.test(setupAttr.value))
      if (!entry && tag.tagName === 'button') return !typeAttr || typeAttr.value === 'submit'
      if (!entry && tag.tagName === 'input') return typeAttr?.value === 'submit' || typeAttr?.value === 'image'
      if (entry?.slug === 'button') return typeAttr?.value === 'submit' || hasRemixSubmit
      return false
    })

    if (!hasSubmitter) {
      for (const { tag, entry } of descendants) {
        if (entry?.slug !== 'button') continue
        const hasType = Boolean(findAttr(tag, 'type'))
        const hasClick = Boolean(findAttr(tag, 'onClick', 'onclick', 'click', 'href', 'mix'))
        const hasDisabled = Boolean(findAttr(tag, 'disabled'))
        const setupAttr = findAttr(tag, 'setup')
        const hasSetupType = Boolean(setupAttr?.value && /\btype\s*:/.test(setupAttr.value))
        if (!hasType && !hasSetupType && !hasClick && !hasDisabled) {
          push(tag.start, {
            rule: 'form-submit-button',
            severity: 'warning',
            component: entry.name,
            message: 'An umstack Button defaults to type="button", so it will not submit this form.',
            suggestion: framework === 'remix'
              ? 'Pass setup={{ type: "submit" }} on the submit Button.'
              : 'Add type="submit" on the submit Button, or attach a click handler if it is not a submit action.',
          })
        }
      }
    }
  }

  issues.sort((a, b) => a.line - b.line || a.column - b.column || a.rule.localeCompare(b.rule))
  const errorCount = issues.filter(i => i.severity === 'error').length
  const warningCount = issues.length - errorCount

  return {
    ok: errorCount === 0,
    framework,
    detectedComponents: [...detected].sort(),
    issueCount: issues.length,
    errorCount,
    warningCount,
    issues,
  }
}
