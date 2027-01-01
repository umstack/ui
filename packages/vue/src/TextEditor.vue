<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { TextEditorProps } from './text-editor-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/text-editor'

const props = withDefaults(defineProps<TextEditorProps>(), {
  variant: 'bordered',
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-text-editor`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new TextEditorState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncTextEditor(rootRef.value, view.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectTextEditor(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="text-editor"
    :data-variant="variant"
    :data-disabled="view.disabled ? 'true' : undefined"
    :data-readonly="view.readOnly ? 'true' : undefined"
    :data-required="view.required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" class="text-editor-label">{{ label }}</label>
    <div class="text-editor-frame">
      <div class="text-editor-toolbar" role="toolbar" :aria-label="view.labels.toolbar">
        <button
          v-for="item in view.toolbar"
          :key="item.feature"
          type="button"
          class="text-editor-tool"
          :data-editor-feature="item.feature"
          :disabled="item.disabled"
          :aria-disabled="item.unavailable ? 'true' : undefined"
          :tabindex="item.tabIndex"
          :aria-label="item.label"
          :aria-pressed="item.toggle ? item.active : undefined"
          :title="item.shortcut ? `${item.label} (${item.shortcut})` : item.label"
        >
          {{ item.shortText }}
        </button>
      </div>
      <div class="text-editor-link-bar" role="region" :aria-label="view.labels.linkPanel" :hidden="!view.linkDialog.open">
        <div class="text-editor-link-field">
          <label :for="`${id}-link-url`" class="text-editor-link-label">{{ view.labels.linkUrl }}</label>
          <input
            :id="`${id}-link-url`"
            type="text"
            inputmode="url"
            autocomplete="off"
            class="text-editor-link-input text-editor-link-url"
            :placeholder="view.labels.linkUrlPlaceholder"
            :aria-invalid="view.linkDialog.error ? 'true' : undefined"
            :aria-describedby="view.linkDialog.error ? view.linkDialog.errorId : undefined"
          />
        </div>
        <div class="text-editor-link-field">
          <label :for="`${id}-link-text`" class="text-editor-link-label">{{ view.labels.linkText }}</label>
          <input :id="`${id}-link-text`" type="text" class="text-editor-link-input text-editor-link-text" :placeholder="view.labels.linkTextPlaceholder" />
        </div>
        <div class="text-editor-link-actions">
          <button type="button" class="text-editor-link-button" data-editor-link-action="apply">{{ view.labels.linkApply }}</button>
          <button type="button" class="text-editor-link-button" data-editor-link-action="remove" :hidden="!view.linkDialog.editingExisting">{{ view.labels.linkRemove }}</button>
          <button type="button" class="text-editor-link-button" data-editor-link-action="cancel">{{ view.labels.linkCancel }}</button>
        </div>
        <p :id="view.linkDialog.errorId" class="text-editor-link-error" role="alert" :hidden="!view.linkDialog.error">{{ view.linkDialog.error }}</p>
      </div>
      <div
        :id="`${id}-surface`"
        class="text-editor-surface"
        role="textbox"
        aria-multiline="true"
        :contenteditable="view.locked ? 'false' : 'true'"
        :tabindex="view.disabled ? -1 : 0"
        :data-placeholder="view.placeholder"
        :aria-placeholder="view.placeholder || undefined"
        :data-empty="view.empty ? 'true' : 'false'"
        :aria-label="view.surfaceLabel"
        :aria-labelledby="view.surfaceLabelledby"
        :aria-describedby="view.describedBy"
        :aria-readonly="view.readOnly ? 'true' : undefined"
        :aria-disabled="view.disabled ? 'true' : undefined"
        :aria-required="view.required ? 'true' : undefined"
        :aria-invalid="view.error ? 'true' : undefined"
      />
    </div>
    <div class="text-editor-footer">
      <div class="text-editor-helper">
        <p v-if="description" :id="`${id}-description`" class="text-editor-description">{{ description }}</p>
        <p :id="`${id}-error`" class="text-editor-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
      </div>
      <span class="text-editor-count">{{ view.characterSummary }}</span>
    </div>
    <input
      type="text"
      class="text-editor-validity"
      tabindex="-1"
      aria-hidden="true"
      :readonly="view.readOnly"
      :required="view.behavior === 'native' && view.required"
      :disabled="view.disabled"
      :value="view.empty ? '' : 'ok'"
    />
    <input type="hidden" class="text-editor-value" :name="name" :value="view.value" :disabled="view.disabled" />
    <p class="text-editor-status" role="status">{{ view.status }}</p>
  </div>
</template>
