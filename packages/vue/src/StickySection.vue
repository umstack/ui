<script setup lang="ts">
import '@umstack/core/css/sticky-section'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { StickySectionController, stickySectionScrolls, stickySectionStyle, type StickySectionOptions } from '@umstack/core'

export type StickySectionProps = StickySectionOptions

const props = defineProps<StickySectionProps>()
const sectionRef = ref<HTMLElement | null>(null)
const style = computed(() => stickySectionStyle(props))
let controller: StickySectionController | undefined

onMounted(() => {
  if (!sectionRef.value) return
  controller = new StickySectionController()
  controller.connect(sectionRef.value)
})

onBeforeUnmount(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <section
    ref="sectionRef"
    class="sticky-section"
    :aria-label="label"
    :data-scrollable="stickySectionScrolls(props) ? '' : undefined"
    :data-bordered="bordered ? '' : undefined"
    :style="style"
  >
    <header v-if="$slots.header" class="sticky-section-header">
      <slot name="header" />
    </header>
    <div class="sticky-section-body">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="sticky-section-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>
