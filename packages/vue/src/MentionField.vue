<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type { MentionItem, MentionMatch } from '@umstack/core'
import type { MentionFieldProps } from './pickers-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/mention-field'

const props = withDefaults(defineProps<MentionFieldProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string, mentions: MentionMatch[]]
  select: [item: MentionItem]
}>()

const id = `${useId()}-mention-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new MentionFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncMentionField(rootRef.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectMentionField(rootRef.value!, state, {
    onValueChange: (value, mentions) => {
      emit('update:value', value)
      emit('valueChange', value, mentions)
    },
    onSelect: item => emit('select', item),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="mention-field"
    :data-variant="variant"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-input`" class="mention-field-label">{{ label }}</label>
    <div class="mention-field-control">
      <textarea
        :id="`${id}-input`"
        class="mention-field-input"
        :name="name"
        :rows="view.rows"
        :value="view.value"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readOnly"
        :required="view.behavior === 'native' && required"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        :aria-expanded="view.expanded"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="view.activeId"
        :aria-label="view.inputLabel"
        :aria-labelledby="view.inputLabelledby"
        :aria-describedby="view.describedBy"
        :aria-invalid="view.error ? 'true' : undefined"
        :aria-required="view.behavior === 'aria' && required ? 'true' : undefined"
      />
    </div>
    <div :id="`${id}-popup`" class="mention-field-popup" popover="manual" :hidden="!view.open">
      <div :id="`${id}-list`" class="mention-field-list" role="listbox" :aria-label="view.labels.suggestions" :hidden="!view.expanded">
        <div
          v-for="entry in view.entries"
          :key="entry.value"
          :id="entry.id"
          class="mention-field-option"
          role="option"
          :aria-selected="entry.active"
          :aria-disabled="entry.disabled || undefined"
          :data-value="entry.value"
          :data-active="entry.active ? 'true' : undefined"
        >
          <span class="mention-field-option-main">
            <span class="mention-field-option-label">{{ entry.label }}</span>
            <span v-if="entry.description" class="mention-field-option-description">{{ entry.description }}</span>
          </span>
          <span class="mention-field-option-handle" dir="ltr">{{ entry.handleText }}</span>
        </div>
      </div>
      <p class="mention-field-empty" :hidden="!view.message">{{ view.message }}</p>
    </div>
    <input type="hidden" class="mention-field-mentions" :name="mentionsName" :value="view.mentionsJson" :disabled="disabled" />
    <p v-if="description" :id="`${id}-description`" class="mention-field-description">{{ description }}</p>
    <p :id="`${id}-error`" class="mention-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="mention-field-status" role="status">{{ view.status }}</p>
  </div>
</template>
