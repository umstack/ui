<script setup lang="ts">
import '@umstack/core/css/popover'
import type { PopoverPlacement } from '@umstack/core/types'
import { computed, getCurrentInstance, onMounted, onUnmounted, ref, useId, watch } from 'vue'

const open = defineModel<boolean | undefined>('open', { default: undefined })

const props = withDefaults(defineProps<{
  id?: string
  placement?: PopoverPlacement
  showArrow?: boolean
  role?: 'dialog' | 'menu' | 'listbox' | 'tooltip' | 'alertdialog' | 'tree'
  disableAnimation?: boolean
}>(), {
  placement: 'bottom',
  role: 'dialog',
})

const autoId = useId()
const resolvedId = computed(() => props.id || `popover-${autoId}`)
const popoverRef = ref<HTMLElement | null>(null)

const vnodeProps = getCurrentInstance()?.vnode.props
const controlled = Boolean(vnodeProps && 'open' in vnodeProps)
const nativeOpen = ref(false)
const isOpen = computed(() => (controlled ? Boolean(open.value) : nativeOpen.value))

onMounted(() => {
  if (controlled && open.value && popoverRef.value) {
    try { popoverRef.value.showPopover() } catch {}
  }
})

watch(open, (val) => {
  if (!controlled || !popoverRef.value) return
  try {
    if (val && !popoverRef.value.matches(':popover-open')) {
      popoverRef.value.showPopover()
    } else if (!val && popoverRef.value.matches(':popover-open')) {
      popoverRef.value.hidePopover()
    }
  } catch {}
})

onUnmounted(() => {
  if (popoverRef.value?.matches(':popover-open')) {
    try { popoverRef.value.hidePopover() } catch {}
  }
})

function handleTriggerClick(e: Event) {
  if (!controlled) return
  e.preventDefault()
  open.value = !open.value
}

function handleToggle(e: Event) {
  const toggleEvent = e as ToggleEvent
  const next = 'newState' in toggleEvent
    ? toggleEvent.newState === 'open'
    : Boolean(popoverRef.value?.matches(':popover-open'))
  nativeOpen.value = next
  if (controlled && Boolean(open.value) !== next) {
    open.value = next
  }
}
</script>

<template>
  <button
    type="button"
    class="popover-trigger"
    :popovertarget="!controlled ? resolvedId : undefined"
    :aria-controls="resolvedId"
    :aria-haspopup="(role as any)"
    :aria-expanded="isOpen"
    @click="handleTriggerClick"
  >
    <slot name="trigger" />
  </button>
  <div
    :id="resolvedId"
    ref="popoverRef"
    class="popover"
    :popover="controlled ? 'manual' : 'auto'"
    :role="role"
    :data-placement="placement"
    :data-disable-animation="disableAnimation || undefined"
    @toggle="handleToggle"
  >
    <span v-if="showArrow" class="popover-arrow" aria-hidden="true" />
    <slot />
  </div>
</template>
