<script lang="ts">
  import { RangeSliderController } from '@umstack/core'
  import type { RangeSliderOptions } from '@umstack/core'
  import type { RangeSliderProps } from './range-slider.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/range-slider'

  let {
    value, defaultValue, min, max, step, minDistance, startName, endName, label, description, showValue, formatOptions,
    color, size, disabled, locale, labels, i18n, onValueChange, onValueCommit,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    class: className, ...rest
  }: RangeSliderProps = $props()

  let root: HTMLElement
  const options: RangeSliderOptions = $derived({
    value, defaultValue, min, max, step, minDistance, startName, endName, label, description, showValue, formatOptions,
    color, size, disabled, locale, labels, i18n, onValueChange, onValueCommit,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  })
  const view = useView(() => root, () => options, RangeSliderController)
</script>

<div {...rest} {...view.attributes} bind:this={root} class={['slider range-slider', className]}><ViewContent nodes={view.children} /></div>
