<script setup lang="ts">
import { computed, isProxy, onMounted, onUnmounted, onUpdated, ref, toRaw, useAttrs, useId } from 'vue'
import { AutocompleteController, AutocompleteState, mergeAriaIds, xIcon } from '@umstack/core'
import type { AutocompleteItem, AutocompleteOptions, AutocompleteRow } from '@umstack/core'
import type { MultiAutocompleteProps } from './date-collection-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/autocomplete'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<MultiAutocompleteProps>(), {
  labelPlacement: 'outside',
  open: undefined,
  virtualized: undefined,
  filter: undefined,
})

const emit = defineEmits<{
  'update:value': [keys: string[]]
  selectionChange: [keys: string[]]
  'update:inputValue': [value: string]
  inputChange: [value: string]
  'update:open': [open: boolean]
  openChange: [open: boolean]
}>()

defineSlots<{
  startContent?: () => unknown
  endContent?: () => unknown
  selectorIcon?: () => unknown
  clearIcon?: () => unknown
  item?: (props: { item: AutocompleteItem; selected: boolean }) => unknown
  tag?: (props: { item: AutocompleteItem }) => unknown
}>()

const attrs = useAttrs()
const i18n = useI18n()
const id = `${useId()}-autocomplete`
const rootRef = ref<HTMLDivElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const popupRef = ref<HTMLDivElement | null>(null)
const listboxRef = ref<HTMLDivElement | null>(null)
const valuesRef = ref<HTMLSpanElement | null>(null)
const version = ref(0)

let controller: AutocompleteController | undefined
let abortController: AbortController | undefined

// The state scans every item on each keystroke, which is slow through reactive
// proxies. Track in-place edits once here, then hand over the raw list.
function trackedItems() {
  const { items } = props
  if (!items || !isProxy(items)) return items
  for (const item of items) for (const key in item) void item[key as keyof AutocompleteItem]
  return toRaw(items)
}

function buildOptions(): AutocompleteOptions {
  return {
    items: trackedItems(),
    selectionMode: 'multiple',
    selectedKeys: props.value,
    defaultSelectedKeys: props.defaultValue,
    inputValue: props.inputValue,
    defaultInputValue: props.defaultInputValue,
    open: props.open,
    defaultOpen: props.defaultOpen,
    disabledKeys: props.disabledKeys,
    disabled: props.disabled,
    readOnly: props.readOnly,
    required: props.required,
    allowsCustomValue: props.allowsCustomValue,
    locale: props.locale ?? i18n.value.locale,
    i18n: props.i18n ?? i18n.value,
    filter: props.filter,
    loading: props.loading,
    menuTrigger: props.menuTrigger,
    virtualized: props.virtualized,
    itemHeight: props.itemHeight,
    maxListboxHeight: props.maxListboxHeight,
    name: props.name,
    label: props.ariaLabel || (attrs['aria-label'] as string | undefined) || props.label || i18n.value.t('autocomplete.suggestions', 'Suggestions'),
    errorMessage: props.errorMessage,
    validationBehavior: props.validationBehavior,
    onSelectionChange: keys => {
      emit('update:value', keys)
      emit('selectionChange', keys)
    },
    onInputChange: value => {
      emit('update:inputValue', value)
      emit('inputChange', value)
    },
    onOpenChange: open => {
      emit('update:open', open)
      emit('openChange', open)
    },
  }
}

const state = new AutocompleteState(buildOptions())

// Only synchronize external props when props actually change, avoiding a second
// full state.sync() pass on every internal keystroke or scroll update.
let syncEpoch = 0
const syncedProps = computed(() => {
  const options = buildOptions()
  state.sync(options)
  return { epoch: ++syncEpoch, label: options.label! }
})

const view = computed(() => {
  const { label } = syncedProps.value
  version.value
  const error = controller?.error ?? (props.errorMessage || (props.validationBehavior === 'aria' ? state.validationMessage : ''))
  const described = mergeAriaIds(
    props.ariaDescribedby,
    attrs['aria-describedby'] as string | undefined,
    props.description ? `${id}-description` : undefined,
    error ? `${id}-error` : undefined,
  )
  const win = state.window(controller?.scrollTop ?? 0)
  const groups = new Map<string | undefined, AutocompleteRow[]>()
  for (const row of win.rows) {
    let rows = groups.get(row.section)
    if (!rows) {
      rows = []
      groups.set(row.section, rows)
    }
    rows.push(row)
  }
  const status = props.loading
    ? props.loadingContent || i18n.value.t('autocomplete.loading', 'Loading suggestions…')
    : !win.total
      ? props.emptyContent || i18n.value.t('autocomplete.empty', 'No results found')
      : i18n.value.t('autocomplete.results', { one: '{count} suggestion available.', other: '{count} suggestions available.' }, { count: win.total })
  const selectedSet = new Set(state.selectedKeys)
  return {
    label,
    error,
    described,
    window: win,
    groups: [...groups.entries()],
    status,
    announcement: state.announcement(status),
    selectedKeys: state.selectedKeys,
    selectedItems: state.selectedItems,
    selectedSet,
    inputValue: state.inputValue,
    isOpen: state.isOpen,
    editable: state.editable,
    virtualized: state.virtualized,
    itemHeight: state.itemHeight,
    maxListboxHeight: state.maxListboxHeight,
    activeKey: state.activeKey,
  }
})

const ariaLabelledby = computed(() =>
  props.ariaLabelledby || (attrs['aria-labelledby'] as string | undefined),
)

onMounted(() => {
  if (!rootRef.value || !inputRef.value || !popupRef.value || !listboxRef.value || !valuesRef.value) return
  abortController = new AbortController()
  controller = new AutocompleteController(
    state,
    {
      root: rootRef.value,
      input: inputRef.value,
      popup: popupRef.value,
      listbox: listboxRef.value,
      values: valuesRef.value,
    },
    () => { version.value++ },
  )
  controller.connect(abortController.signal)
  controller.paint()
  if (props.validationBehavior === undefined && controller.validationBehavior === 'aria') {
    version.value++
  }
})

onUpdated(() => {
  controller?.paint()
})

onUnmounted(() => {
  abortController?.abort()
  abortController = undefined
  controller = undefined
})
</script>

<template>
  <div
    v-bind="attrs"
    ref="rootRef"
    :class="['autocomplete-wrapper', attrs.class]"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
    data-multiple="true"
    :data-has-value="view.inputValue || view.selectedKeys.length ? 'true' : undefined"
  >
    <label
      v-if="label && labelPlacement !== 'inside'"
      class="autocomplete-label"
      :for="`${id}-input`"
    >{{ label }}</label>

    <div class="autocomplete-main-wrapper">
      <div class="autocomplete-input-wrapper" :style="{ 'anchor-name': `--${id}` }">
        <label
          v-if="label && labelPlacement === 'inside'"
          class="autocomplete-label"
          :for="`${id}-input`"
        >{{ label }}</label>

        <div class="autocomplete-control-row">
          <div class="autocomplete-inner-wrapper">
            <span class="autocomplete-start"><slot name="startContent" /></span>

            <div
              class="autocomplete-tags"
              role="group"
              :aria-label="i18n.t('autocomplete.selectedValues', '{label} selected values', { label: view.label })"
              :hidden="!view.selectedKeys.length"
            >
              <span v-for="item in view.selectedItems" :key="item.value" class="autocomplete-tag">
                <span>
                  <slot name="tag" :item="item">{{ item.label }}</slot>
                </span>
                <button
                  type="button"
                  :data-remove-key="item.value"
                  :aria-label="i18n.t('autocomplete.removeItem', 'Remove {label}', { label: item.label })"
                  :disabled="!view.editable || state.isDisabled(item.value)"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path :d="xIcon" />
                  </svg>
                </button>
              </span>
            </div>

            <input
              :id="`${id}-input`"
              ref="inputRef"
              class="autocomplete-input"
              type="text"
              :value="view.inputValue"
              :placeholder="placeholder"
              :disabled="disabled"
              :readonly="readOnly"
              autocomplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-haspopup="listbox"
              :aria-label="ariaLabelledby ? undefined : view.label"
              :aria-labelledby="ariaLabelledby"
              :aria-describedby="view.described"
              :aria-controls="`${id}-listbox`"
              :aria-expanded="view.isOpen ? 'true' : 'false'"
              :aria-invalid="view.error ? 'true' : 'false'"
            />

            <span class="autocomplete-end"><slot name="endContent" /></span>
          </div>

          <span class="autocomplete-clear" :hidden="!clearable || !view.editable">
            <button
              type="button"
              class="autocomplete-clear-btn"
              data-autocomplete-action="clear"
              :aria-label="i18n.t('autocomplete.clearSelection', 'Clear selection')"
            >
              <slot name="clearIcon">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path :d="xIcon" />
                </svg>
              </slot>
            </button>
          </span>

          <button
            type="button"
            class="autocomplete-icon"
            data-autocomplete-action="toggle"
            :aria-label="i18n.t('autocomplete.showSuggestions', 'Show suggestions')"
            aria-haspopup="listbox"
            :aria-controls="`${id}-listbox`"
            :aria-expanded="view.isOpen ? 'true' : 'false'"
            :disabled="disabled"
            :hidden="readOnly"
          >
            <slot name="selectorIcon">
              <span aria-hidden="true">⌄</span>
            </slot>
          </button>
        </div>
      </div>

      <div
        ref="popupRef"
        class="autocomplete-listbox"
        :dir="i18n.hasProvider ? i18n.direction : undefined"
        popover="auto"
        :style="{
          'position-anchor': `--${id}`,
          maxHeight: `min(${view.maxListboxHeight}px, 50dvb)`,
          '--autocomplete-item-height': `${view.itemHeight}px`,
        }"
        :data-virtualized="view.virtualized ? '' : undefined"
      >
        <div
          :id="`${id}-listbox`"
          ref="listboxRef"
          class="autocomplete-items"
          role="listbox"
          :aria-label="view.label"
          :style="{
            paddingBlockStart: `${view.window.before}px`,
            paddingBlockEnd: `${view.window.after}px`,
          }"
        >
          <div
            v-for="[section, rows] in view.groups"
            :key="section ?? ''"
            :role="section ? 'group' : undefined"
            :aria-label="section"
          >
            <template v-for="row in rows" :key="row.key">
              <div v-if="row.heading" class="autocomplete-section-title" aria-hidden="true">
                {{ row.heading }}
              </div>
              <div
                v-else-if="row.item"
                :id="`${id}-option-${encodeURIComponent(row.item.value)}`"
                class="autocomplete-item"
                role="option"
                :data-option-key="row.item.value"
                :aria-label="row.item.label"
                :aria-selected="view.selectedSet.has(row.item.value) ? 'true' : 'false'"
                :aria-disabled="state.isDisabled(row.item.value) ? 'true' : 'false'"
                :aria-posinset="row.position"
                :aria-setsize="view.window.total"
                :data-active="view.activeKey === row.item.value ? 'true' : undefined"
                :data-selected="view.selectedSet.has(row.item.value) ? 'true' : undefined"
                :data-disabled="state.isDisabled(row.item.value) ? 'true' : undefined"
              >
                <slot name="item" :item="row.item" :selected="view.selectedSet.has(row.item.value)">
                  <span class="autocomplete-item-content">{{ row.item.label }}<span v-if="row.item.description" class="autocomplete-item-description">{{ row.item.description }}</span></span>
                </slot>
              </div>
            </template>
          </div>
        </div>
        <div class="autocomplete-empty" aria-hidden="true" :hidden="!loading && Boolean(view.window.total)">
          {{ view.status }}
        </div>
      </div>

      <div class="autocomplete-helper">
        <span v-if="description" :id="`${id}-description`" class="autocomplete-description">{{ description }}</span>
        <span :id="`${id}-error`" class="autocomplete-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</span>
      </div>
    </div>

    <span ref="valuesRef" class="autocomplete-values" hidden />
    <span class="autocomplete-announcement" role="status">{{ view.announcement }}</span>
  </div>
</template>
