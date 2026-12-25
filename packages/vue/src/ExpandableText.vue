<script setup lang="ts">
import { useId } from 'vue'
import { ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import type { ExpandableTextProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/expandable-text'

const props = withDefaults(defineProps<ExpandableTextProps>(), {
  expanded: undefined,
  defaultExpanded: undefined,
})
const emit = defineEmits<{
  'update:expanded': [expanded: boolean]
  expandedChange: [expanded: boolean]
}>()
const id = useId()
const { view, setRoot } = useView<ExpandableTextProps, ExpandableTextOptions>(props, {
  onExpandedChange(expanded) {
    emit('update:expanded', expanded)
    emit('expandedChange', expanded)
  },
}, options => expandableTextView(options, id), ExpandableTextController)
</script>

<template>
  <div :ref="setRoot" class="expandable-text" v-bind="view.attributes"><ViewContent :nodes="view.children" /></div>
</template>
