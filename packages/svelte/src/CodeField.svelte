<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
  import type { CodeFieldOptions } from '@umstack/core'
  import type { CodeFieldProps } from './code-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/code-field'

  let {
    value,
    defaultValue,
    language,
    diagnostics,
    rows,
    tabSize,
    indentWithTab,
    placeholder,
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
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: CodeFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-code-field`

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): CodeFieldOptions {
    return {
      value,
      defaultValue,
      language,
      diagnostics,
      rows,
      tabSize,
      indentWithTab,
      placeholder,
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

  const fieldState = new CodeFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncCodeField(root, view, fieldState)
  })

  onMount(() => connectCodeField(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('code-field', className as string | undefined)}
  data-disabled={view.disabled ? 'true' : undefined}
  data-required={view.required ? 'true' : undefined}
  data-invalid={view.invalid ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-textarea`} class="code-field-label">{label}</label>
  {/if}
  <div class="code-field-frame">
    <div class="code-field-body">
      <div class="code-field-gutter" aria-hidden="true">
        <span class="code-field-gutter-size">{view.lineCount}</span>
        <div class="code-field-gutter-content">
          <div class="code-field-markers"></div>
          <div class="code-field-lines">{view.lineNumbers}</div>
        </div>
      </div>
      <textarea
        id={`${id}-textarea`}
        class="code-field-textarea"
        {name}
        rows={view.rows}
        value={view.value}
        placeholder={view.placeholder}
        spellcheck="false"
        autocomplete="off"
        autocapitalize="off"
        dir="ltr"
        disabled={view.disabled}
        readonly={view.readOnly}
        required={view.behavior === 'native' && view.required}
        aria-label={view.textareaLabel}
        aria-labelledby={view.textareaLabelledby}
        aria-describedby={view.describedBy}
        aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
        aria-invalid={view.invalid ? 'true' : undefined}
      ></textarea>
    </div>
    <div class="code-field-bar">
      <div class="code-field-meta">
        {#if view.language}<span class="code-field-language">{view.language}</span>{/if}
        <span id={`${id}-summary`} class="code-field-summary">{view.diagnosticSummary}</span>
      </div>
      <span class="code-field-cursor">{view.cursorText}</span>
    </div>
    <ul id={`${id}-diagnostics`} class="code-field-diagnostics" aria-label={view.labels.diagnostics} hidden={view.diagnostics.length === 0}>
      {#each view.diagnostics as diag (`${diag.index}-${diag.line}-${diag.column}`)}
        <li>
          <button
            type="button"
            class="code-field-diagnostic-button"
            data-severity={diag.severity}
            data-code-diagnostic={diag.index}
            aria-label={diag.buttonLabel}
          >
            <span class="code-field-diagnostic-badge">{diag.severityText}</span>
            <span class="code-field-diagnostic-pos">{diag.line}:{diag.column}</span>
            <span class="code-field-diagnostic-message">{diag.message}</span>
          </button>
        </li>
      {/each}
    </ul>
    <p class="code-field-diagnostics-more" hidden={!view.moreDiagnostics}>{view.moreDiagnostics}</p>
  </div>
  <div class="code-field-helper">
    {#if description}
      <p id={`${id}-description`} class="code-field-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="code-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="code-field-status" role="status">{view.status}</p>
</div>
