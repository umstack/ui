<script setup lang="ts">
import '@umstack/core/css/breadcrumbs'
import type { BreadcrumbUnderline, Size, Radius } from '@umstack/core/types'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const props = withDefaults(defineProps<{
  size?: Size
  radius?: Radius
  color?: string
  underline?: BreadcrumbUnderline
  disabled?: boolean
}>(), {})
</script>

<template>
  <nav :aria-label="i18n.t('breadcrumbs.label', 'Breadcrumb')">
    <ol
      class="breadcrumbs"
      :data-size="size"
      :data-radius="radius"
      :data-color="color"
      :data-underline="underline"
      :data-disabled="disabled ? 'true' : undefined"
    >
      <slot />
    </ol>
  </nav>
</template>
