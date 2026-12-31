<script setup lang="ts">
import { useId } from 'vue'
import { ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import type { ExpandableTextProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const view = useView<ExpandableTextProps, ExpandableTextOptions>(props, {
  onExpandedChange(expanded) {
    emit('update:expanded', expanded)
    emit('expandedChange', expanded)
  },
}, ExpandableTextController, options => expandableTextView(options, id))
</script>

<template>
  <ViewRoot :binding="view" tag="div" class="expandable-text" />
</template>
