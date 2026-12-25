<script setup lang="ts">
import { provideI18n, type I18nProviderProps } from './i18n.js'

const props = withDefaults(defineProps<I18nProviderProps>(), {
  wrapper: true,
})
defineSlots<{ default?: () => unknown }>()

const ctx = provideI18n(() => ({
  locale: props.locale,
  direction: props.direction,
  locales: props.locales,
  messages: props.messages,
}))
</script>

<template>
  <div v-if="wrapper !== false" data-um-locale="" :lang="ctx.locale" :dir="ctx.direction" style="display: contents">
    <slot />
  </div>
  <slot v-else />
</template>
