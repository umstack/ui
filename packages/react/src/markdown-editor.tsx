import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { AccessibilityProps, MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/markdown-editor'

export type { MarkdownEditorLabels, MarkdownEditorMode }

export interface MarkdownEditorProps
  extends AccessibilityProps, Omit<MarkdownEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function MarkdownEditor({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  name,
  onValueChange,
  onModeChange,
  className,
  ref,
  ...editor
}: MarkdownEditorProps) {
  'use no memo'
  const id = `um-md-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: MarkdownEditorOptions = { ...editor, i18n: editor.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new MarkdownEditorState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange, onModeChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange, onModeChange }
    if (rootRef.current) syncMarkdownEditor(rootRef.current, view, state)
  })

  useEffect(() => {
    if (!rootRef.current) return
    return connectMarkdownEditor(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      onModeChange: mode => callbacksRef.current.onModeChange?.(mode),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('markdown-editor', className)}
      data-mode={view.mode}
      data-disabled={view.disabled ? 'true' : undefined}
      data-required={view.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {editor.label && <label id={`${id}-label`} htmlFor={`${id}-textarea`} className="markdown-editor-label">{editor.label}</label>}
      <div className="markdown-editor-frame">
        <div className="markdown-editor-header">
          <div className="markdown-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
            {view.tools.map(tool => (
              <button
                key={tool.action}
                type="button"
                className="markdown-editor-tool"
                data-markdown-action={tool.action}
                disabled={tool.disabled}
                tabIndex={tool.tabIndex}
                aria-label={tool.label}
                title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
              >
                {tool.shortText}
              </button>
            ))}
          </div>
          <div className="markdown-editor-modes" role="group" aria-label={view.labels.modeGroup}>
            {view.modes.map(item => (
              <button
                key={item.mode}
                type="button"
                className="markdown-editor-mode"
                data-markdown-mode={item.mode}
                disabled={view.disabled}
                aria-pressed={item.active}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="markdown-editor-panes">
          <div className="markdown-editor-pane markdown-editor-write-pane" hidden={!view.showWrite}>
            <textarea
              id={`${id}-textarea`}
              className="markdown-editor-textarea"
              name={name}
              rows={view.rows}
              defaultValue={state.initialValue}
              placeholder={view.placeholder}
              disabled={view.disabled}
              readOnly={view.readOnly}
              required={view.behavior === 'native' && view.required}
              maxLength={view.maxLength}
              aria-label={view.textareaLabel}
              aria-labelledby={view.textareaLabelledby}
              aria-describedby={view.describedBy}
              aria-required={(view.behavior === 'aria' && view.required) || undefined}
              aria-invalid={view.error ? 'true' : undefined}
            />
          </div>
          <div className="markdown-editor-pane markdown-editor-preview-pane" role="region" aria-label={view.labels.previewRegion} hidden={!view.showPreview}>
            <div className="markdown-editor-preview-content" />
          </div>
        </div>
      </div>
      <div className="markdown-editor-helper">
        {editor.description && <p id={`${id}-description`} className="markdown-editor-description">{editor.description}</p>}
        <p id={`${id}-error`} className="markdown-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="markdown-editor-status" role="status">{view.status}</p>
    </div>
  )
}
