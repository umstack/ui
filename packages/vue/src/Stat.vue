<script setup lang="ts">
import {
  useId,
} from 'vue'
import { cls, statDirectionLabel, statDirectionSymbols } from '@umstack/core'
import type { StatOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/stat'
defineOptions({ inheritAttrs: false })
type Props = StatOptions & {
  label: string
  value: string | number
  description?: string
  trend?: string
  class?: string
}
const p = defineProps<Props>()
const slots = defineSlots<{ icon?: () => unknown; default?: () => unknown }>()
const id = useId()
const i18n = useI18n()
</script>
<template>
  <div
    role="group"
    :class="cls('stat', p.class)"
    :data-tone="p.tone ?? 'default'"
    :data-variant="p.variant ?? 'card'"
    :data-accent-value="p.accentValue ? '' : undefined"
    :data-disable-animation="p.disableAnimation ? '' : undefined"
    :aria-labelledby="id + '-label'"
    :aria-describedby="
      [
        p.description != null ? id + '-description' : '',
        p.trend != null ? id + '-trend' : '',
      ]
        .filter(Boolean)
        .join(' ') || undefined
    "
  >
    <template v-if="!!slots.icon"
      ><span class="stat-icon" aria-hidden="true"><slot name="icon" /></span
    ></template>
    <div class="stat-body">
      <dl class="stat-metric">
        <dt class="stat-label" :id="id + '-label'">{{ p.label }}</dt>
        <dd class="stat-value">{{ p.value }}</dd>
      </dl>
      <template v-if="p.description != null"
        ><p class="stat-description" :id="id + '-description'">
          {{ p.description }}
        </p></template
      ><template v-if="p.trend != null"
        ><p
          class="stat-trend"
          :id="id + '-trend'"
          :data-direction="p.direction"
        >
          <template v-if="p.direction"
            ><span class="stat-trend-symbol" aria-hidden="true">{{
              statDirectionSymbols[p.direction!]
            }}</span
            ><span class="stat-trend-direction">{{
              statDirectionLabel(p.direction!, i18n)
            }}</span></template
          ><bdi>{{ p.trend }}</bdi>
        </p></template
      ><template v-if="!!slots.default"
        ><div class="stat-extra"><slot /></div
      ></template>
    </div>
  </div>
</template>
