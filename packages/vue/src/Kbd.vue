<script setup lang="ts">
import '@umstack/core/css/kbd'
import { kbdKeyLabel } from '@umstack/core'
import type { Size, KbdKey } from '@umstack/core/types'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const symbols: Record<KbdKey, string> = {
  command: '\u2318',
  shift: '\u21E7',
  ctrl: '\u2303',
  option: '\u2325',
  enter: '\u21B5',
  delete: '\u232B',
  escape: '\u238B',
  tab: '\u21E5',
  capslock: '\u21EA',
  up: '\u2191',
  right: '\u2192',
  down: '\u2193',
  left: '\u2190',
  pageup: '\u21DE',
  pagedown: '\u21DF',
  home: '\u2196',
  end: '\u2198',
  help: '?',
  space: '\u2423',
}

const props = withDefaults(defineProps<{
  size?: Size
  keys?: KbdKey[]
}>(), {})
</script>

<template>
  <kbd class="kbd" :data-size="size">
    <abbr
      v-for="key in keys"
      :key="key"
      class="kbd-abbr"
      :title="kbdKeyLabel(key, i18n)"
    >{{ symbols[key] }}</abbr>
    <span v-if="$slots.default"><slot /></span>
  </kbd>
</template>
