<script setup lang="ts">
import '@umstack/core/css/accordion'
import type { AccordionVariant, SelectionMode } from '@umstack/core/types'
import { computed, provide, useId } from 'vue'

const props = withDefaults(defineProps<{
  variant?: AccordionVariant
  selectionMode?: SelectionMode
  showDivider?: boolean
  compact?: boolean
  disableAnimation?: boolean
}>(), {})

const autoId = useId()
const groupName = computed(() =>
  props.selectionMode === 'single' ? `accordion-${autoId}` : undefined,
)

provide('um-accordion-group', groupName)

// Native `<details name>` handles exclusive mode in browsers; keep a capture
// fallback for environments (like jsdom) without details-group enforcement.
function closeSiblings(event: Event) {
  const opened = event.target
  const root = event.currentTarget as HTMLElement | null
  if (props.selectionMode !== 'single' || !root || !(opened instanceof HTMLDetailsElement) || !opened.open) return
  if (opened.closest('.accordion') !== root) return
  for (const item of root.querySelectorAll<HTMLDetailsElement>('.accordion-item[open]')) {
    if (item !== opened && item.closest('.accordion') === root) item.open = false
  }
}
</script>

<template>
  <div
    class="accordion"
    :data-variant="variant"
    :data-show-divider="showDivider ? 'true' : undefined"
    :data-compact="compact ? 'true' : undefined"
    :data-disable-animation="disableAnimation ? '' : undefined"
    @toggle.capture="closeSiblings"
  >
    <slot />
  </div>
</template>
