import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { I18nContextValue, TextEditorFeature, TextEditorLabels, TextEditorOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/text-editor'

export type { TextEditorFeature, TextEditorLabels }

type EditorOptions = Omit<TextEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TextEditorProps
  extends EditorOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof EditorOptions> {
  variant?: 'bordered' | 'flat'
  name?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const editorOptions = (props: TextEditorProps, i18n: I18nContextValue): TextEditorOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  features: props.features,
  placeholder: props.placeholder,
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

export function TextEditor(props: TextEditorProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'features', 'placeholder', 'maxLength', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n', 'variant', 'name',
    'onValueChange', 'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-text-editor`
  const state = untrack(() => new TextEditorState(id, editorOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(editorOptions(props, i18n()))
    return state.view
  })

  // Keep button DOM nodes stable across state updates so roving-tabindex focus never drops.
  const featureKeys = createMemo(
    () => view().toolbar.map(item => item.feature),
    { equals: (a, b) => a.length === b.length && a.every((item, i) => item === b[i]) },
  )

  createEffect(view, current => { if (root) syncTextEditor(root, current, state) })
  onConnected(flushChanges => connectTextEditor(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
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
      class={['text-editor', props.class]}
      data-variant={props.variant ?? 'bordered'}
      data-disabled={view().disabled ? 'true' : undefined}
      data-readonly={view().readOnly ? 'true' : undefined}
      data-required={view().required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} class="text-editor-label">{props.label}</label>
      </Show>
      <div class="text-editor-frame">
        <div class="text-editor-toolbar" role="toolbar" aria-label={view().labels.toolbar}>
          <For each={featureKeys()}>
            {(feature, idx) => {
              const item = () => view().toolbar[idx()]!
              return (
                <button
                  type="button"
                  class="text-editor-tool"
                  data-editor-feature={feature}
                  disabled={item().disabled}
                  aria-disabled={item().unavailable ? 'true' : undefined}
                  tabindex={item().tabIndex}
                  aria-label={item().label}
                  aria-pressed={item().toggle ? (item().active ? 'true' : 'false') : undefined}
                  title={item().shortcut ? `${item().label} (${item().shortcut})` : item().label}
                >
                  {item().shortText}
                </button>
              )
            }}
          </For>
        </div>
        <div class="text-editor-link-bar" role="region" aria-label={view().labels.linkPanel} hidden={!view().linkDialog.open}>
          <div class="text-editor-link-field">
            <label for={`${id}-link-url`} class="text-editor-link-label">{view().labels.linkUrl}</label>
            <input
              id={`${id}-link-url`}
              type="text"
              inputmode="url"
              autocomplete="off"
              class="text-editor-link-input text-editor-link-url"
              placeholder={view().labels.linkUrlPlaceholder}
              aria-invalid={view().linkDialog.error ? 'true' : undefined}
              aria-describedby={view().linkDialog.error ? view().linkDialog.errorId : undefined}
            />
          </div>
          <div class="text-editor-link-field">
            <label for={`${id}-link-text`} class="text-editor-link-label">{view().labels.linkText}</label>
            <input id={`${id}-link-text`} type="text" class="text-editor-link-input text-editor-link-text" placeholder={view().labels.linkTextPlaceholder} />
          </div>
          <div class="text-editor-link-actions">
            <button type="button" class="text-editor-link-button" data-editor-link-action="apply">{view().labels.linkApply}</button>
            <button type="button" class="text-editor-link-button" data-editor-link-action="remove" hidden={!view().linkDialog.editingExisting}>{view().labels.linkRemove}</button>
            <button type="button" class="text-editor-link-button" data-editor-link-action="cancel">{view().labels.linkCancel}</button>
          </div>
          <p id={view().linkDialog.errorId} class="text-editor-link-error" role="alert" hidden={!view().linkDialog.error}>{view().linkDialog.error}</p>
        </div>
        <div
          id={`${id}-surface`}
          class="text-editor-surface"
          role="textbox"
          aria-multiline="true"
          contenteditable={view().locked ? 'false' : 'true'}
          tabindex={view().disabled ? -1 : 0}
          data-placeholder={view().placeholder}
          aria-placeholder={view().placeholder || undefined}
          data-empty={view().empty ? 'true' : 'false'}
          aria-label={view().surfaceLabel}
          aria-labelledby={view().surfaceLabelledby}
          aria-describedby={view().describedBy}
          aria-readonly={view().readOnly ? 'true' : undefined}
          aria-disabled={view().disabled ? 'true' : undefined}
          aria-required={view().required ? 'true' : undefined}
          aria-invalid={view().error ? 'true' : undefined}
        />
      </div>
      <div class="text-editor-footer">
        <div class="text-editor-helper">
          <Show when={props.description}>
            <p id={`${id}-description`} class="text-editor-description">{props.description}</p>
          </Show>
          <p id={`${id}-error`} class="text-editor-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
        </div>
        <span class="text-editor-count">{view().characterSummary}</span>
      </div>
      <input
        type="text"
        class="text-editor-validity"
        tabindex={-1}
        aria-hidden="true"
        readonly={view().readOnly}
        required={view().behavior === 'native' && view().required}
        disabled={view().disabled}
        value={view().empty ? '' : 'ok'}
      />
      <input type="hidden" class="text-editor-value" name={props.name} value={view().value} disabled={view().disabled} />
      <p class="text-editor-status" role="status">{view().status}</p>
    </div>
  )
}
