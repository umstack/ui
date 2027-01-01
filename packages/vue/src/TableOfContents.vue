<script setup lang="ts">
import '@umstack/core/css/table-of-contents'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  acceptsSelection,
  flattenTocItems,
  resolveTocActiveId,
  TableOfContentsController,
  type TocItem,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface TableOfContentsProps {
  items: readonly TocItem[]
  label?: string
  title?: string
  activeId?: string
  defaultActiveId?: string
  offset?: number
}

const props = withDefaults(defineProps<TableOfContentsProps>(), {
  offset: 96,
})

const emit = defineEmits<{
  'update:activeId': [id: string]
  activeChange: [id: string]
}>()

const flat = computed(() => flattenTocItems(props.items))
const i18n = useI18n()
const internalId = ref<string | undefined>(props.defaultActiveId)
const resolvedId = computed(() => resolveTocActiveId(flat.value, props.activeId, internalId.value))
let controller: TableOfContentsController | undefined

function selectId(id: string) {
  if (props.activeId === undefined) internalId.value = id
  emit('update:activeId', id)
  emit('activeChange', id)
}

function chooseId(id: string, event: MouseEvent) {
  if (acceptsSelection(event)) controller?.choose(id)
}

onMounted(() => {
  controller = new TableOfContentsController({
    getItems: () => flat.value,
    getOffset: () => props.offset,
    onActive: selectId,
  })
  controller.connect()
})
watch([flat, () => props.offset], () => controller?.refresh())
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <nav class="toc" :aria-label="label ?? i18n.t('navigation.onThisPage', 'On this page')">
    <p v-if="title" class="toc-title">{{ title }}</p>
    <ol class="toc-list">
      <li v-for="item in flat" :key="item.id" class="toc-item">
        <a
          class="toc-link"
          :href="`#${item.id}`"
          :data-id="item.id"
          :data-depth="item.depth > 0 ? String(item.depth) : undefined"
          :data-active="item.id === resolvedId ? 'true' : undefined"
          :aria-current="item.id === resolvedId ? 'location' : undefined"
          @click="chooseId(item.id, $event)"
        >{{ item.label }}</a>
      </li>
    </ol>
  </nav>
</template>
