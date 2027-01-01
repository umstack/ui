<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type { TagInputRejection } from '@umstack/core'
import type { TagInputProps } from './tag-input-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/tag-input'

const props = withDefaults(defineProps<TagInputProps>(), {
  variant: 'flat',
  color: 'default',
  size: 'md',
  addOnBlur: true,
})
const emit = defineEmits<{
  'update:value': [value: string[]]
  valueChange: [value: string[]]
  reject: [rejected: TagInputRejection[]]
}>()

const id = `${useId()}-tag-input`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new TagInputState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncTagInput(rootRef.value, view.value, props.name, !!props.disabled) }

onMounted(() => {
  applyView()
  disconnect = connectTagInput(rootRef.value!, state, {
    name: () => props.name,
    disabled: () => !!props.disabled,
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onReject: rejected => emit('reject', rejected),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="tag-input"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :for="`${id}-input`" class="tag-input-label">{{ label }}</label>
    <div class="tag-input-box">
      <ul class="tag-input-list" :aria-label="view.listLabel">
        <li v-for="tag in view.tags" :key="`${tag.index}-${tag.value}`" class="tag-input-tag">
          <span class="tag-input-tag-text">{{ tag.value }}</span>
          <button
            v-if="!readOnly"
            type="button"
            class="tag-input-remove"
            :data-tag-index="tag.index"
            :aria-label="tag.removeLabel"
            :disabled="disabled"
          >
            <svg class="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="xIcon" />
            </svg>
          </button>
        </li>
      </ul>
      <input
        :id="`${id}-input`"
        type="text"
        class="tag-input-input"
        autocomplete="off"
        :value="view.draft"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readOnly"
        :required="view.behavior === 'native' && required && view.values.length === 0"
        :aria-required="view.behavior === 'aria' && required ? 'true' : undefined"
        :aria-label="view.inputLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="view.describedBy"
        :aria-invalid="view.error ? 'true' : undefined"
      />
    </div>
    <div class="tag-input-helper">
      <p v-if="description" :id="`${id}-description`" class="tag-input-description">{{ description }}</p>
      <p :id="`${id}-error`" class="tag-input-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="tag-input-status" role="status">{{ view.status }}</p>
    <span class="tag-input-values" hidden />
  </div>
</template>
