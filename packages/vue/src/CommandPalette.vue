<script setup lang="ts">
import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { CommandPaletteController, CommandPaletteState, xIcon } from '@umstack/core'
import type { CommandItem, CommandPaletteOptions } from '@umstack/core'
import type { CommandPaletteProps } from './command-palette.js'
import { useI18n } from './i18n.js'

const props = withDefaults(defineProps<CommandPaletteProps>(), {
  // Vue turns absent boolean props into `false`, which would mean a controlled, closed palette.
  open: undefined,
  filter: undefined,
  closeOnSelect: true,
})
const emit = defineEmits<{
  'update:open': [open: boolean]
  openChange: [open: boolean]
  queryChange: [query: string]
  action: [value: string, item: CommandItem]
}>()
defineSlots<{ icon?: (props: { item: CommandItem }) => unknown }>()

const i18n = useI18n()
const state = new CommandPaletteState(`um-command-palette-${useId()}`, props.defaultOpen)
const version = ref(0)
const dialogRef = ref<HTMLDialogElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const lifecycle = new AbortController()
let controller: CommandPaletteController | undefined

const current = computed(() => {
  version.value
  const options: CommandPaletteOptions = {
    ...props,
    locale: props.locale ?? i18n.value.locale,
    i18n: props.i18n ?? i18n.value,
    onOpenChange: open => {
      emit('update:open', open)
      emit('openChange', open)
    },
    onQueryChange: query => emit('queryChange', query),
    onAction: (value, item) => emit('action', value, item),
  }
  return { options, view: state.view(options) }
})
const view = computed(() => current.value.view)

onMounted(() => {
  controller = new CommandPaletteController(
    state, { dialog: dialogRef.value!, input: inputRef.value!, list: listRef.value! }, () => { version.value++ },
  )
  controller.connect(lifecycle.signal)
  controller.commit(current.value.options)
})
watch(current, ({ options }) => { controller?.commit(options) }, { flush: 'post' })
onBeforeUnmount(() => {
  controller = undefined
  lifecycle.abort()
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal command-palette"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    data-size="xl"
    data-radius="lg"
    data-placement="top"
    data-shadow="lg"
    data-backdrop="opaque"
    data-scroll-behavior="inside"
    :data-disable-animation="disableAnimation ? '' : undefined"
  >
    <div class="command-palette-header">
      <svg class="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" /></svg>
      <input
        ref="inputRef"
        class="command-palette-input"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="go"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        :aria-label="view.label"
        :aria-controls="view.listId"
        :aria-expanded="view.total > 0"
        :aria-activedescendant="view.active?.id"
        :placeholder="view.placeholder"
      />
      <span v-if="view.loading" class="spinner" data-size="sm" aria-hidden="true" />
      <button type="button" class="command-palette-close" :aria-label="view.closeLabel" data-dialog-close>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path :d="xIcon" /></svg>
      </button>
    </div>
    <div
      :id="view.listId"
      ref="listRef"
      class="command-palette-list"
      role="listbox"
      :aria-label="view.label"
      :aria-busy="view.loading"
      :hidden="!view.total"
    >
      <div
        v-for="{ section, entries } in view.groups"
        :key="section"
        class="command-palette-group"
        :role="section ? 'group' : undefined"
        :aria-label="section || undefined"
      >
        <div v-if="section" class="command-palette-heading" aria-hidden="true">{{ section }}</div>
        <div
          v-for="entry in entries"
          :id="entry.id"
          :key="entry.id"
          class="command-palette-item"
          role="option"
          :aria-describedby="entry.descriptionId"
          :aria-keyshortcuts="entry.ariaKeyShortcuts"
          :aria-selected="entry.active"
          :aria-disabled="entry.disabled"
          :data-active="entry.active ? 'true' : undefined"
          :data-disabled="entry.disabled ? 'true' : undefined"
        >
          <span v-if="$slots.icon || entry.item.icon" class="command-palette-icon" aria-hidden="true">
            <slot name="icon" :item="entry.item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="entry.item.icon" /></svg>
            </slot>
          </span>
          <span class="command-palette-content">
            <span class="command-palette-label">{{ entry.item.label }}</span>
            <span v-if="entry.descriptionId" :id="entry.descriptionId" class="command-palette-description" aria-hidden="true">{{ entry.item.description }}</span>
          </span>
          <span v-if="entry.shortcutKeys.length" class="command-palette-shortcut" aria-hidden="true">
            <kbd v-for="key in entry.shortcutKeys" :key="key" class="kbd" data-size="sm">{{ key }}</kbd>
          </span>
        </div>
      </div>
    </div>
    <div class="command-palette-empty" aria-hidden="true" :hidden="view.total > 0">{{ view.status }}</div>
    <span class="command-palette-status" role="status">{{ view.open ? view.status : '' }}</span>
  </dialog>
</template>
