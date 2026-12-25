<script setup lang="ts">
import '@umstack/core/css/account-switcher'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  AccountSwitcherController,
  buildAccountSwitcherView,
  resolveAccountSwitcherValue,
  type AccountSwitcherAction,
  type AccountSwitcherItem,
  type AccountSwitcherLabels,
} from '@umstack/core'

export interface AccountSwitcherProps {
  items: readonly AccountSwitcherItem[]
  actions?: readonly AccountSwitcherAction[]
  value?: string
  defaultValue?: string
  label?: string
  searchable?: boolean
  labels?: Partial<AccountSwitcherLabels>
}

const props = withDefaults(defineProps<AccountSwitcherProps>(), {
  searchable: undefined,
})

const emit = defineEmits<{
  'update:value': [value: string]
  select: [value: string, item: AccountSwitcherItem, event?: Event]
  action: [value: string, action: AccountSwitcherAction, event?: Event]
}>()

const internalValue = ref<string | undefined>(props.defaultValue)
const open = ref(false)
const query = ref('')
const rootRef = ref<HTMLDivElement | null>(null)
let controller: AccountSwitcherController | undefined

const activeValue = computed(() => resolveAccountSwitcherValue(props.items, props.value, internalValue.value))
const view = computed(() => buildAccountSwitcherView(props, activeValue.value, query.value))
const triggerLabel = computed(() => props.label ?? view.value.labels.switcher)

onMounted(() => {
  if (!rootRef.value) return
  controller = new AccountSwitcherController({
    root: rootRef.value,
    onOpenChange: next => {
      open.value = next
      if (!next) query.value = ''
    },
    getLabels: () => view.value.labels,
  })
  controller.connect()
})
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})

function handleSelect(item: AccountSwitcherItem, event: MouseEvent) {
  if (item.disabled) {
    event.preventDefault()
    return
  }
  if (props.value === undefined) internalValue.value = item.value
  controller?.announceSelection(item.name)
  controller?.setOpen(false, false)
  open.value = false
  query.value = ''
  emit('update:value', item.value)
  emit('select', item.value, item, event)
}

function handleAction(action: AccountSwitcherAction, event: MouseEvent) {
  if (action.disabled) {
    event.preventDefault()
    return
  }
  controller?.setOpen(false, false)
  open.value = false
  query.value = ''
  emit('action', action.value, action, event)
}
</script>

<template>
  <div ref="rootRef" class="account-switcher">
    <button
      type="button"
      class="account-switcher-trigger"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="controller?.setOpen(!open, false)"
    >
      <span class="account-switcher-avatar" aria-hidden="true">
        <img v-if="view.activeItem?.avatar" :src="view.activeItem.avatar" alt="" />
        <template v-else>{{ view.activeInitials }}</template>
      </span>
      <span class="account-switcher-meta">
        <span class="account-switcher-name">{{ view.activeItem?.name ?? triggerLabel }}</span>
        <span v-if="view.activeItem?.subtitle" class="account-switcher-subtitle">{{ view.activeItem.subtitle }}</span>
      </span>
      <svg class="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>

    <div class="account-switcher-panel" role="menu" :aria-label="triggerLabel" :hidden="!open">
      <input
        v-if="view.showSearch"
        v-model="query"
        type="search"
        class="account-switcher-search"
        :aria-label="view.labels.search"
        :placeholder="view.labels.search"
      />
      <p v-if="view.totalMatches === 0" class="account-switcher-empty">{{ view.labels.empty }}</p>
      <template v-else>
        <div
          v-for="group in view.groups"
          :key="group.name || '__default'"
          class="account-switcher-group"
          role="group"
          :aria-label="group.name || undefined"
        >
          <div v-if="group.name" class="account-switcher-group-label">{{ group.name }}</div>
          <template v-for="entry in group.items" :key="entry.item.value">
            <a
              v-if="entry.item.href !== undefined"
              role="menuitemradio"
              :aria-checked="entry.active"
              class="account-switcher-option"
              :href="entry.href"
              :data-value="entry.item.value"
              :data-active="entry.active ? 'true' : undefined"
              :data-disabled="entry.disabled ? 'true' : undefined"
              :aria-disabled="entry.disabled ? 'true' : undefined"
              tabindex="-1"
              @click="handleSelect(entry.item, $event)"
            >
              <span class="account-switcher-avatar" aria-hidden="true">
                <img v-if="entry.item.avatar" :src="entry.item.avatar" alt="" />
                <template v-else>{{ entry.initials }}</template>
              </span>
              <span class="account-switcher-meta">
                <span class="account-switcher-name">{{ entry.item.name }}</span>
                <span v-if="entry.item.subtitle" class="account-switcher-subtitle">{{ entry.item.subtitle }}</span>
              </span>
              <span v-if="entry.item.badge" class="account-switcher-badge">{{ entry.item.badge }}</span>
              <svg v-if="entry.active" class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </a>
            <button
              v-else
              type="button"
              role="menuitemradio"
              :aria-checked="entry.active"
              class="account-switcher-option"
              :data-value="entry.item.value"
              :data-active="entry.active ? 'true' : undefined"
              :data-disabled="entry.disabled ? 'true' : undefined"
              :aria-disabled="entry.disabled ? 'true' : undefined"
              :disabled="entry.disabled"
              tabindex="-1"
              @click="handleSelect(entry.item, $event)"
            >
              <span class="account-switcher-avatar" aria-hidden="true">
                <img v-if="entry.item.avatar" :src="entry.item.avatar" alt="" />
                <template v-else>{{ entry.initials }}</template>
              </span>
              <span class="account-switcher-meta">
                <span class="account-switcher-name">{{ entry.item.name }}</span>
                <span v-if="entry.item.subtitle" class="account-switcher-subtitle">{{ entry.item.subtitle }}</span>
              </span>
              <span v-if="entry.item.badge" class="account-switcher-badge">{{ entry.item.badge }}</span>
              <svg v-if="entry.active" class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </button>
          </template>
        </div>
      </template>
      <div v-if="view.actions.length > 0" class="account-switcher-actions" role="group" :aria-label="view.labels.actions">
        <template v-for="entry in view.actions" :key="entry.action.value">
          <a
            v-if="entry.action.href !== undefined"
            role="menuitem"
            class="account-switcher-action"
            :href="entry.href"
            :data-action="entry.action.value"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            tabindex="-1"
            @click="handleAction(entry.action, $event)"
          >{{ entry.action.label }}</a>
          <button
            v-else
            type="button"
            role="menuitem"
            class="account-switcher-action"
            :data-action="entry.action.value"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            :disabled="entry.disabled"
            tabindex="-1"
            @click="handleAction(entry.action, $event)"
          >{{ entry.action.label }}</button>
        </template>
      </div>
    </div>
  </div>
</template>
