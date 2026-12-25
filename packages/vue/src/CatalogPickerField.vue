<script setup lang="ts" generic="TOptions extends CatalogPickerOptions">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { CatalogPickerState, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type { CatalogPickerConfig, CatalogPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

const props = withDefaults(defineProps<{
  config: CatalogPickerConfig<TOptions>
  options: TOptions
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
}>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
})

const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  openChange: [open: boolean]
}>()

const prefix = props.config.prefix
const id = `${useId()}-${prefix}`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new CatalogPickerState(id, props.config, props.options)

const view = computed(() => {
  version.value
  state.sync(props.options)
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncCatalogPicker(rootRef.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectCatalogPicker(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onOpenChange: open => emit('openChange', open),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    :class="prefix"
    :data-variant="variant"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="options.disabled ? 'true' : undefined"
    :data-required="options.required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="options.label" :id="`${id}-label`" :for="`${id}-trigger`" :class="`${prefix}-label`">{{ options.label }}</label>
    <div :class="`${prefix}-control`">
      <button
        type="button"
        :id="`${id}-trigger`"
        :class="`${prefix}-trigger`"
        :disabled="view.locked"
        :data-empty="view.empty ? 'true' : undefined"
        aria-haspopup="dialog"
        :aria-expanded="view.open"
        :aria-controls="`${id}-popup`"
        :aria-label="view.triggerLabel"
        :aria-labelledby="view.triggerLabelledby"
        :aria-describedby="view.describedBy"
      >
        <span :class="`${prefix}-trigger-main`">
          <span v-if="view.selected?.badge" :class="`${prefix}-badge`" aria-hidden="true">{{ view.selected.badge }}</span>
          <span>{{ view.displayText }}</span>
        </span>
        <span v-if="view.selected?.trailing" :class="`${prefix}-code`" :dir="view.selected.trailingDir ?? 'ltr'">{{ view.selected.trailing }}</span>
        <svg :class="`${prefix}-chevron`" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <button v-if="view.showClear" type="button" :class="`${prefix}-clear`" :aria-label="view.labels.clear">×</button>
      <input
        type="text"
        :class="`${prefix}-value`"
        :name="name"
        :value="view.value"
        :disabled="options.disabled"
        :required="view.behavior === 'native' && options.required"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
      />
    </div>
    <div :id="`${id}-popup`" :class="`${prefix}-popup`" popover="manual" role="dialog" :aria-label="view.labels.field" :hidden="!view.open">
      <input
        type="text"
        :class="`${prefix}-search`"
        role="combobox"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        :aria-expanded="view.entries.length > 0"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="view.activeId"
        :aria-label="view.labels.search"
        :placeholder="view.labels.search"
      />
      <div :id="`${id}-list`" :class="`${prefix}-list`" role="listbox" :aria-label="view.labels.field" :hidden="!view.entries.length">
        <div
          v-for="entry in view.entries"
          :key="entry.value"
          :id="entry.id"
          :class="`${prefix}-option`"
          role="option"
          :aria-selected="entry.selected"
          :aria-disabled="entry.disabled || undefined"
          :data-value="entry.value"
          :data-active="entry.active ? 'true' : undefined"
        >
          <span v-if="entry.badge" :class="`${prefix}-badge`" aria-hidden="true">{{ entry.badge }}</span>
          <span v-if="entry.secondary" :class="`${prefix}-option-text`">
            <span :class="`${prefix}-option-label`">{{ entry.label }}</span>
            <span :class="`${prefix}-secondary`" :lang="entry.secondaryLang" :dir="entry.secondaryLang ? 'auto' : undefined">{{ entry.secondary }}</span>
          </span>
          <span v-else :class="`${prefix}-option-label`">{{ entry.label }}</span>
          <span v-if="entry.trailing" :class="`${prefix}-code`" :dir="entry.trailingDir ?? 'ltr'">{{ entry.trailing }}</span>
        </div>
      </div>
      <p :class="`${prefix}-empty`" aria-hidden="true" :hidden="view.entries.length > 0">{{ view.labels.empty }}</p>
    </div>
    <p v-if="options.description" :id="`${id}-description`" :class="`${prefix}-description`">{{ options.description }}</p>
    <p :id="`${id}-error`" :class="`${prefix}-error`" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p :class="`${prefix}-status`" role="status">{{ view.status }}</p>
  </div>
</template>
