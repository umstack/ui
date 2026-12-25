<script setup lang="ts" generic="T">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { Alert } from '@umstack/vue/alert'
import { Button } from '@umstack/vue/button'
import { EmptyState } from '@umstack/vue/empty-state'
import { Skeleton } from '@umstack/vue/skeleton'
import { loadScreen, nextLevel, screenTexts, type HeadingLevel, type LoadScreen, type ScreenLocale, type ScreenState } from './screen'
import './screen.css'

/** Title, message line, and the loading, error and empty states of a screen. */
const props = defineProps<{
  title: string
  subtitle: string
  emptyTitle: string
  emptyText: string
  /** News for the reader, such as "Saved". It is also announced. */
  message?: string
  locale: ScreenLocale
  headingLevel: HeadingLevel
  load: LoadScreen<T>
}>()
const emit = defineEmits<{ data: [data: T] }>()

const status = ref<ScreenState<T>['status']>('loading')
const section = useTemplateRef<HTMLElement>('section')
let stop: (() => void) | undefined

function start() {
  stop?.()
  stop = loadScreen(props.load, props.locale, state => {
    if (state.status === 'ready') emit('data', state.data)
    status.value = state.status
  })
}
function retry() {
  // The button goes away, so the screen keeps the focus.
  section.value?.focus()
  start()
}
onMounted(start)
onBeforeUnmount(() => stop?.())
</script>

<template>
  <section ref="section" class="screen" :aria-label="title" tabindex="-1">
    <header>
      <component :is="`h${headingLevel}`" class="screen-title">{{ title }}</component>
      <p class="screen-text">{{ subtitle }}</p>
    </header>
    <p class="screen-message" role="status">{{ status === 'ready' ? message : status === 'loading' ? screenTexts[locale].loading : '' }}</p>
    <div v-if="status === 'loading'" class="screen-stack" aria-hidden="true">
      <Skeleton><div class="screen-block" /></Skeleton>
      <Skeleton><div class="screen-block" /></Skeleton>
    </div>
    <template v-else-if="status === 'error'">
      <Alert color="danger" :title="screenTexts[locale].errorTitle">{{ screenTexts[locale].errorText }}</Alert>
      <div class="screen-row"><Button color="primary" @click="retry">{{ screenTexts[locale].retry }}</Button></div>
    </template>
    <EmptyState v-else-if="status === 'empty'" :title="emptyTitle" :description="emptyText" :heading-level="nextLevel(headingLevel)">
      <template #action><Button color="primary" @click="retry">{{ screenTexts[locale].reload }}</Button></template>
    </EmptyState>
    <slot v-else />
  </section>
</template>
