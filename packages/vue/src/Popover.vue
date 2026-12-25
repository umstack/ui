<script setup lang="ts">
import '@umstack/core/css/popover'
import '@umstack/core/css/button'
import { controlledDismiss } from '@umstack/core'
import type { PopoverPlacement } from '@umstack/core/types'
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useSlots,
  watch,
  type ComponentPublicInstance,
  type Slot,
} from 'vue'
import {
  hidePopup,
  renderOverlayTrigger,
  resolveAriaHasPopup,
  resolveElement,
  showPopup,
  type OverlayTriggerSlotProps,
  type PopoverRole,
} from './overlay.js'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const open = defineModel<boolean | undefined>('open', { default: undefined })

const props = withDefaults(defineProps<{
  id?: string
  defaultOpen?: boolean
  placement?: PopoverPlacement
  showArrow?: boolean
  role?: PopoverRole
  disableAnimation?: boolean
  triggerAsChild?: boolean
}>(), {
  placement: 'bottom',
  role: 'dialog',
})

defineSlots<{
  trigger?: (props: OverlayTriggerSlotProps) => unknown
  default?: () => unknown
}>()

const slots = useSlots()
const autoId = useId()
const resolvedId = computed(() => props.id || `popover-${autoId}`)
const triggerRef = ref<HTMLElement | null>(null)
const popoverRef = ref<HTMLElement | null>(null)

const vnodeProps = getCurrentInstance()?.vnode.props
const controlled = Boolean(vnodeProps && 'open' in vnodeProps)
const nativeOpen = ref(Boolean(!controlled && props.defaultOpen))
const isOpen = computed(() => (controlled ? Boolean(open.value) : nativeOpen.value))
const triggerHasPopup = computed(() => resolveAriaHasPopup(props.role))
let disposed = false

function setTriggerRef(el: Element | ComponentPublicInstance | null) {
  triggerRef.value = resolveElement(el)
}

const dismiss = controlledDismiss(
  () => [popoverRef.value, triggerRef.value],
  () => {
    if (controlled && open.value) {
      open.value = false
    }
  },
)

onMounted(() => {
  if (popoverRef.value) {
    if ((controlled && open.value) || (!controlled && props.defaultOpen)) {
      showPopup(popoverRef.value, triggerRef.value)
    }
  }
  dismiss(Boolean(controlled && open.value))
})

watch(open, (val) => {
  if (!controlled || !popoverRef.value) return
  if (val) showPopup(popoverRef.value, triggerRef.value)
  else hidePopup(popoverRef.value)
  dismiss(Boolean(val))
})

onBeforeUnmount(() => {
  disposed = true
  dismiss(false)
  if (popoverRef.value) hidePopup(popoverRef.value)
})

function handleTriggerClick(e: MouseEvent) {
  if (e.defaultPrevented || !controlled) return
  e.preventDefault()
  open.value = !open.value
}

function handleToggle(e: Event) {
  if (disposed || !popoverRef.value) return
  const domOpen = Boolean(popoverRef.value.matches(':popover-open'))
  const toggleEvent = e as ToggleEvent
  const next = 'newState' in toggleEvent
    ? toggleEvent.newState === 'open'
    : domOpen
  if (next !== domOpen) return
  nativeOpen.value = next
  if (controlled && Boolean(open.value) !== next) {
    open.value = next
  }
}

// `content` makes this re-render when the parent passes a new slot function; `slots` is not reactive.
function RenderTrigger({ content }: { content?: Slot }) {
  return renderOverlayTrigger({
    slot: content,
    triggerClassName: 'popover-trigger',
    popupId: resolvedId.value,
    controlled,
    isOpen: isOpen.value,
    hasPopup: triggerHasPopup.value,
    triggerAsChild: props.triggerAsChild,
    setTriggerRef,
    onTriggerClick: handleTriggerClick,
  })
}
</script>

<template>
  <RenderTrigger :content="slots.trigger" />
  <div
    :id="resolvedId"
    ref="popoverRef"
    class="popover"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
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
