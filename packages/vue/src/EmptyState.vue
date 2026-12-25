<script setup lang="ts">
import {
  computed,
  useId,
} from 'vue'
import { cls, getEmptyStateIllustration } from '@umstack/core'
import type { EmptyStateOptions } from '@umstack/core'
import '@umstack/core/css/empty-state'
defineOptions({ inheritAttrs: false })
type Props = EmptyStateOptions & {
  title: string
  description?: string
  class?: string
}
const p = defineProps<Props>()
const slots = defineSlots<{
  icon?: () => unknown
  action?: () => unknown
  default?: () => unknown
}>()
const id = useId()
const illustration = computed(() => (slots.icon ? undefined : getEmptyStateIllustration(p.illustration)))
</script>
<template>
  <section
    :class="cls('empty-state', p.class)"
    :data-size="p.size ?? 'default'"
    :data-variant="p.variant ?? 'framed'"
    :data-shadow="p.shadow"
    :data-disable-animation="p.disableAnimation ? '' : undefined"
    :aria-labelledby="id + '-title'"
    :aria-describedby="p.description ? id + '-description' : undefined"
  >
    <template v-if="!!slots.icon"
      ><div class="empty-state-icon" aria-hidden="true">
        <slot name="icon" /></div
    ></template>
    <div
      v-else-if="illustration"
      class="empty-state-illustration"
      :data-illustration="illustration.name"
      aria-hidden="true"
    >
      <svg :viewBox="illustration.viewBox" fill="none" aria-hidden="true" focusable="false">
        <component
          v-for="(shape, index) in illustration.shapes"
          :key="index"
          :is="shape.tag"
          v-bind="shape.attrs"
        />
      </svg>
    </div>
    <div class="empty-state-body">
      <component
        :is="'h' + (p.headingLevel ?? 3)"
        class="empty-state-title"
        :id="id + '-title'"
        >{{ p.title }}</component
      ><template v-if="p.description"
        ><p class="empty-state-description" :id="id + '-description'">
          {{ p.description }}
        </p></template
      >
    </div>
    <template v-if="!!slots.action || !!slots.default"
      ><div class="empty-state-actions"><slot name="action" /><slot /></div
    ></template>
  </section>
</template>
