import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { JsonViewer } from '@umstack/remix/json-viewer'
import { LogViewer, type LogEntry } from '@umstack/remix/log-viewer'
import { CodeBlock } from '@umstack/remix/code-block'
import { MarkdownViewer } from '@umstack/remix/markdown-viewer'
import { FormulaViewer } from '@umstack/remix/formula-viewer'
import { ExpandableText } from '@umstack/remix/expandable-text'
import {
  sampleCodeSnippet,
  sampleFormulaQuadratic,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleMarkdownContent,
} from './code-and-text-example-data'

type CodeAndTextKind = 'json-viewer' | 'log-viewer' | 'code-block' | 'markdown-viewer' | 'formula-viewer' | 'expandable-text'

function RemixJsonDemo() {
  return () => <JsonViewer label="Remix API response" value={sampleJsonPayload} defaultExpandDepth={2} />
}

function RemixLogDemo(handle: Handle) {
  let entries: LogEntry[] = [...sampleLogEntries]
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <LogViewer label="Remix server logs" entries={entries} />
      <button
        type="button"
        mix={[on('click', () => {
          entries = [...entries, { id: `r-${entries.length + 1}`, level: 'info', timestamp: '09:15:00', source: 'worker', message: `Processed job #${entries.length + 1}` }]
          void handle.update()
        })]}
      >
        Append log line
      </button>
    </div>
  )
}

function RemixCodeBlockDemo() {
  return () => <CodeBlock label="Remix code block" title="release-notes.ts" language="ts" code={sampleCodeSnippet} markedLines="4-5" />
}

function RemixMarkdownDemo() {
  return () => <MarkdownViewer label="Remix safe Markdown" content={sampleMarkdownContent} headingOffset={2} openLinksInNewTab />
}

function RemixFormulaDemo() {
  return () => <FormulaViewer label="Remix quadratic formula" formula={sampleFormulaQuadratic} showCopyButton showSourceToggle />
}

function RemixExpandableDemo(handle: Handle) {
  let expanded = false
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <ExpandableText
        label="Remix syllabus"
        text={sampleLongTextEn}
        maxChars={140}
        expanded={expanded}
        onExpandedChange={next => { expanded = next; void handle.update() }}
      />
      <output>expanded: {String(expanded)}</output>
    </div>
  )
}

export function mountRemixCodeAndText(container: HTMLElement, kind: CodeAndTextKind) {
  const root = createRoot(container)
  switch (kind) {
    case 'json-viewer': root.render(<RemixJsonDemo />); break
    case 'log-viewer': root.render(<RemixLogDemo />); break
    case 'code-block': root.render(<RemixCodeBlockDemo />); break
    case 'markdown-viewer': root.render(<RemixMarkdownDemo />); break
    case 'formula-viewer': root.render(<RemixFormulaDemo />); break
    case 'expandable-text': root.render(<RemixExpandableDemo />); break
  }
  return () => root.dispose()
}
