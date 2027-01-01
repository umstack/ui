<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
  import type { RepeatableRowsOptions } from '@umstack/core'
  import type { RepeatableRowsProps } from './repeatable-rows.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/repeatable-rows'

  let {
    fields,
    value,
    defaultValue,
    name,
    minRows,
    maxRows,
    allowDuplicate = true,
    allowReorder = true,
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
    renderRow,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: RepeatableRowsProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-repeatable-rows`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): RepeatableRowsOptions {
    return {
      fields,
      value,
      defaultValue,
      name,
      minRows,
      maxRows,
      allowDuplicate,
      allowReorder,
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

  const fieldState = new RepeatableRowsState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncRepeatableRows(root, view)
  })

  onMount(() => connectRepeatableRows(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('repeatable-rows', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="repeatable-rows-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="repeatable-rows-description">{description}</p>
  {/if}
  <div class="repeatable-rows-list">
    {#if view.rows.length === 0}
      <p class="repeatable-rows-empty">{view.emptyText}</p>
    {:else}
      {#each view.rows as row (row.key)}
        <div class="repeatable-row" role="group" aria-labelledby={row.labelId} data-row-key={row.key} data-row-index={row.index}>
          <div class="repeatable-row-header">
            <span id={row.labelId} class="repeatable-row-title">{row.label}</span>
            {#if !readOnly}
              <div class="repeatable-row-actions">
                {#if allowReorder}
                  <button type="button" class="repeatable-row-btn" data-repeatable-action="up" data-row-index={row.index} aria-label={row.moveUpLabel} disabled={!row.canMoveUp}>↑</button>
                  <button type="button" class="repeatable-row-btn" data-repeatable-action="down" data-row-index={row.index} aria-label={row.moveDownLabel} disabled={!row.canMoveDown}>↓</button>
                {/if}
                {#if allowDuplicate}
                  <button type="button" class="repeatable-row-btn" data-repeatable-action="duplicate" data-row-index={row.index} aria-label={row.duplicateLabel} disabled={!row.canDuplicate}>{row.duplicateText}</button>
                {/if}
                <button type="button" class="repeatable-row-btn" data-repeatable-action="remove" data-row-index={row.index} aria-label={row.removeLabel} disabled={!row.canRemove}>{row.removeText}</button>
              </div>
            {/if}
          </div>
          <div class="repeatable-row-fields">
            {#if renderRow}
              {@render renderRow(row)}
            {:else}
              {#each row.fields as item (item.fieldName)}
                <div class="repeatable-field">
                  <label for={item.id} class="repeatable-field-label">{item.label}</label>
                  {#if item.type === 'select'}
                    <select
                      id={item.id}
                      name={item.name}
                      class="repeatable-field-control"
                      data-row-index={row.index}
                      data-field-name={item.fieldName}
                      value={item.value}
                      disabled={disabled || readOnly}
                      required={item.required}
                      aria-required={item.ariaRequired ? 'true' : undefined}
                      aria-invalid={item.error ? 'true' : undefined}
                      aria-describedby={item.describedBy}
                    >
                      {#each item.options as opt (opt.value)}
                        <option value={opt.value}>{opt.label}</option>
                      {/each}
                    </select>
                  {:else}
                    <input
                      id={item.id}
                      type={item.type}
                      name={item.name}
                      class="repeatable-field-control"
                      data-row-index={row.index}
                      data-field-name={item.fieldName}
                      value={item.value}
                      placeholder={item.placeholder}
                      autocomplete={item.autocomplete as never}
                      min={item.min}
                      max={item.max}
                      step={item.step}
                      {disabled}
                      readonly={readOnly}
                      required={item.required}
                      aria-required={item.ariaRequired ? 'true' : undefined}
                      aria-invalid={item.error ? 'true' : undefined}
                      aria-describedby={item.describedBy}
                    />
                  {/if}
                  {#if item.type === 'select' && readOnly && !disabled}
                    <input type="hidden" name={item.name} value={item.value} />
                  {/if}
                  {#if item.error}
                    <span id={`${item.id}-error`} class="repeatable-field-error">{item.error}</span>
                  {/if}
                </div>
              {/each}
            {/if}
          </div>
        </div>
      {/each}
    {/if}
  </div>
  {#if view.limitText}
    <p class="repeatable-rows-limit">{view.limitText}</p>
  {/if}
  {#if !readOnly}
    <button type="button" class="repeatable-rows-add" data-repeatable-action="add" disabled={!view.canAdd}>
      {view.addLabel}
    </button>
  {/if}
  <p id={`${id}-error`} class="repeatable-rows-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="repeatable-rows-status" role="status">{view.status}</p>
  <input type="text" class="repeatable-rows-sentinel" tabindex={-1} aria-hidden="true" {disabled} />
</fieldset>
