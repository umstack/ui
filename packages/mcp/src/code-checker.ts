import type { FrameworkId } from './catalog-types.js'
import { maskComments, parseImports, parseSetup, parseTags } from './code-parser.js'
import type { ParsedAttr, ParsedTag } from './code-parser.js'
import { closestName, createComponentLookup, plain } from './component-lookup.js'
import type { KnownComponent } from './component-lookup.js'
import type { PropInfo, PropsManifest } from './props-types.js'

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

const contentNamed = new Set(['button', 'link', 'toggle-button', 'floating-action'])
const contentLabelledFields = new Set(['checkbox', 'radio', 'switch'])
/** Fields without a built-in name. InputOTP is not here: it names itself "One-time password". */
const propLabelledFields = new Set([
  'input', 'number-input', 'select', 'slider', 'textarea', 'date-input', 'date-picker',
  'calendar', 'autocomplete', 'multi-autocomplete', 'money-field', 'phone-field',
  'masked-input', 'search-input', 'color-picker', 'tree-select', 'signature-pad',
])
const dialogHeadings = new Map([
  ['modal', { slug: 'modal-header', partName: 'ModalHeader' }],
  ['drawer', { slug: 'drawer-header', partName: 'DrawerHeader' }],
  ['alert-dialog', { slug: 'alert-dialog-heading', partName: 'AlertDialogHeading' }],
])
const interactive = new Set(['button', 'link', 'toggle-button', 'floating-action', 'nav-link'])
const nativeInteractive = new Set(['a', 'button'])
const adapters = 'web|remix|react|vue|svelte|solid|angular'

interface CheckedTag {
  tag: ParsedTag
  component?: KnownComponent
  /** A component of the application or of another library: what it renders is not known. */
  opaque: boolean
}

interface Report {
  (index: number, issue: Omit<CodeIssue, 'line' | 'column'>): void
}

function findAttr(tag: ParsedTag, ...names: string[]): ParsedAttr | undefined {
  const wanted = new Set(names.map(plain))
  return tag.attrs.find(attr => wanted.has(plain(attr.name)) || wanted.has(plain(attr.rawName)))
}

const hasSpread = (tag: ParsedTag) => tag.attrs.some(attr => attr.rawName === '...' || attr.rawName === 'v-bind')
const hasValue = (attr: ParsedAttr | undefined) => Boolean(attr && (attr.isDynamic || attr.value?.trim()))
const hasAriaName = (tag: ParsedTag) => hasValue(findAttr(tag, 'aria-label')) || hasValue(findAttr(tag, 'aria-labelledby'))
const isInside = (child: ParsedTag, parent: ParsedTag) => parent !== child && parent.start < child.start && child.end <= parent.end
const isInContent = (child: ParsedTag, parent: ParsedTag) => parent !== child && child.start >= parent.openEnd && child.end <= parent.contentEnd

/** What the content of a tag says to a screen reader: text, nothing, or something this check cannot see. */
function contentName(code: string, { tag }: CheckedTag, tags: CheckedTag[]): 'text' | 'none' | 'unknown' {
  let text = code.slice(tag.openEnd, tag.contentEnd)
  const erase = (start: number, end: number) => {
    text = text.slice(0, start - tag.openEnd) + ' '.repeat(Math.max(0, end - start)) + text.slice(end - tag.openEnd)
  }
  let unknown = false
  for (const child of tags) {
    if (!isInContent(child.tag, tag)) continue
    const { tag: inner } = child
    if (hasAriaName(inner) || hasValue(findAttr(inner, 'alt'))) return 'text'
    const isIcon = /^svg$|icon$/i.test(inner.tagName)
    if ((child.opaque || child.component) && !isIcon) unknown = true
    if (isIcon) erase(inner.start, inner.end)
    else { erase(inner.start, inner.openEnd); erase(inner.contentEnd, inner.end) }
  }
  text = text.replace(/<!--[\s\S]*?-->/g, '')
  if (/[\p{L}\p{N}{]/u.test(text)) return 'text'
  return unknown ? 'unknown' : 'none'
}

function checkImports(code: string, framework: FrameworkId, report: Report) {
  if (framework === 'remix') {
    for (const match of code.matchAll(/(?:from|import)\s+['"](react(?:-dom)?(?:\/[^'"]*)?)['"]/g)) {
      report(match.index, {
        rule: 'no-react-in-remix',
        severity: 'error',
        message: `Do not import "${match[1]}" in @umstack/remix code. Remix 3 uses @remix-run/component, not React.`,
        suggestion: 'Import Handle, on, ref from "@remix-run/component" and manage state via closure variables + handle.update().',
      })
    }
    for (const match of code.matchAll(/(?:from|import)\s+['"]remix['"]/g)) {
      report(match.index, {
        rule: 'no-react-in-remix',
        severity: 'error',
        message: 'Do not import from the "remix" meta-package.',
        suggestion: 'Import individual packages such as "@remix-run/component".',
      })
    }
  }

  if (framework === 'solid') {
    for (const match of code.matchAll(/(?:from|import)\s+['"]solid-js\/web['"]/g)) {
      report(match.index, {
        rule: 'no-solid1-in-solid',
        severity: 'error',
        message: 'Solid 2 uses "@solidjs/web", not Solid 1\'s "solid-js/web".',
        suggestion: 'Replace "solid-js/web" with "@solidjs/web".',
      })
    }
    for (const match of code.matchAll(/\bsplitProps\s*\(/g)) {
      report(match.index, {
        rule: 'no-solid1-in-solid',
        severity: 'error',
        message: 'Solid 2 replaces splitProps() with omit() from "solid-js".',
        suggestion: 'Use omit(props, ...keys) from "solid-js".',
      })
    }
  }

  // An application may have its own `packages/` folder, so only the folders of umstack count.
  for (const match of code.matchAll(new RegExp(`(?:from|import)\\s+['"]((?:(?:\\.\\.?/)*packages/(?:core|${adapters})/|@umstack/[^'"]+/(?:dist|src)/)[^'"]*)['"]`, 'g'))) {
    report(match.index, {
      rule: 'no-internal-imports',
      severity: 'error',
      message: `Avoid internal path "${match[1]}". Use a public @umstack/* package export instead.`,
      suggestion: `Import from "@umstack/${framework}" or "@umstack/core/css".`,
    })
  }

  for (const match of code.matchAll(new RegExp(`from\\s+['"]@umstack/(${adapters})(?:/[^'"]*)?['"]`, 'g'))) {
    // Custom elements work in every framework.
    if (match[1] === framework || match[1] === 'web') continue
    report(match.index, {
      rule: 'wrong-adapter',
      severity: 'error',
      message: `This imports @umstack/${match[1]}, but the code was checked as ${framework}.`,
      suggestion: `Import from "@umstack/${framework}", or check the code with framework "${match[1]}".`,
    })
  }
}

function checkColors(tags: CheckedTag[], report: Report) {
  for (const { tag } of tags) {
    for (const attr of tag.attrs) {
      if (!/^\[?style(?:$|[\].:])/.test(attr.rawName) && attr.name !== 'style') continue
      const color = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(/.exec(attr.value ?? '')
      if (!color) continue
      report(attr.valueIndex + color.index, {
        rule: 'no-direct-color',
        severity: 'warning',
        message: `Hardcoded color "${color[0]}" in inline style bypasses theme tokens and dark mode.`,
        suggestion: 'Use semantic --um-* CSS custom properties (such as var(--um-primary), var(--um-foreground), var(--um-danger)).',
      })
    }
  }
}

function checkValue({ name, info }: KnownComponent, prop: PropInfo, value: string, index: number, report: Report) {
  if (!prop.values?.length || prop.values.includes(value)) return
  // `variant="primary"` usually means `color="primary"`.
  const sibling = info.props.find(other => other.name !== prop.name && other.values?.includes(value))
  report(index, {
    rule: 'invalid-prop-value',
    severity: 'error',
    component: name,
    message: `Invalid value "${value}" for prop "${prop.name}" on ${name}.`,
    suggestion: sibling
      ? `Did you mean ${sibling.name}="${value}"? Valid ${prop.name} values: ${prop.values.join(', ')}.`
      : `Allowed values: ${prop.values.map(v => `"${v}"`).join(', ')}.`,
  })
}

/** The options inside `setup={{ … }}` of a Remix component. */
function checkSetup(component: KnownComponent, attr: ParsedAttr, report: Report) {
  for (const option of parseSetup(attr) ?? []) {
    const prop = component.props.get(option.name)
    const setupNames = component.info.props.filter(p => p.stage !== 'render').map(p => p.name)
    if (!prop) {
      const closest = closestName(option.name, setupNames)
      report(option.index, {
        rule: 'unknown-prop',
        severity: 'error',
        component: component.name,
        message: `Unknown setup option "${option.name}" on ${component.name} (remix).`,
        suggestion: closest ? `Did you mean "${closest}"?` : `Check ${component.name} props in @umstack/remix.`,
      })
    } else if (prop.stage === 'render') {
      report(option.index, {
        rule: 'remix-setup-prop',
        severity: 'error',
        component: component.name,
        message: `"${prop.name}" on Remix ${component.name} is read on every render, so setup ignores it.`,
        suggestion: `Pass it as a prop: <${component.name} ${prop.name}={…}>`,
      })
    } else if (option.literal !== undefined) checkValue(component, prop, option.literal, option.index, report)
  }
}

function checkProps(framework: FrameworkId, checked: CheckedTag, component: KnownComponent, tags: CheckedTag[], isSelector: (name: string) => boolean, report: Report) {
  const { tag } = checked
  const { name, info, props, events, slots } = component
  const unknown = (attr: ParsedAttr, message: string, suggestion: string) =>
    report(attr.index, { rule: 'unknown-prop', severity: 'error', component: name, message, suggestion })

  for (const attr of tag.attrs) {
    if (attr.isDirective || isSelector(attr.name) || attr.rawName === 'bind:this') continue
    if (framework === 'remix' && attr.name === 'setup') { checkSetup(component, attr, report); continue }

    if (framework === 'svelte' && attr.rawName.startsWith('on:')) {
      const event = attr.rawName.slice(3).replace(/\|.*$/, '')
      const callback = closestName(`on${event}`, [...props.keys(), ...events])
        ?? (component.acceptsNative(`on${event}`) ? `on${event}` : undefined)
      unknown(attr, `"${attr.rawName}" does nothing on ${name}: Svelte 5 components call callback props.`,
        callback ? `Use ${callback}={…}.` : `Check ${name} events in @umstack/svelte.`)
      continue
    }

    const loose = (names: Iterable<string>) => [...names].find(candidate => plain(candidate) === plain(attr.name))
    let prop = props.get(attr.name)
    // HTML lowercases attribute names; Vue also accepts `label-placement` for `labelPlacement`.
    if (!prop && framework === 'web') prop = props.get(attr.name.toLowerCase())
    if (!prop && framework === 'vue') prop = props.get(loose(props.keys()) ?? '')
    if (framework === 'web' && attr.rawName.startsWith('.')) {
      if (props.has(attr.rawName.slice(1)) || slots.has(attr.name)) continue
    }

    if (/^(?:v-model|bind:|\[\()/.test(attr.rawName)
      && !(framework === 'angular' ? prop && events.has(`${attr.name}Change`) : prop?.bindable)) {
      const bindable = info.props.filter(p => p.bindable || events.has(`${p.name}Change`)).map(p => p.name)
      unknown(attr, `${name} does not support two-way binding of "${attr.name}" (${framework}).`,
        bindable.length > 0 ? `It can bind: ${bindable.join(', ')}.` : `Pass the value and listen to its change event.`)
      continue
    }

    if (prop && !attr.isEvent) {
      if (prop.property) {
        unknown(attr, `"${prop.name}" on ${name} is a JavaScript property, so an HTML attribute with this name does nothing.`,
          `Set it in script: element.${prop.name} = …`)
        continue
      }
      // Setup-only options are ignored outside `setup={{ … }}`.
      if (prop.stage === 'setup') {
        const value = attr.isLiteral ? `'${attr.value ?? ''}'` : attr.value ?? 'true'
        report(attr.index, {
          rule: 'remix-setup-prop',
          severity: 'error',
          component: name,
          message: `"${prop.name}" is a setup-only prop on Remix ${name} and must be passed inside setup={{ ${prop.name}: ... }}.`,
          suggestion: `Move ${prop.name} into the setup object: <${name} setup={{ ${prop.name}: ${value} }}>`,
        })
      }
      if (attr.isLiteral && attr.value !== undefined) checkValue(component, prop, attr.value, attr.index, report)
      continue
    }

    // In Vue `@value-change` also sets a declared `onValueChange` prop.
    const isKnown = attr.isEvent && framework === 'vue'
      ? loose(events) !== undefined || [...props.keys()].some(candidate => plain(candidate) === plain(`on${attr.name}`))
      : events.has(attr.name)
    if (prop || isKnown || slots.has(attr.name) || component.acceptsNative(attr.name)) continue
    // A marker for the parent, such as `<um-copy-button actions>` inside `<um-chat-message>`.
    if (attr.value === undefined && tags.some(parent => parent.component?.slots.has(attr.name) && isInside(tag, parent.tag))) continue

    const names = attr.isEvent && (framework === 'vue' || framework === 'angular' || framework === 'web')
      ? events
      : [...[...props.values()].filter(p => !p.property).map(p => p.name), ...events, ...slots]
    const closest = closestName(attr.name, names)
    unknown(attr, `Unknown ${attr.isEvent ? 'event' : 'prop'} "${attr.name}" on ${name} (${framework}).`,
      closest ? `Did you mean "${closest}"?` : `Check ${name} props in @umstack/${framework}.`)
  }

  if (hasSpread(tag)) return
  const setup = findAttr(tag, 'setup')
  const setupNames = setup ? parseSetup(setup)?.map(option => option.name) : []
  for (const prop of info.props) {
    if (!prop.required || prop.name === 'children' || findAttr(tag, prop.name)) continue
    if (prop.stage && prop.stage !== 'render' && (!setupNames || setupNames.includes(prop.name))) continue
    report(tag.start, {
      rule: 'missing-prop',
      severity: 'error',
      component: name,
      message: `${name} needs the prop "${prop.name}" (${prop.type}).`,
      suggestion: prop.stage === 'setup' ? `Pass it in setup={{ ${prop.name}: ... }}.` : `Add ${prop.name} to <${tag.tagName}>.`,
    })
  }
}

function checkNames(code: string, checked: CheckedTag, component: KnownComponent, tags: CheckedTag[], report: Report) {
  const { tag } = checked
  const { slug, name } = component
  if (hasSpread(tag) || hasAriaName(tag)) return

  if (contentNamed.has(slug)) {
    if (hasValue(findAttr(tag, 'label'))) return
    const content = contentName(code, checked, tags)
    const iconOnly = findAttr(tag, 'iconOnly') ?? setupOption(tag, 'iconOnly')
    // `<Button {...}/>` in a table of examples has no content to judge.
    if (content === 'text' || (content === 'unknown' && !iconOnly) || (!iconOnly && slug !== 'floating-action' && tag.contentEnd === tag.openEnd)) return
    report(tag.start, {
      rule: 'button-accessible-name',
      severity: 'error',
      component: name,
      message: `This ${name} has no accessible name, so screen readers announce only its role.`,
      suggestion: 'Add aria-label="..." (or visible text inside the control). A Tooltip describes a control but does not name it.',
    })
    return
  }

  const byContent = contentLabelledFields.has(slug)
  if (!byContent && !propLabelledFields.has(slug)) return
  // A `<label for>` may be anywhere on the page.
  if (findAttr(tag, 'id') || tags.some(parent => parent.tag.tagName.toLowerCase() === 'label' && isInside(tag, parent.tag))) return
  if (hasValue(findAttr(tag, 'label')) || setupOption(tag, 'label') || findAttr(tag, 'type')?.value === 'hidden') return
  if (byContent ? contentName(code, checked, tags) !== 'none' : hasValue(findAttr(tag, 'placeholder')) || setupOption(tag, 'placeholder')) return
  report(tag.start, {
    rule: 'field-accessible-name',
    severity: 'error',
    component: name,
    message: `This ${name} has no label, so screen-reader users cannot tell what it is for.`,
    suggestion: byContent ? 'Add label text between its tags or pass aria-label.' : 'Add a label prop (preferred) or aria-label.',
  })
}

function setupOption(tag: ParsedTag, name: string): boolean {
  const setup = findAttr(tag, 'setup')
  return Boolean(setup && (parseSetup(setup)?.some(option => option.name === name) ?? true))
}

function checkDialog(framework: FrameworkId, checked: CheckedTag, component: KnownComponent, tags: CheckedTag[], report: Report) {
  const { tag } = checked
  const { slug, name } = component
  const heading = dialogHeadings.get(slug)
  if (!heading || hasSpread(tag)) return

  const content = tags.filter(child => isInContent(child.tag, tag))
  if (!hasAriaName(tag) && !tag.selfClosing
    && !content.some(child => child.opaque || child.component?.slug === heading.slug || findAttr(child.tag, 'class', 'className')?.value?.includes(heading.slug))) {
    report(tag.start, {
      rule: 'dialog-accessible-name',
      severity: 'error',
      component: name,
      message: content.some(child => child.component?.slug === 'alert-dialog-header')
        ? 'AlertDialogHeader does not name the dialog. Put the title in AlertDialogHeading, or add aria-label.'
        : `This ${name} has no accessible name. Add ${heading.partName}, aria-label, or aria-labelledby.`,
      suggestion: `Include <${heading.partName}>Title</${heading.partName}> or pass aria-label.`,
    })
  }

  const open = findAttr(tag, 'open')
  const twoWay = open && /^(?:v-model:|bind:|\[\()/.test(open.rawName)
  if (!open?.isDynamic || twoWay || open.value === 'false'
    || findAttr(tag, 'onOpenChange', 'onBeforeClose', 'openChange', 'update:open', 'um-open-change', 'mix')) return
  const onClose = findAttr(tag, 'onClose', 'close')
  if (!onClose) {
    report(tag.start, {
      rule: 'dialog-open-change',
      severity: 'error',
      component: name,
      message: `This controlled ${name} ignores Escape, backdrop click, and its close button because nothing handles close requests.`,
      suggestion: 'Add `onOpenChange` (or `v-model:open`, `bind:open`, `[(open)]`) to update your open state.',
    })
  } else if (slug !== 'drawer' || framework === 'remix') {
    report(onClose.index, {
      rule: 'dialog-open-change',
      severity: 'error',
      component: name,
      message: `\`${onClose.name}\` runs only after ${name} has closed, so it cannot close a controlled dialog.`,
      suggestion: 'Update open state in `onOpenChange` (or two-way bind `v-model:open` / `bind:open` / `[(open)]`).',
    })
  }
}

function checkNesting({ tag }: CheckedTag, component: KnownComponent, tags: CheckedTag[], report: Report) {
  if (!interactive.has(component.slug)) return
  const isInteractive = (other: CheckedTag) => other.component
    ? interactive.has(other.component.slug)
    : nativeInteractive.has(other.tag.tagName.toLowerCase())
  const parent = tags.find(other => isInteractive(other) && isInContent(tag, other.tag))
  if (parent) {
    report(tag.start, {
      rule: 'no-nested-interactive',
      severity: 'error',
      component: component.name,
      message: `Do not nest ${component.name} inside <${parent.tag.tagName}>; nested interactive controls break keyboard and screen-reader behavior.`,
      suggestion: 'Place interactive actions as siblings rather than nesting one inside another.',
    })
  }
  const child = tags.find(other => !other.component && isInteractive(other) && isInContent(other.tag, tag))
  if (child) {
    report(child.tag.start, {
      rule: 'no-nested-interactive',
      severity: 'error',
      component: component.name,
      message: `Do not nest <${child.tag.tagName}> inside ${component.name}; nested interactive controls break keyboard and screen-reader behavior.`,
      suggestion: 'Use Button\'s href prop for link buttons or place controls side by side.',
    })
  }
}

/** An umstack Button is `type="button"` by default, so a form with only such buttons cannot be submitted by them. */
function checkForm(framework: FrameworkId, { tag: form }: CheckedTag, tags: CheckedTag[], report: Report) {
  const submits = findAttr(form, 'onSubmit', 'submit', 'ngSubmit', 'on:submit', 'action')
    ?? form.attrs.find(attr => /\bon\(\s*['"]submit['"]/.test(attr.value ?? ''))
  if (!submits) return
  const content = tags.filter(({ tag }) => isInside(tag, form))
  const hasSubmitter = content.some(({ tag, component, opaque }) => {
    if (opaque) return true
    const type = findAttr(tag, 'type')
    const isSubmit = type?.value === 'submit' || (type?.isDynamic && !type.isLiteral)
    if (component) return component.slug === 'button' && (isSubmit || hasSpread(tag) || /\btype\s*:\s*['"]submit['"]/.test(findAttr(tag, 'setup')?.value ?? ''))
    if (tag.tagName === 'button') return !type || isSubmit
    return tag.tagName === 'input' && (isSubmit || type?.value === 'image')
  })
  if (hasSubmitter) return
  for (const { tag, component } of content) {
    if (component?.slug !== 'button' || findAttr(tag, 'type', 'onClick', 'click', 'href', 'mix', 'disabled') || setupOption(tag, 'type')) continue
    report(tag.start, {
      rule: 'form-submit-button',
      severity: 'warning',
      component: component.name,
      message: 'An umstack Button defaults to type="button", so it will not submit this form.',
      suggestion: framework === 'remix'
        ? 'Pass setup={{ type: "submit" }} on the submit Button.'
        : 'Add type="submit" on the submit Button, or attach a click handler if it is not a submit action.',
    })
  }
}

/** `parseFloat` on a value that a MoneyField owns or reports. */
function checkMoney(code: string, tags: CheckedTag[], report: Report) {
  const fields = tags.filter(({ component }) => component?.slug === 'money-field')
  if (fields.length === 0) return
  const values = new Set(fields.flatMap(({ tag }) => tag.attrs)
    .filter(attr => ['value', 'defaultvalue', 'modelvalue'].includes(plain(attr.name)) && attr.isDynamic)
    .flatMap(attr => (attr.value ?? '').match(/[A-Za-z_$][\w$]*/g) ?? [])
    .filter(name => !['this', 'props', 'value', 'state', 'form', 'data'].includes(name)))
  for (const match of code.matchAll(/\bparseFloat\s*\(([^)]*)/g)) {
    const usesValue = (match[1]!.match(/[A-Za-z_$][\w$]*/g) ?? []).some(name => values.has(name))
    if (!usesValue && !fields.some(({ tag }) => tag.start < match.index && match.index < tag.openEnd)) continue
    report(match.index, {
      rule: 'money-no-parsefloat',
      severity: 'error',
      component: 'MoneyField',
      message: 'Do not use parseFloat() on MoneyField decimal strings; binary floating-point introduces rounding errors.',
      suggestion: 'Store the exact decimal string or convert to integer minor units with toMinorUnits() from "@umstack/core".',
    })
  }
}

function checkPhone({ tag }: CheckedTag, component: KnownComponent, report: Report) {
  if (component.slug !== 'masked-input') return
  const text = ['label', 'placeholder', 'mask', 'setup'].map(name => findAttr(tag, name)?.value ?? '').join(' ')
  if (!/(?<!\p{L})(?:phone|tel|mobile|телефон\p{L}*)(?!\p{L})|\+380|\+\d{1,3}\s*\(/iu.test(text)) return
  report(tag.start, {
    rule: 'phone-no-masked-input',
    severity: 'warning',
    component: component.name,
    message: 'Use PhoneField instead of MaskedInput for phone numbers.',
    suggestion: 'PhoneField handles country codes, formatting, and submits a normalized "+..." value.',
  })
}

/** Check a snippet of application code against umstack component rules and the props manifest. */
export function checkCode(source: string, framework: FrameworkId, manifest?: PropsManifest): CodeCheckResult {
  const code = maskComments(source, framework)
  const issues: CodeIssue[] = []
  const report: Report = (index, issue) => {
    const before = code.slice(0, index)
    issues.push({ ...issue, line: before.split('\n').length, column: index - before.lastIndexOf('\n') })
  }

  const lookup = createComponentLookup(framework, manifest, code, parseImports(code))
  const missingImports = new Set<string>()
  const tags = parseTags(code, framework).map((tag): CheckedTag => {
    const match = lookup.match(tag)
    if (match.kind === 'unknown') {
      report(tag.start, {
        rule: 'unknown-component',
        severity: 'error',
        message: `@umstack/${framework} has no component <${tag.tagName}>.`,
        suggestion: match.suggestion ? `Did you mean "${match.suggestion}"?` : 'Use find_component to find the right one.',
      })
    }
    if (match.kind !== 'component') return { tag, opaque: match.kind === 'unknown' || /^[A-Z]|[-.]/.test(tag.tagName) }
    const { component } = match
    if (match.missingImport && !missingImports.has(component.slug)) {
      missingImports.add(component.slug)
      report(tag.start, {
        rule: 'missing-import',
        // Vue build plugins can import components by name.
        severity: framework === 'vue' ? 'warning' : 'error',
        component: component.name,
        message: `<${tag.tagName}> is used, but ${component.info.exportName} is not imported.`,
        suggestion: `Import { ${component.info.exportName} } from "@umstack/${framework}"${framework === 'angular' ? ' and add it to the component\'s imports' : ''}.`,
      })
    }
    return { tag, component, opaque: false }
  })

  checkImports(code, framework, report)
  checkColors(tags, report)
  checkMoney(code, tags, report)
  for (const checked of tags) {
    if (checked.tag.tagName.toLowerCase() === 'form' || checked.component?.slug === 'form') checkForm(framework, checked, tags, report)
    const { component } = checked
    if (!component) continue
    checkProps(framework, checked, component, tags, lookup.isAttributeSelector, report)
    checkPhone(checked, component, report)
    checkNames(code, checked, component, tags, report)
    checkDialog(framework, checked, component, tags, report)
    checkNesting(checked, component, tags, report)
  }

  issues.sort((a, b) => a.line - b.line || a.column - b.column || a.rule.localeCompare(b.rule))
  const errorCount = issues.filter(issue => issue.severity === 'error').length
  return {
    ok: errorCount === 0,
    framework,
    detectedComponents: [...new Set(tags.flatMap(({ component }) => component ? [component.slug] : []))].sort(),
    issueCount: issues.length,
    errorCount,
    warningCount: issues.length - errorCount,
    issues,
  }
}
