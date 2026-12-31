<script lang="ts">
  import { RichSelectController } from '@umstack/core'
  import type { RichSelectOptions } from '@umstack/core'
  import type { RichSelectProps } from './rich-select.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/rich-select'

  let {
    options, selectionMode, selectedKeys, defaultSelectedKeys, searchable, clearable, maxShown, loading,
    name, label, placeholder, description, errorMessage, required, disabled, readOnly, validationBehavior,
    variant, size, radius, fullWidth, locale, labels, i18n, onSelectionChange, onOpenChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    class: className, ...rest
  }: RichSelectProps = $props()

  let root: HTMLElement
  const config: RichSelectOptions = $derived({
    options, selectionMode, selectedKeys, defaultSelectedKeys, searchable, clearable, maxShown, loading,
    name, label, placeholder, description, errorMessage, required, disabled, readOnly, validationBehavior,
    variant, size, radius, fullWidth, locale, labels, i18n, onSelectionChange, onOpenChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  })
  const view = useView(() => root, () => config, RichSelectController)
</script>

<div {...rest} {...view.attributes} bind:this={root} class={['catalog-picker rich-select', className]}><ViewContent nodes={view.children} /></div>
