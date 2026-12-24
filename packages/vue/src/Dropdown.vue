<script setup lang="ts">
import '@umstack/core/css/dropdown'
import { computed, getCurrentInstance, onMounted, onUnmounted, ref, useId, watch } from 'vue'

const open = defineModel<boolean | undefined>('open', { default: undefined })

withDefaults(defineProps<{
  disableAnimation?: boolean
}>(), {})

const autoId = useId()
const id = `dropdown-${autoId}`
const triggerId = `dropdown-trigger-${autoId}`
const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)

const vnodeProps = getCurrentInstance()?.vnode.props
const controlled = Boolean(vnodeProps && 'open' in vnodeProps)
const nativeOpen = ref(false)
const isOpen = computed(() => (controlled ? Boolean(open.value) : nativeOpen.value))
let pendingFocus: 'first' | 'last' | undefined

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
  } else if (menuRef.value?.matches(':popover-open')) {
    try { menuRef.value.hidePopover() } catch {}
  }
  if (restoreFocus) triggerRef.value?.focus()
}

onMounted(() => {
  if (open.value && menuRef.value) {
    try { menuRef.value.showPopover() } catch {}
  }
})

watch(open, (val) => {
  if (!controlled || !menuRef.value) return
  try {
    if (val && !menuRef.value.matches(':popover-open')) {
      menuRef.value.showPopover()
    } else if (!val && menuRef.value.matches(':popover-open')) {
      menuRef.value.hidePopover()
    }
  } catch {}
})

onUnmounted(() => {
  if (menuRef.value?.matches(':popover-open')) {
    try { menuRef.value.hidePopover() } catch {}
  }
})

function handleTriggerClick(e: Event) {
  if (!controlled) return
  e.preventDefault()
  open.value = !open.value
}

function handleTriggerKeydown(e: KeyboardEvent) {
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
  } else {
    try { menuRef.value?.showPopover() } catch {}
  }
}

function handleToggle(e: Event) {
  const toggleEvent = e as ToggleEvent
  const next = 'newState' in toggleEvent
    ? toggleEvent.newState === 'open'
    : Boolean(menuRef.value?.matches(':popover-open'))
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
    case 'Tab':
      closeMenu(false)
      return
    default:
      return
  }
  e.preventDefault()
  e.stopPropagation()
}
</script>

<template>
  <button
    :id="triggerId"
    ref="triggerRef"
    type="button"
    class="dropdown-trigger"
    :popovertarget="!controlled ? id : undefined"
    :aria-controls="id"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :data-open="isOpen ? 'true' : undefined"
    @click="handleTriggerClick"
    @keydown="handleTriggerKeydown"
  >
    <slot name="trigger" />
  </button>
  <div
    :id="id"
    ref="menuRef"
    class="dropdown"
    :popover="controlled ? 'manual' : 'auto'"
    role="menu"
    :aria-labelledby="triggerId"
    :data-disable-animation="disableAnimation || undefined"
    @toggle="handleToggle"
    @click="handleMenuClick"
    @keydown="handleMenuKeydown"
  >
    <slot />
  </div>
</template>
