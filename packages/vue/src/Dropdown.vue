<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/button'
import { controlledDismiss } from '@umstack/core'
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
  resolveElement,
  showPopup,
  type OverlayTriggerSlotProps,
} from './overlay.js'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const open = defineModel<boolean | undefined>('open', { default: undefined })

const props = withDefaults(defineProps<{
  defaultOpen?: boolean
  closeOnSelect?: boolean
  disableAnimation?: boolean
  triggerAsChild?: boolean
}>(), {
  closeOnSelect: true,
})

defineSlots<{
  trigger?: (props: OverlayTriggerSlotProps) => unknown
  default?: () => unknown
}>()

const slots = useSlots()
const autoId = useId()
const id = `dropdown-${autoId}`
const fallbackTriggerId = `dropdown-trigger-${autoId}`
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const hasTrigger = ref(Boolean(slots.trigger))
const resolvedTriggerId = ref<string | undefined>(slots.trigger ? fallbackTriggerId : undefined)

const vnodeProps = getCurrentInstance()?.vnode.props
const controlled = Boolean(vnodeProps && 'open' in vnodeProps)
const nativeOpen = ref(Boolean(!controlled && props.defaultOpen))
const isOpen = computed(() => (controlled ? Boolean(open.value) : nativeOpen.value))
let pendingFocus: 'first' | 'last' | undefined
let disposed = false

function setTriggerRef(el: Element | ComponentPublicInstance | null) {
  const node = resolveElement(el)
  triggerRef.value = node
  if (node?.id && resolvedTriggerId.value !== node.id) {
    resolvedTriggerId.value = node.id
  }
}

const dismiss = controlledDismiss(
  () => [menuRef.value, triggerRef.value],
  () => {
    if (controlled && open.value) {
      open.value = false
    }
  },
)

function getItems(): HTMLElement[] {
  if (!menuRef.value) return []
  const result: HTMLElement[] = []
  for (const el of menuRef.value.querySelectorAll<HTMLElement>('.dropdown-item')) {
    if (!el.hasAttribute('data-disabled') && !(el as HTMLButtonElement).disabled) {
      result.push(el)
    }
  }
  return result
}

function focusItem(index: number) {
  const list = getItems()
  if (list.length === 0) return
  list[(index + list.length) % list.length]!.focus()
}

function closeMenu(restoreFocus: boolean) {
  if (controlled) {
    open.value = false
  } else if (menuRef.value) {
    hidePopup(menuRef.value)
  }
  if (restoreFocus) triggerRef.value?.focus()
}

onMounted(() => {
  if (menuRef.value) {
    if ((controlled && open.value) || (!controlled && props.defaultOpen)) {
      showPopup(menuRef.value, triggerRef.value)
    }
  }
  dismiss(Boolean(controlled && open.value))
})

watch(open, (val) => {
  if (!controlled || !menuRef.value) return
  if (val) showPopup(menuRef.value, triggerRef.value)
  else hidePopup(menuRef.value)
  dismiss(Boolean(val))
})

onBeforeUnmount(() => {
  disposed = true
  dismiss(false)
  if (menuRef.value) hidePopup(menuRef.value)
})

function handleTriggerClick(e: MouseEvent) {
  if (e.defaultPrevented || !controlled) return
  e.preventDefault()
  open.value = !open.value
}

function handleTriggerKeydown(e: KeyboardEvent) {
  if (e.defaultPrevented) return
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  const target = e.key === 'ArrowDown' ? 'first' : 'last'
  if (menuRef.value?.matches(':popover-open')) {
    focusItem(target === 'first' ? 0 : -1)
    return
  }
  pendingFocus = target
  if (controlled) {
    open.value = true
  } else if (menuRef.value) {
    showPopup(menuRef.value, triggerRef.value)
  }
}

function handleToggle(e: Event) {
  if (disposed || !menuRef.value) return
  const domOpen = Boolean(menuRef.value.matches(':popover-open'))
  const toggleEvent = e as ToggleEvent
  const next = 'newState' in toggleEvent
    ? toggleEvent.newState === 'open'
    : domOpen
  if (next !== domOpen) return
  nativeOpen.value = next
  if (controlled && Boolean(open.value) !== next) {
    open.value = next
  }
  if (next) {
    const target = pendingFocus
    pendingFocus = undefined
    focusItem(target === 'last' ? -1 : 0)
  }
}

function handleMenuClick(e: Event) {
  if (!props.closeOnSelect) return
  const item = (e.target as Element | null)?.closest('.dropdown-item')
  if (!item || item.hasAttribute('data-disabled') || (item as HTMLButtonElement).disabled) return
  closeMenu(true)
}

function handleMenuKeydown(e: KeyboardEvent) {
  const list = getItems()
  const index = list.indexOf(document.activeElement as HTMLElement)
  switch (e.key) {
    case 'ArrowDown':
      focusItem(index + 1)
      break
    case 'ArrowUp':
      focusItem(index < 0 ? -1 : index - 1)
      break
    case 'Home':
      focusItem(0)
      break
    case 'End':
      focusItem(-1)
      break
    case 'Escape':
      closeMenu(true)
      break
    case 'Enter':
    case ' ':
      if (index >= 0) list[index]!.click()
      break
    case 'Tab':
      closeMenu(false)
      return
    default:
      return
  }
  e.preventDefault()
  e.stopPropagation()
}

// `content` makes this re-render when the parent passes a new slot function; `slots` is not reactive.
function RenderTrigger({ content }: { content?: Slot }) {
  return renderOverlayTrigger({
    slot: content,
    triggerClassName: 'dropdown-trigger',
    popupId: id,
    fallbackTriggerId,
    controlled,
    isOpen: isOpen.value,
    hasPopup: 'menu',
    triggerAsChild: props.triggerAsChild,
    setTriggerRef,
    onTriggerClick: handleTriggerClick,
    onTriggerKeydown: handleTriggerKeydown,
    onResolved: (meta) => {
      if (hasTrigger.value !== meta.hasTrigger) hasTrigger.value = meta.hasTrigger
      if (resolvedTriggerId.value !== meta.triggerId) resolvedTriggerId.value = meta.triggerId
    },
  })
}
</script>

<template>
  <RenderTrigger :content="slots.trigger" />
  <div
    :id="id"
    ref="menuRef"
    class="dropdown"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    :popover="controlled ? 'manual' : 'auto'"
    role="menu"
    :aria-labelledby="hasTrigger ? resolvedTriggerId : undefined"
    :data-disable-animation="disableAnimation || undefined"
    @toggle="handleToggle"
    @click="handleMenuClick"
    @keydown="handleMenuKeydown"
  >
    <slot />
  </div>
</template>
