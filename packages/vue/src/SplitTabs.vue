<script setup lang="ts">
import '@umstack/core/css/split-tabs'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import {
  observeSplitTabsMode,
  splitTabsFocusedSide,
  splitTabsNextSide,
  splitTabsPreset,
  splitTabsStyle,
  type ContainerBreakpoint,
  type SplitSide,
  type SplitTabsMode,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface SplitTabsProps {
  startLabel: string
  endLabel: string
  label?: string
  breakpoint?: ContainerBreakpoint | number
  ratio?: string
  gap?: number | string
  activeSide?: SplitSide
  defaultActiveSide?: SplitSide
}

const props = withDefaults(defineProps<SplitTabsProps>(), {
  defaultActiveSide: 'start',
})

const emit = defineEmits<{
  activeSideChange: [side: SplitSide]
  'update:activeSide': [side: SplitSide]
  modeChange: [mode: SplitTabsMode]
}>()

const uid = useId()
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const startTabRef = ref<HTMLButtonElement | null>(null)
const endTabRef = ref<HTMLButtonElement | null>(null)

const uncontrolledSide = ref<SplitSide>(props.defaultActiveSide)
const mode = ref<SplitTabsMode | undefined>(undefined)

const currentSide = computed(() => props.activeSide ?? uncontrolledSide.value)
const startSelected = computed(() => currentSide.value === 'start')
const isTabs = computed(() => mode.value === 'tabs')
const style = computed(() => splitTabsStyle(props))
let stop: (() => void) | undefined

function bind() {
  stop?.()
  stop = undefined
  const root = rootRef.value
  if (!root) return
  stop = observeSplitTabsMode(
    root,
    () => props.breakpoint,
    nextMode => {
      const focused = nextMode === 'tabs' ? splitTabsFocusedSide(root) : undefined
      if (focused) selectSide(focused)
      mode.value = nextMode
      emit('modeChange', nextMode)
    },
  )
}

function selectSide(next: SplitSide, focusTab = false) {
  const prev = currentSide.value
  if (props.activeSide === undefined) {
    uncontrolledSide.value = next
  }
  if (focusTab) (next === 'start' ? startTabRef : endTabRef).value?.focus()
  if (next !== prev) {
    emit('update:activeSide', next)
    emit('activeSideChange', next)
  }
}

function onKeyDown(event: KeyboardEvent) {
  const next = splitTabsNextSide(currentSide.value, event, event.currentTarget as Element)
  if (!next) return
  event.preventDefault()
  selectSide(next, true)
}

onMounted(bind)
onBeforeUnmount(() => { stop?.() })
watch(() => props.breakpoint, bind)
</script>

<template>
  <div
    ref="rootRef"
    class="split-tabs"
    :data-breakpoint="splitTabsPreset(breakpoint)"
    :data-mode="mode"
    :style="style"
  >
    <div class="split-tabs-tablist" role="tablist" :aria-label="label ?? i18n.t('splitTabs.label', 'Panels')" @keydown="onKeyDown">
      <button
        ref="startTabRef"
        :id="`${uid}-tab-start`"
        type="button"
        role="tab"
        class="split-tabs-tab"
        :aria-selected="startSelected"
        :aria-controls="`${uid}-panel-start`"
        :tabindex="startSelected ? 0 : -1"
        @click="selectSide('start')"
      >
        {{ startLabel }}
      </button>
      <button
        ref="endTabRef"
        :id="`${uid}-tab-end`"
        type="button"
        role="tab"
        class="split-tabs-tab"
        :aria-selected="!startSelected"
        :aria-controls="`${uid}-panel-end`"
        :tabindex="startSelected ? -1 : 0"
        @click="selectSide('end')"
      >
        {{ endLabel }}
      </button>
    </div>
    <div class="split-tabs-panels">
      <section
        :id="`${uid}-panel-start`"
        class="split-tabs-panel"
        data-side="start"
        :data-inactive="startSelected ? undefined : 'true'"
        :role="isTabs ? 'tabpanel' : 'region'"
        :aria-labelledby="isTabs ? `${uid}-tab-start` : undefined"
        :aria-label="isTabs ? undefined : startLabel"
        :hidden="isTabs && !startSelected"
      >
        <slot name="start" />
      </section>
      <section
        :id="`${uid}-panel-end`"
        class="split-tabs-panel"
        data-side="end"
        :data-inactive="startSelected ? 'true' : undefined"
        :role="isTabs ? 'tabpanel' : 'region'"
        :aria-labelledby="isTabs ? `${uid}-tab-end` : undefined"
        :aria-label="isTabs ? undefined : endLabel"
        :hidden="isTabs && startSelected"
      >
        <slot name="end" />
      </section>
    </div>
  </div>
</template>
