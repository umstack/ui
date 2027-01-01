<script lang="ts">
  import { EditableTextController } from '@umstack/core'
  import type { EditableTextOptions } from '@umstack/core'
  import type { EditableTextProps } from './editable-text.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/editable-text'

  let {
    value, defaultValue, editing, name, label, description, errorMessage, placeholder, maxLength, required, disabled,
    readOnly, blurBehavior, labels, i18n, onSave, onValueChange, onEditingChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    class: className, ...rest
  }: EditableTextProps = $props()

  let root: HTMLElement
  const options: EditableTextOptions = $derived({
    value, defaultValue, editing, name, label, description, errorMessage, placeholder, maxLength, required, disabled,
    readOnly, blurBehavior, labels, i18n, onSave, onValueChange, onEditingChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  })
  const view = useView(() => root, () => options, EditableTextController)
</script>

<span {...rest} {...view.attributes} bind:this={root} class={['editable-text', className]}><ViewContent nodes={view.children} /></span>
