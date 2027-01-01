<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
  import type { SurveyGridOptions } from '@umstack/core'
  import type { SurveyGridProps } from './survey-grid.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/survey-grid'

  let {
    questions,
    scale,
    value,
    defaultValue,
    name,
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
  }: SurveyGridProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-survey-grid`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): SurveyGridOptions {
    return {
      questions,
      scale,
      value,
      defaultValue,
      name,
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

  const fieldState = new SurveyGridState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncSurveyGrid(root, view)
  })

  onMount(() => connectSurveyGrid(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('survey-grid', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="survey-grid-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="survey-grid-description">{description}</p>
  {/if}
  <table class="survey-grid-table">
    <thead class="survey-grid-head">
      <tr>
        <th scope="col">{view.questionColumnLabel}</th>
        {#each view.scale as opt (opt.value)}
          <th scope="col">{opt.label}</th>
        {/each}
      </tr>
    </thead>
    <tbody class="survey-grid-body">
      {#each view.rows as row (row.id)}
        <tr class="survey-grid-row" data-question-row={row.id}>
          <th scope="row" class="survey-grid-question">
            {row.label}
            {#if row.description}<span class="survey-grid-question-desc">{row.description}</span>{/if}
          </th>
          {#each row.cells as cell (cell.value)}
            <td class="survey-grid-cell">
              <label for={cell.id} class="survey-grid-choice">
                <input
                  id={cell.id}
                  type="radio"
                  name={cell.inputName}
                  value={cell.value}
                  class="survey-grid-radio"
                  data-question-id={cell.questionId}
                  checked={cell.checked}
                  disabled={cell.disabled}
                  required={view.behavior === 'native' && cell.required}
                  aria-label={cell.ariaLabel}
                />
                <span class="survey-grid-mobile-label">{cell.scaleLabel}</span>
              </label>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  <p id={`${id}-error`} class="survey-grid-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="survey-grid-status" role="status">{view.status}</p>
</fieldset>
