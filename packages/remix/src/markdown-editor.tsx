import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/markdown-editor'

export type { MarkdownEditorLabels, MarkdownEditorMode }

export interface MarkdownEditorProps
  extends AccessibilityProps, Omit<MarkdownEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const editorOptions = (props: MarkdownEditorProps, contextI18n: I18nContextValue): MarkdownEditorOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function MarkdownEditor(handle: Handle<MarkdownEditorProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-markdown-editor`
  const state = new MarkdownEditorState(id, editorOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectMarkdownEditor(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onModeChange: mode => handle.props.onModeChange?.(mode),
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
    handle.queueTask(() => { if (root) syncMarkdownEditor(root, view, state) })

    return (
      <div
        class={cls('markdown-editor', props.class)}
        data-mode={view.mode}
        data-disabled={view.disabled ? 'true' : undefined}
        data-required={view.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label id={`${id}-label`} for={`${id}-textarea`} class="markdown-editor-label">{props.label}</label>}
        <div class="markdown-editor-frame">
          <div class="markdown-editor-header">
            <div class="markdown-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
              {view.tools.map(tool => (
                <button
                  key={tool.action}
                  type="button"
                  class="markdown-editor-tool"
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
            <div class="markdown-editor-modes" role="group" aria-label={view.labels.modeGroup}>
              {view.modes.map(item => (
                <button
                  key={item.mode}
                  type="button"
                  class="markdown-editor-mode"
                  data-markdown-mode={item.mode}
                  disabled={view.disabled}
                  aria-pressed={item.active}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div class="markdown-editor-panes">
            <div class="markdown-editor-pane markdown-editor-write-pane" hidden={!view.showWrite}>
              <textarea
                id={`${id}-textarea`}
                class="markdown-editor-textarea"
                name={props.name}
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
                aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
                aria-invalid={view.error ? 'true' : undefined}
              />
            </div>
            <div class="markdown-editor-pane markdown-editor-preview-pane" role="region" aria-label={view.labels.previewRegion} hidden={!view.showPreview}>
              <div class="markdown-editor-preview-content" />
            </div>
          </div>
        </div>
        <div class="markdown-editor-helper">
          {props.description && <p id={`${id}-description`} class="markdown-editor-description">{props.description}</p>}
          <p id={`${id}-error`} class="markdown-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="markdown-editor-status" role="status">{view.status}</p>
      </div>
    )
  }
}
