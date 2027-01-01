<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { ReactionBarController, ReactionBarState, type ReactionItem, type ReactionOption } from '@umstack/core'
import type { ReactionBarProps } from './small-display-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/reaction-bar'

const props = withDefaults(defineProps<ReactionBarProps>(), {
  allowAdd: undefined,
})
const emit = defineEmits<{
  toggle: [item: ReactionItem, reactions: ReactionItem[]]
  add: [option: ReactionOption, reactions: ReactionItem[]]
  'update:reactions': [reactions: ReactionItem[]]
  reactionsChange: [reactions: ReactionItem[]]
}>()

const root = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new ReactionBarState(`${useId()}-reactions`, { ...props, i18n: props.i18n ?? i18n.value })
let controller: ReactionBarController | undefined

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

onMounted(() => {
  controller = new ReactionBarController(root.value!, state, {
    handlers: () => ({
      onToggle: (item, next) => emit('toggle', item, next),
      onAdd: (option, next) => emit('add', option, next),
      onReactionsChange: next => {
        emit('update:reactions', next)
        emit('reactionsChange', next)
      },
    }),
    render: () => { version.value++ },
  })
})
onUpdated(() => controller?.update())
onUnmounted(() => controller?.dispose())
</script>

<template>
  <div
    ref="root"
    class="reaction-bar"
    role="group"
    :aria-label="view.groupLabel"
    :data-size="view.size"
    :data-disabled="view.disabled ? '' : undefined"
  >
    <span v-for="chip in view.chips" :key="chip.id" class="reaction-chip-wrapper">
      <button
        type="button"
        class="reaction-chip"
        :data-reaction-id="chip.id"
        :aria-pressed="chip.pressed"
        :aria-label="chip.label"
        :aria-describedby="chip.people ? chip.tooltipId : undefined"
        :disabled="chip.disabled"
      >
        <span class="reaction-chip-emoji" aria-hidden="true">{{ chip.emoji }}</span>
        <span class="reaction-chip-count" aria-hidden="true">{{ chip.count }}</span>
      </button>
      <span v-if="chip.people" :id="chip.tooltipId" role="tooltip" class="reaction-chip-tooltip">{{ chip.people }}</span>
    </span>
    <span v-if="view.canAdd" class="reaction-bar-add-wrapper">
      <button
        type="button"
        class="reaction-bar-add"
        :aria-label="view.addLabel"
        :aria-expanded="view.pickerOpen"
        :aria-controls="view.pickerId"
        :disabled="view.disabled"
      >
        <span aria-hidden="true">+</span>
      </button>
      <span
        :id="view.pickerId"
        role="group"
        class="reaction-bar-picker"
        :aria-label="view.pickerLabel"
        :hidden="!view.pickerOpen"
      >
        <button
          v-for="option in view.options"
          :key="option.id"
          type="button"
          class="reaction-picker-option"
          :data-reaction-id="option.id"
          :aria-label="option.label"
          :aria-pressed="option.pressed"
          :title="option.label"
          :disabled="option.disabled"
        >{{ option.emoji }}</button>
      </span>
    </span>
  </div>
</template>
