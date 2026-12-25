<script lang="ts">
  import { untrack } from 'svelte'
  import type {
    CodeBlockOptions,
    ExpandableTextOptions,
    FormulaViewerOptions,
    JsonViewerOptions,
    LogViewerOptions,
    MarkdownViewerOptions,
  } from '@umstack/core'
  import { JsonViewer } from '../src/json-viewer.js'
  import { LogViewer } from '../src/log-viewer.js'
  import { CodeBlock } from '../src/code-block.js'
  import { MarkdownViewer } from '../src/markdown-viewer.js'
  import { FormulaViewer } from '../src/formula-viewer.js'
  import { ExpandableText } from '../src/expandable-text.js'

  type Kind = 'json-viewer' | 'log-viewer' | 'code-block' | 'markdown-viewer' | 'formula-viewer' | 'expandable-text'
  let { kind, initial }: { kind: Kind; initial: Record<string, unknown> } = $props()
  let current: Record<string, unknown> = $state.raw(untrack(() => initial))
  export function update(next: Record<string, unknown>) { current = { ...current, ...next } }
</script>

{#if kind === 'json-viewer'}
  <JsonViewer {...(current as JsonViewerOptions)} />
{:else if kind === 'log-viewer'}
  <LogViewer {...(current as LogViewerOptions)} />
{:else if kind === 'code-block'}
  <CodeBlock {...(current as unknown as CodeBlockOptions)} />
{:else if kind === 'markdown-viewer'}
  <MarkdownViewer {...(current as unknown as MarkdownViewerOptions)} />
{:else if kind === 'formula-viewer'}
  <FormulaViewer {...(current as unknown as FormulaViewerOptions)} />
{:else}
  <ExpandableText {...(current as unknown as ExpandableTextOptions)} />
{/if}
