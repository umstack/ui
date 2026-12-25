<script setup lang="ts">
import '@umstack/core/css/container-visibility'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerBreakpoint,
  type ContainerVisibilityMode,
} from '@umstack/core'

export interface ContainerVisibilityProps {
  above?: ContainerBreakpoint
  below?: ContainerBreakpoint
  minWidth?: number
  maxWidth?: number
  mode?: ContainerVisibilityMode
  defaultVisible?: boolean
}

const props = withDefaults(defineProps<ContainerVisibilityProps>(), {
  mode: 'show',
  defaultVisible: true,
})

const emit = defineEmits<{
  visibilityChange: [visible: boolean, width: number]
}>()

const rootRef = ref<HTMLDivElement | null>(null)
const visible = ref(props.defaultVisible)
const custom = computed(() => usesCustomContainerRange(props))
let stop: (() => void) | undefined

function bind() {
  stop?.()
  stop = undefined
  if (!rootRef.value) return
  stop = observeContainerVisibility(
    rootRef.value,
    () => ({
      above: props.above,
      below: props.below,
      minWidth: props.minWidth,
      maxWidth: props.maxWidth,
      mode: props.mode,
      defaultVisible: props.defaultVisible,
    }),
    (nextVisible, width) => {
      visible.value = nextVisible
      emit('visibilityChange', nextVisible, width)
    },
  )
}

onMounted(bind)
onBeforeUnmount(() => { stop?.() })
watch(() => [props.above, props.below, props.minWidth, props.maxWidth, props.mode], bind)
</script>

<template>
  <div
    ref="rootRef"
    class="container-visibility"
    :data-above="above"
    :data-below="below"
    :data-mode="mode === 'hide' ? 'hide' : undefined"
    :data-custom-range="custom ? '' : undefined"
    :data-visible="visible ? 'true' : 'false'"
  >
    <div class="container-visibility-content" :hidden="custom ? !visible : undefined">
      <slot />
    </div>
  </div>
</template>
