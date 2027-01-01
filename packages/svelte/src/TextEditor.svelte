<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
  import type { TextEditorOptions } from '@umstack/core'
  import type { TextEditorProps } from './text-editor.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/text-editor'

  let {
    value,
    defaultValue,
    features,
    placeholder,
    maxLength,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    labels,
    i18n: propsI18n,
    variant = 'bordered',
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: TextEditorProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-text-editor`

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function editorOptions(): TextEditorOptions {
    return {
      value,
      defaultValue,
      features,
      placeholder,
      maxLength,
      required,
      disabled,
      readOnly,
      label,
      description,
      errorMessage,
      validationBehavior,
      labels,
      i18n,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const editorState = new TextEditorState(id, untrack(editorOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    editorState.sync(editorOptions())
    return editorState.view
  })

  $effect(() => {
    if (root) syncTextEditor(root, view, editorState)
  })

  onMount(() => connectTextEditor(root!, editorState, {
    onValueChange: (next) => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('text-editor', className as string | undefined)}
  data-variant={variant}
  data-disabled={view.disabled ? 'true' : undefined}
  data-readonly={view.readOnly ? 'true' : undefined}
  data-required={view.required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-surface`} class="text-editor-label">{label}</label>
  {/if}
  <div class="text-editor-frame">
    <div class="text-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
      {#each view.toolbar as item (item.feature)}
        <button
          type="button"
          class="text-editor-tool"
          data-editor-feature={item.feature}
          disabled={item.disabled}
          aria-disabled={item.unavailable || undefined}
          tabindex={item.tabIndex}
          aria-label={item.label}
          aria-pressed={item.toggle ? item.active : undefined}
          title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
        >
          {item.shortText}
        </button>
      {/each}
    </div>
    <div class="text-editor-link-bar" role="region" aria-label={view.labels.linkPanel} hidden={!view.linkDialog.open}>
      <div class="text-editor-link-field">
        <label for={`${id}-link-url`} class="text-editor-link-label">{view.labels.linkUrl}</label>
        <input
          id={`${id}-link-url`}
          type="text"
          inputmode="url"
          autocomplete="off"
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
      contenteditable={view.locked ? 'false' : 'true'}
      tabindex={view.disabled ? -1 : 0}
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
    ></div>
  </div>
  <div class="text-editor-footer">
    <div class="text-editor-helper">
      {#if description}
        <p id={`${id}-description`} class="text-editor-description">{description}</p>
      {/if}
      <p id={`${id}-error`} class="text-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
    </div>
    <span class="text-editor-count">{view.characterSummary}</span>
  </div>
  <input
    type="text"
    class="text-editor-validity"
    tabindex={-1}
    aria-hidden="true"
    readonly={view.readOnly}
    required={view.behavior === 'native' && view.required}
    disabled={view.disabled}
    value={view.empty ? '' : 'ok'}
  />
  <input type="hidden" class="text-editor-value" {name} value={view.value} disabled={view.disabled} />
  <p class="text-editor-status" role="status">{view.status}</p>
</div>
