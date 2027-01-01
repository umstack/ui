import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { AccessibilityProps, TextEditorFeature, TextEditorLabels, TextEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/text-editor'

export type { TextEditorFeature, TextEditorLabels }

export interface TextEditorProps
  extends AccessibilityProps, Omit<TextEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: 'bordered' | 'flat'
  name?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function TextEditor({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'bordered',
  name,
  onValueChange,
  className,
  ref,
  ...editor
}: TextEditorProps) {
  'use no memo'
  const id = `um-te-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: TextEditorOptions = { ...editor, i18n: editor.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new TextEditorState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange }
    if (rootRef.current) syncTextEditor(rootRef.current, view, state)
  })

  useEffect(() => {
    if (!rootRef.current) return
    return connectTextEditor(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('text-editor', className)}
      data-variant={variant}
      data-disabled={view.disabled ? 'true' : undefined}
      data-readonly={view.readOnly ? 'true' : undefined}
      data-required={view.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {editor.label && <label id={`${id}-label`} className="text-editor-label">{editor.label}</label>}
      <div className="text-editor-frame">
        <div className="text-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
          {view.toolbar.map(item => (
            <button
              key={item.feature}
              type="button"
              className="text-editor-tool"
              data-editor-feature={item.feature}
              disabled={item.disabled}
              aria-disabled={item.unavailable || undefined}
              tabIndex={item.tabIndex}
              aria-label={item.label}
              aria-pressed={item.toggle ? item.active : undefined}
              title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
            >
              {item.shortText}
            </button>
          ))}
        </div>
        <div className="text-editor-link-bar" role="region" aria-label={view.labels.linkPanel} hidden={!view.linkDialog.open}>
          <div className="text-editor-link-field">
            <label htmlFor={`${id}-link-url`} className="text-editor-link-label">{view.labels.linkUrl}</label>
            <input
              id={`${id}-link-url`}
              type="text"
              inputMode="url"
              autoComplete="off"
              className="text-editor-link-input text-editor-link-url"
              aria-invalid={view.linkDialog.error ? 'true' : undefined}
              aria-describedby={view.linkDialog.error ? view.linkDialog.errorId : undefined}
              placeholder={view.labels.linkUrlPlaceholder}
              defaultValue={view.linkDialog.url}
            />
          </div>
          <div className="text-editor-link-field">
            <label htmlFor={`${id}-link-text`} className="text-editor-link-label">{view.labels.linkText}</label>
            <input
              id={`${id}-link-text`}
              type="text"
              className="text-editor-link-input text-editor-link-text"
              placeholder={view.labels.linkTextPlaceholder}
              defaultValue={view.linkDialog.text}
            />
          </div>
          <div className="text-editor-link-actions">
            <button type="button" className="text-editor-link-button" data-editor-link-action="apply">{view.labels.linkApply}</button>
            <button type="button" className="text-editor-link-button" data-editor-link-action="remove" hidden={!view.linkDialog.editingExisting}>{view.labels.linkRemove}</button>
            <button type="button" className="text-editor-link-button" data-editor-link-action="cancel">{view.labels.linkCancel}</button>
          </div>
          <p id={view.linkDialog.errorId} className="text-editor-link-error" role="alert" hidden={!view.linkDialog.error}>{view.linkDialog.error}</p>
        </div>
        <div
          id={`${id}-surface`}
          className="text-editor-surface"
          role="textbox"
          aria-multiline="true"
          contentEditable={!view.locked}
          suppressContentEditableWarning
          tabIndex={view.disabled ? -1 : 0}
          data-placeholder={view.placeholder}
          aria-placeholder={view.placeholder || undefined}
          data-empty={view.empty ? 'true' : 'false'}
          aria-label={view.surfaceLabel}
          aria-labelledby={view.surfaceLabelledby}
          aria-describedby={view.describedBy}
          aria-readonly={view.readOnly || undefined}
          aria-disabled={view.disabled || undefined}
          aria-required={view.required || undefined}
          aria-invalid={view.error ? 'true' : undefined}
        />
      </div>
      <div className="text-editor-footer">
        <div className="text-editor-helper">
          {editor.description && <p id={`${id}-description`} className="text-editor-description">{editor.description}</p>}
          <p id={`${id}-error`} className="text-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <span className="text-editor-count">{view.characterSummary}</span>
      </div>
      <input
        type="text"
        className="text-editor-validity"
        tabIndex={-1}
        aria-hidden="true"
        readOnly={view.readOnly}
        required={view.behavior === 'native' && view.required}
        disabled={view.disabled}
        defaultValue={view.empty ? '' : 'ok'}
      />
      <input type="hidden" className="text-editor-value" name={name} value={view.value} disabled={view.disabled} />
      <p className="text-editor-status" role="status">{view.status}</p>
    </div>
  )
}
