<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
  import type { MarkdownEditorOptions } from '@umstack/core'
  import type { MarkdownEditorProps } from './markdown-editor.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/markdown-editor'

  let {
    value,
    defaultValue,
    mode,
    defaultMode,
    placeholder,
    rows,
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
    name,
    onValueChange,
    onModeChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: MarkdownEditorProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-markdown-editor`

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function editorOptions(): MarkdownEditorOptions {
    return {
      value,
      defaultValue,
      mode,
      defaultMode,
      placeholder,
      rows,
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

  const editorState = new MarkdownEditorState(id, untrack(editorOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    editorState.sync(editorOptions())
    return editorState.view
  })

  $effect(() => {
    if (root) syncMarkdownEditor(root, view, editorState)
  })

  onMount(() => connectMarkdownEditor(root!, editorState, {
    onValueChange: (next) => onValueChange?.(next),
    onModeChange: (next) => onModeChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('markdown-editor', className as string | undefined)}
  data-mode={view.mode}
  data-disabled={view.disabled ? 'true' : undefined}
  data-required={view.required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-textarea`} class="markdown-editor-label">{label}</label>
  {/if}
  <div class="markdown-editor-frame">
    <div class="markdown-editor-header">
      <div class="markdown-editor-toolbar" role="toolbar" aria-label={view.labels.toolbar}>
        {#each view.tools as tool (tool.action)}
          <button
            type="button"
            class="markdown-editor-tool"
            data-markdown-action={tool.action}
            disabled={tool.disabled}
            tabindex={tool.tabIndex}
            aria-label={tool.label}
            title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
          >
            {tool.shortText}
          </button>
        {/each}
      </div>
      <div class="markdown-editor-modes" role="group" aria-label={view.labels.modeGroup}>
        {#each view.modes as item (item.mode)}
          <button
            type="button"
            class="markdown-editor-mode"
            data-markdown-mode={item.mode}
            disabled={view.disabled}
            aria-pressed={item.active}
          >
            {item.label}
          </button>
        {/each}
      </div>
    </div>
    <div class="markdown-editor-panes">
      <div class="markdown-editor-pane markdown-editor-write-pane" hidden={!view.showWrite}>
        <textarea
          id={`${id}-textarea`}
          class="markdown-editor-textarea"
          {name}
          rows={view.rows}
          value={view.value}
          placeholder={view.placeholder}
          disabled={view.disabled}
          readonly={view.readOnly}
          required={view.behavior === 'native' && view.required}
          maxlength={view.maxLength}
          aria-label={view.textareaLabel}
          aria-labelledby={view.textareaLabelledby}
          aria-describedby={view.describedBy}
          aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
          aria-invalid={view.error ? 'true' : undefined}
        ></textarea>
      </div>
      <div class="markdown-editor-pane markdown-editor-preview-pane" role="region" aria-label={view.labels.previewRegion} hidden={!view.showPreview}>
        <div class="markdown-editor-preview-content"></div>
      </div>
    </div>
  </div>
  <div class="markdown-editor-helper">
    {#if description}
      <p id={`${id}-description`} class="markdown-editor-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="markdown-editor-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="markdown-editor-status" role="status">{view.status}</p>
</div>
