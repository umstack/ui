<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, useId } from 'vue'
import { EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type { EmojiSkinTone } from '@umstack/core'
import type { EmojiPickerProps } from './pickers-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/emoji-picker'

const props = withDefaults(defineProps<EmojiPickerProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  recentChange: [recent: string[]]
  skinToneChange: [tone: EmojiSkinTone]
}>()

const id = `${useId()}-emoji-picker`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new EmojiPickerState(id, { ...props, i18n: props.i18n ?? i18n.value })
let controller: EmojiPickerController | undefined

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

onMounted(() => {
  controller = new EmojiPickerController(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onRecentChange: recent => emit('recentChange', recent),
    onSkinToneChange: tone => emit('skinToneChange', tone),
    render: () => { version.value++ },
  })
  controller.connect()
})
onUpdated(() => controller?.sync())
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="emoji-picker"
    :data-variant="variant"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="view.inline ? undefined : `${id}-trigger`" class="emoji-picker-label">{{ label }}</label>
    <div v-if="!view.inline" class="emoji-picker-control">
      <button
        type="button"
        :id="`${id}-trigger`"
        class="emoji-picker-trigger"
        role="combobox"
        :disabled="disabled"
        :data-empty="view.empty ? 'true' : undefined"
        aria-haspopup="dialog"
        :aria-expanded="view.open"
        :aria-controls="`${id}-panel`"
        :aria-label="view.triggerLabel"
        :aria-labelledby="view.triggerLabelledby"
        :aria-describedby="view.describedBy"
        :aria-required="required || undefined"
        :aria-readonly="readOnly || undefined"
        :aria-invalid="view.error ? 'true' : undefined"
      >
        {{ view.displayText }}
      </button>
      <button v-if="view.showClear" type="button" class="emoji-picker-clear" :aria-label="view.labels.clear">×</button>
    </div>
    <div
      :id="`${id}-panel`"
      class="emoji-picker-panel"
      :popover="view.inline ? undefined : 'manual'"
      :role="view.inline ? 'group' : 'dialog'"
      :aria-label="view.triggerLabel ?? view.labels.field"
      :aria-labelledby="view.triggerLabelledby"
      :aria-describedby="view.inline ? view.describedBy : undefined"
      :hidden="!view.inline && !view.open"
    />
    <input
      type="text"
      class="emoji-picker-value"
      :name="name"
      :value="view.value"
      :disabled="disabled"
      :required="view.behavior === 'native' && required"
      tabindex="-1"
      aria-hidden="true"
      autocomplete="off"
    />
    <p v-if="description" :id="`${id}-description`" class="emoji-picker-description">{{ description }}</p>
    <p :id="`${id}-error`" class="emoji-picker-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="emoji-picker-status" role="status">{{ view.status }}</p>
  </div>
</template>
