<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SettingsListController, SettingsListState, type SettingsListOptions } from '@umstack/core'
  import type { SettingsListProps } from './settings-list.js'
  import '@umstack/core/css/settings-list'

  let {
    items, values, defaultValues, title, headingLevel, description, ariaLabel, divided, variant, size,
    disabled, readOnly, disableAnimation, onItemChange, onValuesChange, class: className, ...rest
  }: SettingsListProps = $props()

  const id = $props.id()
  const options: SettingsListOptions = $derived({
    items, values, defaultValues, title, headingLevel, description, ariaLabel, divided, variant, size, disabled, readOnly,
  })
  const listState = new SettingsListState(`${id}-settings`, untrack(() => options))
  let version = $state(0)
  let root: HTMLElement
  let controller: SettingsListController | undefined

  const view = $derived.by(() => {
    version
    listState.sync(options)
    return listState.view
  })

  $effect(() => {
    view
    untrack(() => controller?.update())
  })

  onMount(() => {
    controller = new SettingsListController(root, listState, {
      handlers: () => ({ onItemChange, onValuesChange }),
      render: () => { version++ },
    })
    return () => controller?.dispose()
  })
</script>

<section
  aria-label={view.ariaLabel}
  aria-labelledby={view.labelledBy}
  aria-describedby={view.describedBy}
  {...rest}
  bind:this={root}
  class={['settings-list', className]}
  data-variant={view.variant}
  data-size={view.size}
  data-divided={view.divided ? '' : undefined}
  data-disabled={disabled ? '' : undefined}
  data-disable-animation={disableAnimation ? '' : undefined}
>
  {#if view.title || view.description}
    <div class="settings-list-header">
      {#if view.title}
        <svelte:element this={`h${view.headingLevel}`} id={view.titleId} class="settings-list-title">{view.title}</svelte:element>
      {/if}
      {#if view.description}
        <p id={view.descriptionId} class="settings-list-description">{view.description}</p>
      {/if}
    </div>
  {/if}
  <!-- svelte-ignore a11y_no_redundant_roles -->
  <ul class="settings-list-items" role="list">
    {#each view.rows as row (row.id)}
      <li
        class="settings-list-row"
        data-item-id={row.id}
        data-disabled={row.disabled ? '' : undefined}
        data-readonly={row.readOnly ? '' : undefined}
      >
        <div class="settings-list-info">
          {#if row.isSwitch}
            <label for={row.inputId} class="settings-list-label">{row.label}</label>
          {:else}
            <span class="settings-list-label">{row.label}</span>
          {/if}
          {#if row.description}
            <span id={row.descriptionId} class="settings-list-item-description">{row.description}</span>
          {/if}
        </div>
        <div class="settings-list-trailing">
          {#if row.value}
            <span id={row.valueId} class="settings-list-value">{row.value}</span>
          {/if}
          {#if row.isSwitch}
            <span class="settings-list-switch">
              <!-- The controller owns the live value. -->
              <input
                id={row.inputId}
                type="checkbox"
                role="switch"
                class="settings-list-switch-input"
                name={row.name}
                value={row.formValue}
                checked={row.checked}
                disabled={row.disabled}
                aria-readonly={row.readOnly ? 'true' : undefined}
                aria-describedby={row.describedBy}
              />
              <span class="settings-list-switch-track" aria-hidden="true"><span class="settings-list-switch-thumb"></span></span>
            </span>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
</section>
