<script lang="ts">
  import { formatLocalizedFileSize, mergeAriaIds, selectUploadFiles, syncUploadInput, uploadRejectionMessage } from '@umstack/core'
  import '@umstack/core/css/upload'
  import { onMount, type Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  const fieldId = $props.id()

  interface Props {
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-describedby'?: string
    name?: string
    label?: string
    description?: string
    errorMessage?: string
    placeholder?: string
    hint?: string
    accept?: string
    multiple?: boolean
    maxSize?: number
    maxFiles?: number
    disabled?: boolean
    required?: boolean
    children?: Snippet
  }

  let {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    name,
    label,
    description,
    errorMessage,
    placeholder,
    hint,
    accept,
    multiple,
    maxSize,
    maxFiles,
    disabled,
    required,
  }: Props = $props()

  let inputRef: HTMLInputElement | undefined = $state(undefined)
  const i18n = useI18n()
  let rejection = $state('')
  const error = $derived(errorMessage || rejection)

  onMount(() => {
    const form = inputRef?.form
    if (!form) return
    let active = true
    // Wait for later listeners, which may cancel, and for the browser's own reset.
    const reset = (event: Event) => setTimeout(() => {
      if (!active || event.defaultPrevented) return
      rejection = ''
    })
    form.addEventListener('reset', reset)
    return () => { active = false; form.removeEventListener('reset', reset) }
  })

  function applyLimits(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const { files, rejected } = selectUploadFiles([], Array.from(input.files ?? []), { accept, multiple, maxFiles, maxSize })
    rejection = uploadRejectionMessage(rejected, i18n.current)
    if (rejected.length) syncUploadInput(input, files)
  }
</script>

<div
  class="upload-wrapper"
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={error ? 'true' : undefined}
>
  {#if label}
    <label for={fieldId} class="upload-label">{label}</label>
  {/if}

  <div
    class="upload-dropzone"
    data-disabled={disabled ? 'true' : undefined}
  >
    <input
        bind:this={inputRef}
        id={fieldId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={mergeAriaIds(ariaDescribedby, description ? `${fieldId}-description` : undefined, hint || accept ? `${fieldId}-hint` : undefined, maxSize ? `${fieldId}-size` : undefined, error ? `${fieldId}-error` : undefined)}
        aria-invalid={!!error || undefined}
      type="file"
      {name}
      {accept}
      {multiple}
      {disabled}
      {required}
      onchange={applyLimits}
    />
    <svg
      aria-hidden="true"
      class="upload-dropzone-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z"
      />
    </svg>
    <p class="upload-dropzone-text">{placeholder ?? i18n.t('upload.placeholder', 'Drop files here or click to browse')}</p>
    {#if hint || accept}
      <p class="upload-dropzone-hint" id="{fieldId}-hint">{hint ?? accept}</p>
    {/if}
    {#if maxSize}
      <p class="upload-dropzone-hint" id="{fieldId}-size">{i18n.t('upload.maxSize', 'Max size: {size}', { size: formatLocalizedFileSize(maxSize, i18n.locale) })}</p>
    {/if}
  </div>

  {#if description}
    <p class="upload-description" id={`${fieldId}-description`}>{description}</p>
  {/if}
  {#if error}
    <p class="upload-error-message" id={`${fieldId}-error`}>{error}</p>
  {/if}
</div>
