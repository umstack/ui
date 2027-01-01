import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { I18nContextValue, MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/markdown-editor'

export type { MarkdownEditorLabels, MarkdownEditorMode }

type EditorOptions = Omit<MarkdownEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MarkdownEditorProps
  extends EditorOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof EditorOptions> {
  name?: string
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const editorOptions = (props: MarkdownEditorProps, i18n: I18nContextValue): MarkdownEditorOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  mode: props.mode,
  defaultMode: props.defaultMode,
  placeholder: props.placeholder,
  rows: props.rows,
  maxLength: props.maxLength,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  labels: props.labels,
  i18n,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function MarkdownEditor(props: MarkdownEditorProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'mode', 'defaultMode', 'placeholder', 'rows', 'maxLength', 'required', 'disabled',
    'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n', 'name',
    'onValueChange', 'onModeChange', 'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-markdown-editor`
  const state = untrack(() => new MarkdownEditorState(id, editorOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(editorOptions(props, i18n()))
    return state.view
  })

  const toolKeys = createMemo(
    () => view().tools.map(t => t.action),
    { equals: (a, b) => a.length === b.length && a.every((item, i) => item === b[i]) },
  )
  const modeKeys = createMemo(
    () => view().modes.map(m => m.mode),
    { equals: (a, b) => a.length === b.length && a.every((item, i) => item === b[i]) },
  )

  createEffect(view, current => { if (root) syncMarkdownEditor(root, current, state) })
  onConnected(flushChanges => connectMarkdownEditor(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    onModeChange: mode => props.onModeChange?.(mode),
    render: () => {
      setVersion(v => v + 1)
      flushChanges()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['markdown-editor', props.class]}
      data-mode={view().mode}
      data-disabled={view().disabled ? 'true' : undefined}
      data-required={view().required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-textarea`} class="markdown-editor-label">{props.label}</label>
      </Show>
      <div class="markdown-editor-frame">
        <div class="markdown-editor-header">
          <div class="markdown-editor-toolbar" role="toolbar" aria-label={view().labels.toolbar}>
            <For each={toolKeys()}>
              {(action, idx) => {
                const tool = () => view().tools[idx()]!
                return (
                  <button
                    type="button"
                    class="markdown-editor-tool"
                    data-markdown-action={action}
                    disabled={tool().disabled}
                    tabindex={tool().tabIndex}
                    aria-label={tool().label}
                    title={tool().shortcut ? `${tool().label} (${tool().shortcut})` : tool().label}
                  >
                    {tool().shortText}
                  </button>
                )
              }}
            </For>
          </div>
          <div class="markdown-editor-modes" role="group" aria-label={view().labels.modeGroup}>
            <For each={modeKeys()}>
              {(mode, idx) => {
                const item = () => view().modes[idx()]!
                return (
                  <button
                    type="button"
                    class="markdown-editor-mode"
                    data-markdown-mode={mode}
                    disabled={view().disabled}
                    aria-pressed={item().active ? 'true' : 'false'}
                  >
                    {item().label}
                  </button>
                )
              }}
            </For>
          </div>
        </div>
        <div class="markdown-editor-panes">
          <div class="markdown-editor-pane markdown-editor-write-pane" hidden={!view().showWrite}>
            <textarea
              id={`${id}-textarea`}
              class="markdown-editor-textarea"
              name={props.name}
              rows={view().rows}
              placeholder={view().placeholder}
              disabled={view().disabled}
              readonly={view().readOnly}
              required={view().behavior === 'native' && view().required}
              maxlength={view().maxLength}
              aria-label={view().textareaLabel}
              aria-labelledby={view().textareaLabelledby}
              aria-describedby={view().describedBy}
              aria-required={view().behavior === 'aria' && view().required ? 'true' : undefined}
              aria-invalid={view().error ? 'true' : undefined}
            >{state.initialValue}</textarea>
          </div>
          <div class="markdown-editor-pane markdown-editor-preview-pane" role="region" aria-label={view().labels.previewRegion} hidden={!view().showPreview}>
            <div class="markdown-editor-preview-content" />
          </div>
        </div>
      </div>
      <div class="markdown-editor-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="markdown-editor-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="markdown-editor-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="markdown-editor-status" role="status">{view().status}</p>
    </div>
  )
}
