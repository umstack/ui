import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, PLATFORM_ID, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { expect, it } from 'vitest'
import type {
  CodeBlockOptions,
  ExpandableTextOptions,
  FormulaViewerOptions,
  JsonViewerOptions,
  LogLevel,
  LogViewerOptions,
  MarkdownViewerOptions,
} from '@umstack/core'
import { jsonViewerContract } from '../../core/test-support/json-viewer-contract.js'
import { logViewerContract } from '../../core/test-support/log-viewer-contract.js'
import { codeBlockContract } from '../../core/test-support/code-block-contract.js'
import { markdownViewerContract } from '../../core/test-support/markdown-viewer-contract.js'
import { formulaViewerContract } from '../../core/test-support/formula-viewer-contract.js'
import { expandableTextContract } from '../../core/test-support/expandable-text-contract.js'
import { UmJsonViewer } from '../dist/json-viewer.js'
import { UmLogViewer } from '../dist/log-viewer.js'
import { UmCodeBlock } from '../dist/code-block.js'
import { UmMarkdownViewer } from '../dist/markdown-viewer.js'
import { UmFormulaViewer } from '../dist/formula-viewer.js'
import { UmExpandableText } from '../dist/expandable-text.js'

function makeHostHarness<P extends object, H extends { readonly props: ReturnType<typeof signal<P>> }>(Host: Type<H>) {
  return async (initial: P, platform = 'browser') => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: platform }] })
    const container = document.createElement('div')
    document.body.append(container)
    const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: container })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
    await flush()
    return {
      container,
      flush,
      async update(next: Partial<P>) {
        ref.instance.props.update(current => ({ ...current, ...next }))
        await flush()
      },
      destroy() {
        ref.destroy()
        app.destroy()
      },
    }
  }
}

class JsonHost {
  readonly props = signal<JsonViewerOptions>({})
  onExpandedPathsChange(paths: string[]) { this.props().onExpandedPathsChange?.(paths) }
  onCopy(json: string) { this.props().onCopy?.(json) }
}
Component({
  standalone: true,
  imports: [UmJsonViewer],
  template: `<um-json-viewer [value]="props().value" [source]="props().source" [label]="props().label" [defaultExpandDepth]="props().defaultExpandDepth" [expandedPaths]="props().expandedPaths" [defaultExpandedPaths]="props().defaultExpandedPaths" [searchable]="props().searchable" [copyable]="props().copyable" [rootName]="props().rootName" [sortKeys]="props().sortKeys" [maxNodes]="props().maxNodes" [labels]="props().labels" (expandedPathsChange)="onExpandedPathsChange($event)" (copy)="onCopy($event)" />`,
})(JsonHost)

class LogHost {
  readonly props = signal<LogViewerOptions>({})
  onLevelsChange(levels: LogLevel[]) { this.props().onLevelsChange?.(levels) }
  onQueryChange(q: string) { this.props().onQueryChange?.(q) }
  onFollowChange(f: boolean) { this.props().onFollowChange?.(f) }
  onCopy(t: string) { this.props().onCopy?.(t) }
}
Component({
  standalone: true,
  imports: [UmLogViewer],
  template: `<um-log-viewer [entries]="props().entries" [text]="props().text" [label]="props().label" [levels]="props().levels" [defaultLevels]="props().defaultLevels" [query]="props().query" [defaultQuery]="props().defaultQuery" [follow]="props().follow" [defaultFollow]="props().defaultFollow" [showLineNumbers]="props().showLineNumbers" [showTimestamps]="props().showTimestamps" [wrapLines]="props().wrapLines" [hideCopyButton]="props().hideCopyButton" [labels]="props().labels" (levelsChange)="onLevelsChange($event)" (queryChange)="onQueryChange($event)" (followChange)="onFollowChange($event)" (copy)="onCopy($event)" />`,
})(LogHost)

class CodeHost {
  readonly props = signal<CodeBlockOptions>({ code: '' })
  onCopy(code: string) { this.props().onCopy?.(code) }
}
Component({
  standalone: true,
  imports: [UmCodeBlock],
  template: `<um-code-block [code]="props().code" [language]="props().language" [title]="props().title" [label]="props().label" [showLineNumbers]="props().showLineNumbers" [startLine]="props().startLine" [markedLines]="props().markedLines" [wrapLines]="props().wrapLines" [hideCopyButton]="props().hideCopyButton" [labels]="props().labels" (copy)="onCopy($event)" />`,
})(CodeHost)

class MarkdownHost {
  readonly props = signal<MarkdownViewerOptions>({ content: '' })
}
Component({
  standalone: true,
  imports: [UmMarkdownViewer],
  template: `<um-markdown-viewer [content]="props().content" [label]="props().label" [headingOffset]="props().headingOffset" [openLinksInNewTab]="props().openLinksInNewTab" [allowImages]="props().allowImages" [allowMailto]="props().allowMailto" [allowTel]="props().allowTel" [maxLength]="props().maxLength" [labels]="props().labels" />`,
})(MarkdownHost)

class FormulaHost {
  readonly props = signal<FormulaViewerOptions>({ formula: '' })
  onCopy(f: string) { this.props().onCopy?.(f) }
}
Component({
  standalone: true,
  imports: [UmFormulaViewer],
  template: `<um-formula-viewer [formula]="props().formula" [display]="props().display" [label]="props().label" [showCopyButton]="props().showCopyButton" [showSourceToggle]="props().showSourceToggle" [maxLength]="props().maxLength" [labels]="props().labels" (copy)="onCopy($event)" />`,
})(FormulaHost)

class ExpandableHost {
  readonly props = signal<ExpandableTextOptions>({ text: '' })
  onExpandedChange(e: boolean) { this.props().onExpandedChange?.(e) }
}
Component({
  standalone: true,
  imports: [UmExpandableText],
  template: `<um-expandable-text [text]="props().text" [lines]="props().lines" [maxChars]="props().maxChars" [expanded]="props().expanded" [defaultExpanded]="props().defaultExpanded" [label]="props().label" [labels]="props().labels" (expandedChange)="onExpandedChange($event)" />`,
})(ExpandableHost)

jsonViewerContract('Angular', makeHostHarness(JsonHost))
logViewerContract('Angular', makeHostHarness(LogHost))
codeBlockContract('Angular', makeHostHarness(CodeHost))
markdownViewerContract('Angular', makeHostHarness(MarkdownHost))
formulaViewerContract('Angular', makeHostHarness(FormulaHost))
expandableTextContract('Angular', makeHostHarness(ExpandableHost))

it.each([
  ['JsonViewer', () => makeHostHarness(JsonHost)({ value: { name: 'Київ' } }, 'server'), '"Київ"'],
  ['LogViewer', () => makeHostHarness(LogHost)({ entries: [{ level: 'warn', message: 'Диск' }] }, 'server'), 'Диск'],
  ['CodeBlock', () => makeHostHarness(CodeHost)({ code: 'let a', language: 'js' }, 'server'), 'let a'],
  ['MarkdownViewer', () => makeHostHarness(MarkdownHost)({ content: '# Звіт' }, 'server'), 'Звіт'],
  ['FormulaViewer', () => makeHostHarness(FormulaHost)({ formula: '\\mathbb{R}' }, 'server'), 'ℝ'],
  ['ExpandableText', () => makeHostHarness(ExpandableHost)({ text: 'Перше друге', maxChars: 6 }, 'server'), 'друге'],
] as const)('puts the content of %s in the page on a server, where effects do not run', async (_name, render, text) => {
  const view = await render()
  expect(view.container.textContent).toContain(text)
  // Nothing listens there.
  const before = view.container.innerHTML
  view.container.querySelectorAll('button').forEach(button => button.click())
  await view.flush()
  expect(view.container.innerHTML).toBe(before)
  view.destroy()
})
