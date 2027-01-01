<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { MarkdownEditorMode } from '@umstack/core'
import type { MarkdownEditorProps } from './markdown-editor-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/markdown-editor'

const props = defineProps<MarkdownEditorProps>()
const emit = defineEmits<{
  'update:value': [value: string]
  'update:mode': [mode: MarkdownEditorMode]
  valueChange: [value: string]
  modeChange: [mode: MarkdownEditorMode]
}>()

const id = `${useId()}-markdown-editor`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new MarkdownEditorState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncMarkdownEditor(rootRef.value, view.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectMarkdownEditor(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onModeChange: mode => {
      emit('update:mode', mode)
      emit('modeChange', mode)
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
    class="markdown-editor"
    :data-mode="view.mode"
    :data-disabled="view.disabled ? 'true' : undefined"
    :data-required="view.required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-textarea`" class="markdown-editor-label">{{ label }}</label>
    <div class="markdown-editor-frame">
      <div class="markdown-editor-header">
        <div class="markdown-editor-toolbar" role="toolbar" :aria-label="view.labels.toolbar">
          <button
            v-for="tool in view.tools"
            :key="tool.action"
            type="button"
            class="markdown-editor-tool"
            :data-markdown-action="tool.action"
            :disabled="tool.disabled"
            :tabindex="tool.tabIndex"
            :aria-label="tool.label"
            :title="tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label"
          >
            {{ tool.shortText }}
          </button>
        </div>
        <div class="markdown-editor-modes" role="group" :aria-label="view.labels.modeGroup">
          <button
            v-for="item in view.modes"
            :key="item.mode"
            type="button"
            class="markdown-editor-mode"
            :data-markdown-mode="item.mode"
            :disabled="view.disabled"
            :aria-pressed="item.active"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
      <div class="markdown-editor-panes">
        <div class="markdown-editor-pane markdown-editor-write-pane" :hidden="!view.showWrite">
          <textarea
            :id="`${id}-textarea`"
            class="markdown-editor-textarea"
            :name="name"
            :rows="view.rows"
            :placeholder="view.placeholder"
            :disabled="view.disabled"
            :readonly="view.readOnly"
            :required="view.behavior === 'native' && view.required"
            :maxlength="view.maxLength"
            :aria-label="view.textareaLabel"
            :aria-labelledby="view.textareaLabelledby"
            :aria-describedby="view.describedBy"
            :aria-required="view.behavior === 'aria' && view.required ? 'true' : undefined"
            :aria-invalid="view.error ? 'true' : undefined"
          >{{ state.initialValue }}</textarea>
        </div>
        <div class="markdown-editor-pane markdown-editor-preview-pane" role="region" :aria-label="view.labels.previewRegion" :hidden="!view.showPreview">
          <div class="markdown-editor-preview-content" />
        </div>
      </div>
    </div>
    <div class="markdown-editor-helper">
      <p v-if="description" :id="`${id}-description`" class="markdown-editor-description">{{ description }}</p>
      <p :id="`${id}-error`" class="markdown-editor-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="markdown-editor-status" role="status">{{ view.status }}</p>
  </div>
</template>
