<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CascadingSelectState, cls, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
  import type { CascadingSelectOptions } from '@umstack/core'
  import type { CascadingSelectProps } from './cascading-select.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/cascading-select'

  let {
    levels,
    value,
    defaultValue,
    name,
    loadLevel,
    labels,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: CascadingSelectProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-cascading-select`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): CascadingSelectOptions {
    return {
      levels,
      value,
      defaultValue,
      name,
      loadLevel,
      labels,
      i18n,
      required,
      disabled,
      readOnly,
      label,
      description,
      errorMessage,
      validationBehavior,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new CascadingSelectState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncCascadingSelect(root, view)
  })

  onMount(() => connectCascadingSelect(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('cascading-select', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="cascading-select-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="cascading-select-description">{description}</p>
  {/if}
  <div class="cascading-select-levels">
    {#each view.levels as level (level.id)}
      <div class="cascading-select-level" data-status={level.status}>
        <label for={level.selectId} class="cascading-select-level-label">{level.label}</label>
        <select
          id={level.selectId}
          name={level.hiddenValue === undefined ? level.name : undefined}
          class="cascading-select-control"
          data-level-index={level.index}
          value={level.value}
          disabled={level.selectDisabled}
          required={view.behavior === 'native' && level.required}
          aria-required={view.behavior === 'aria' && level.required ? 'true' : undefined}
          aria-busy={level.busy ? 'true' : undefined}
          aria-invalid={level.error ? 'true' : undefined}
        >
          <option value="">{level.placeholder}</option>
          {#each level.options as opt (opt.value)}
            <option value={opt.value} disabled={opt.disabled}>{opt.label}</option>
          {/each}
        </select>
        {#if level.error}
          <div class="cascading-select-level-error">
            <span class="cascading-select-level-error-text">{level.error}</span>
            <button
              type="button"
              class="cascading-select-retry"
              data-cascade-retry={level.index}
              disabled={disabled || readOnly}
            >
              {level.retryLabel}
            </button>
          </div>
        {/if}
        {#if level.emptyText}
          <span class="cascading-select-empty">{level.emptyText}</span>
        {/if}
        {#if level.hiddenValue !== undefined}
          <input type="hidden" name={level.name} value={level.hiddenValue} />
        {/if}
      </div>
    {/each}
  </div>
  <p id={`${id}-error`} class="cascading-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="cascading-select-status" role="status">{view.status}</p>
</fieldset>
