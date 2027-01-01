import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, TextEditorFeature, TextEditorLabels, TextEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/text-editor'

export type { TextEditorFeature, TextEditorLabels }

export interface TextEditorProps
  extends AccessibilityProps, Omit<TextEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: 'bordered' | 'flat'
  name?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const editorOptions = (props: TextEditorProps, contextI18n: I18nContextValue): TextEditorOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function TextEditor(handle: Handle<TextEditorProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-text-editor`
  const state = new TextEditorState(id, editorOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectTextEditor(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(editorOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncTextEditor(root, view, state) })

    return (
      <div
        class={cls('text-editor', props.class)}
        data-variant={props.variant ?? 'bordered'}
        data-disabled={view.disabled ? 'true' : undefined}
        data-readonly={view.readOnly ? 'true' : undefined}
        data-required={view.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label id={`${id}-label`} class="text-editor-label">{props.label}</label>}
        <div class="text-editor-frame">
          <div class="text-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
            {view.toolbar.map(item => (
              <button
                key={item.feature}
                type="button"
                class="text-editor-tool"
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
          <div class="text-editor-link-bar" role="region" aria-label={view.labels.linkPanel} hidden={!view.linkDialog.open}>
            <div class="text-editor-link-field">
              <label for={`${id}-link-url`} class="text-editor-link-label">{view.labels.linkUrl}</label>
              <input
                id={`${id}-link-url`}
                type="text"
                inputMode="url"
                autoComplete="off"
                class="text-editor-link-input text-editor-link-url"
                placeholder={view.labels.linkUrlPlaceholder}
                aria-invalid={view.linkDialog.error ? 'true' : undefined}
                aria-describedby={view.linkDialog.error ? view.linkDialog.errorId : undefined}
              />
            </div>
            <div class="text-editor-link-field">
              <label for={`${id}-link-text`} class="text-editor-link-label">{view.labels.linkText}</label>
              <input id={`${id}-link-text`} type="text" class="text-editor-link-input text-editor-link-text" placeholder={view.labels.linkTextPlaceholder} />
            </div>
            <div class="text-editor-link-actions">
              <button type="button" class="text-editor-link-button" data-editor-link-action="apply">{view.labels.linkApply}</button>
              <button type="button" class="text-editor-link-button" data-editor-link-action="remove" hidden={!view.linkDialog.editingExisting}>{view.labels.linkRemove}</button>
              <button type="button" class="text-editor-link-button" data-editor-link-action="cancel">{view.labels.linkCancel}</button>
            </div>
            <p id={view.linkDialog.errorId} class="text-editor-link-error" role="alert" hidden={!view.linkDialog.error}>{view.linkDialog.error}</p>
          </div>
          <div
            id={`${id}-surface`}
            class="text-editor-surface"
            role="textbox"
            aria-multiline="true"
            contentEditable={view.locked ? 'false' : 'true'}
            tabIndex={view.disabled ? -1 : 0}
            data-placeholder={view.placeholder}
            aria-placeholder={view.placeholder || undefined}
            data-empty={view.empty ? 'true' : 'false'}
            aria-label={view.surfaceLabel}
            aria-labelledby={view.surfaceLabelledby}
            aria-describedby={view.describedBy}
            aria-readonly={view.readOnly ? 'true' : undefined}
            aria-disabled={view.disabled ? 'true' : undefined}
            aria-required={view.required ? 'true' : undefined}
            aria-invalid={view.error ? 'true' : undefined}
          />
        </div>
        <div class="text-editor-footer">
          <div class="text-editor-helper">
            {props.description && <p id={`${id}-description`} class="text-editor-description">{props.description}</p>}
            <p id={`${id}-error`} class="text-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
          </div>
          <span class="text-editor-count">{view.characterSummary}</span>
        </div>
        <input
          type="text"
          class="text-editor-validity"
          tabIndex={-1}
          aria-hidden="true"
          readOnly={view.readOnly}
          required={view.behavior === 'native' && view.required}
          disabled={view.disabled}
          value={view.empty ? '' : 'ok'}
        />
        <input type="hidden" class="text-editor-value" name={props.name} value={view.value} disabled={view.disabled} />
        <p class="text-editor-status" role="status">{view.status}</p>
      </div>
    )
  }
}
