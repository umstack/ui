<script setup lang="ts">
import { reactive, toRef, toRefs } from 'vue'
import { RangeSliderController } from '@umstack/core'
import type { RangeSliderOptions } from '@umstack/core'
import type { RangeSliderProps } from './range-slider-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/range-slider'

const props = defineProps<RangeSliderProps>()
const emit = defineEmits<{
  'update:value': [value: [number, number]]
  valueChange: [value: [number, number]]
  valueCommit: [value: [number, number]]
}>()
// Vue knows these props by their camel-case names only.
const options = reactive({
  ...toRefs(props), 'aria-label': toRef(props, 'ariaLabel'), 'aria-labelledby': toRef(props, 'ariaLabelledby'), 'aria-describedby': toRef(props, 'ariaDescribedby'),
}) as RangeSliderOptions
const content = useView<RangeSliderOptions, RangeSliderOptions>(options, {
  onValueChange(value) { emit('update:value', value); emit('valueChange', value) },
  onValueCommit(value) { emit('valueCommit', value) },
}, RangeSliderController)
</script>

<template>
  <ViewRoot :binding="content" tag="div" class="slider range-slider" />
</template>
