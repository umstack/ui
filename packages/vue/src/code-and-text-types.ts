import type {
  CodeBlockOptions,
  ExpandableTextOptions,
  FormulaViewerOptions,
  JsonViewerOptions,
  LogViewerOptions,
  MarkdownViewerOptions,
} from '@umstack/core'

export interface JsonViewerProps extends Omit<JsonViewerOptions, 'onExpandedPathsChange' | 'onCopy'> {}
export interface LogViewerProps extends Omit<LogViewerOptions, 'onLevelsChange' | 'onQueryChange' | 'onFollowChange' | 'onCopy'> {}
export interface CodeBlockProps extends Omit<CodeBlockOptions, 'onCopy'> {}
export interface MarkdownViewerProps extends MarkdownViewerOptions {}
export interface FormulaViewerProps extends Omit<FormulaViewerOptions, 'onCopy'> {}
export interface ExpandableTextProps extends Omit<ExpandableTextOptions, 'onExpandedChange'> {}
