import { afterEach, expect, it } from 'vitest'
import '../register.js'
import type {
  CodeBlockOptions,
  ExpandableTextOptions,
  FormulaViewerOptions,
  JsonViewerOptions,
  LogLevel,
  LogViewerOptions,
  MarkdownViewerOptions,
} from '@umstack/core'
import { jsonViewerContract } from '../../../core/test-support/json-viewer-contract.js'
import { logViewerContract } from '../../../core/test-support/log-viewer-contract.js'
import { codeBlockContract } from '../../../core/test-support/code-block-contract.js'
import { markdownViewerContract } from '../../../core/test-support/markdown-viewer-contract.js'
import { formulaViewerContract } from '../../../core/test-support/formula-viewer-contract.js'
import { expandableTextContract } from '../../../core/test-support/expandable-text-contract.js'
import type { UmJsonViewer } from '../elements/um-json-viewer.js'
import type { UmLogViewer } from '../elements/um-log-viewer.js'
import type { UmCodeBlock } from '../elements/um-code-block.js'
import type { UmMarkdownViewer } from '../elements/um-markdown-viewer.js'
import type { UmFormulaViewer } from '../elements/um-formula-viewer.js'
import type { UmExpandableText } from '../elements/um-expandable-text.js'

function setAttr(el: HTMLElement, name: string, value: string | number | boolean | undefined) {
  if (value === undefined) el.removeAttribute(name)
  else if (typeof value === 'boolean') el.setAttribute(name, value ? 'true' : 'false')
  else el.setAttribute(name, String(value))
}

jsonViewerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-json-viewer') as UmJsonViewer
  let current = initial
  el.addEventListener('um-expanded-paths-change', e => current.onExpandedPathsChange?.((e as CustomEvent<{ expandedPaths: string[] }>).detail.expandedPaths))
  el.addEventListener('um-copy', e => current.onCopy?.((e as CustomEvent<{ json: string }>).detail.json))
  const apply = (props: Partial<JsonViewerOptions>) => {
    if ('value' in props) el.value = props.value
    if ('source' in props) setAttr(el, 'source', props.source)
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('defaultExpandDepth' in props) setAttr(el, 'default-expand-depth', props.defaultExpandDepth)
    if ('expandedPaths' in props) el.expandedPaths = props.expandedPaths
    if ('defaultExpandedPaths' in props) el.defaultExpandedPaths = props.defaultExpandedPaths
    if ('searchable' in props) setAttr(el, 'searchable', props.searchable)
    if ('copyable' in props) setAttr(el, 'copyable', props.copyable)
    if ('rootName' in props) setAttr(el, 'root-name', props.rootName)
    if ('sortKeys' in props) setAttr(el, 'sort-keys', props.sortKeys)
    if ('maxNodes' in props) setAttr(el, 'max-nodes', props.maxNodes)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

logViewerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-log-viewer') as UmLogViewer
  let current = initial
  el.addEventListener('um-levels-change', e => current.onLevelsChange?.((e as CustomEvent<{ levels: LogLevel[] }>).detail.levels))
  el.addEventListener('um-query-change', e => current.onQueryChange?.((e as CustomEvent<{ query: string }>).detail.query))
  el.addEventListener('um-follow-change', e => current.onFollowChange?.((e as CustomEvent<{ follow: boolean }>).detail.follow))
  el.addEventListener('um-copy', e => current.onCopy?.((e as CustomEvent<{ text: string }>).detail.text))
  const apply = (props: Partial<LogViewerOptions>) => {
    if ('entries' in props) el.entries = props.entries
    if ('text' in props) setAttr(el, 'text', props.text)
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('levels' in props) el.levels = props.levels
    if ('defaultLevels' in props) el.defaultLevels = props.defaultLevels
    if ('query' in props) setAttr(el, 'query', props.query)
    if ('defaultQuery' in props) setAttr(el, 'default-query', props.defaultQuery)
    if ('follow' in props) setAttr(el, 'follow', props.follow)
    if ('defaultFollow' in props) setAttr(el, 'default-follow', props.defaultFollow)
    if ('showLineNumbers' in props) setAttr(el, 'show-line-numbers', props.showLineNumbers)
    if ('showTimestamps' in props) setAttr(el, 'show-timestamps', props.showTimestamps)
    if ('wrapLines' in props) setAttr(el, 'wrap-lines', props.wrapLines)
    if ('hideCopyButton' in props) setAttr(el, 'hide-copy-button', props.hideCopyButton)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

codeBlockContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-code-block') as UmCodeBlock
  let current = initial
  el.addEventListener('um-copy', e => current.onCopy?.((e as CustomEvent<{ code: string }>).detail.code))
  const apply = (props: Partial<CodeBlockOptions>) => {
    if ('code' in props && props.code !== undefined) el.code = props.code
    if ('language' in props) setAttr(el, 'language', props.language)
    if ('title' in props) setAttr(el, 'title', props.title)
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('showLineNumbers' in props) setAttr(el, 'show-line-numbers', props.showLineNumbers)
    if ('startLine' in props) setAttr(el, 'start-line', props.startLine)
    if ('markedLines' in props) el.markedLines = props.markedLines
    if ('wrapLines' in props) setAttr(el, 'wrap-lines', props.wrapLines)
    if ('hideCopyButton' in props) setAttr(el, 'hide-copy-button', props.hideCopyButton)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

markdownViewerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-markdown-viewer') as UmMarkdownViewer
  const apply = (props: Partial<MarkdownViewerOptions>) => {
    if ('content' in props && props.content !== undefined) el.content = props.content
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('headingOffset' in props) setAttr(el, 'heading-offset', props.headingOffset)
    if ('openLinksInNewTab' in props) setAttr(el, 'open-links-in-new-tab', props.openLinksInNewTab)
    if ('allowImages' in props) setAttr(el, 'allow-images', props.allowImages)
    if ('allowMailto' in props) setAttr(el, 'allow-mailto', props.allowMailto)
    if ('allowTel' in props) setAttr(el, 'allow-tel', props.allowTel)
    if ('maxLength' in props) setAttr(el, 'max-length', props.maxLength)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { apply(next); await Promise.resolve() },
  }
})

formulaViewerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-formula-viewer') as UmFormulaViewer
  let current = initial
  el.addEventListener('um-copy', e => current.onCopy?.((e as CustomEvent<{ formula: string }>).detail.formula))
  const apply = (props: Partial<FormulaViewerOptions>) => {
    if ('formula' in props && props.formula !== undefined) el.formula = props.formula
    if ('display' in props) setAttr(el, 'display', props.display)
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('showCopyButton' in props) setAttr(el, 'show-copy-button', props.showCopyButton)
    if ('showSourceToggle' in props) setAttr(el, 'show-source-toggle', props.showSourceToggle)
    if ('maxLength' in props) setAttr(el, 'max-length', props.maxLength)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

expandableTextContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-expandable-text') as UmExpandableText
  let current = initial
  el.addEventListener('um-expanded-change', e => current.onExpandedChange?.((e as CustomEvent<{ expanded: boolean }>).detail.expanded))
  const apply = (props: Partial<ExpandableTextOptions>) => {
    if ('text' in props && props.text !== undefined) el.text = props.text
    if ('lines' in props) setAttr(el, 'lines', props.lines)
    if ('maxChars' in props) setAttr(el, 'max-chars', props.maxChars)
    if ('expanded' in props) setAttr(el, 'expanded', props.expanded)
    if ('defaultExpanded' in props) setAttr(el, 'default-expanded', props.defaultExpanded)
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('labels' in props) el.labels = props.labels
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

afterEach(() => document.body.replaceChildren())

it.each([
  ['um-code-block', '.code-block-code', 'code', 'const a = 1\n  run()'],
  ['um-markdown-viewer', 'h1', 'content', '# Звіт'],
  ['um-formula-viewer', 'math', 'formula', 'x^2'],
  ['um-expandable-text', '.expandable-text-content', 'text', 'Новина'],
  ['um-log-viewer', '.log-viewer-badge[data-level="warn"]', 'text', 'WARN disk'],
  ['um-json-viewer', '[data-json-path="$.a"]', 'value', '{"a": 1}'],
])('%s shows the text that the page has inside it, until something else is set', (tag, part, attribute, text) => {
  // As an indented page from a server has it.
  document.body.innerHTML = `<div>\n    <${tag}>\n${text.split('\n').map(line => `      ${line}`).join('\n')}\n    </${tag}>\n</div>`
  const element = document.body.querySelector<HTMLElement>(tag)!
  expect(element.querySelector(part)).not.toBeNull()
  expect(element.children).toHaveLength(1)
  if (tag === 'um-code-block') expect(element.querySelector(part)!.textContent).toBe('1const a = 1\n2  run()')

  element.setAttribute(attribute, '')
  expect(element.querySelector(part)?.textContent ?? '').toBe(tag === 'um-code-block' ? '1' : '')
})

it('keeps the content in a clone', () => {
  document.body.innerHTML = '<um-code-block hide-copy-button>let a</um-code-block>'
  const copy = document.body.firstElementChild!.cloneNode(true) as HTMLElement
  const root = copy.firstElementChild
  document.body.append(copy)
  expect(copy.children).toHaveLength(1)
  expect(copy.firstElementChild).toBe(root)
  expect(copy.querySelector('.code-block-code')!.textContent).toBe('1let a')
})

it('prefers a value from JavaScript to the text inside', () => {
  document.body.innerHTML = '<um-json-viewer>{"a": 1}</um-json-viewer>'
  const element = document.body.firstElementChild as UmJsonViewer
  element.value = { b: 2 }
  expect(element.querySelector('[data-json-path="$.a"]')).toBeNull()
  expect(element.querySelector('[data-json-path="$.b"]')).not.toBeNull()
})
