<script setup lang="ts">
import type { ChartTable } from '@umstack/core'

// Moving between points changes neither prop, so Vue skips a long table.
defineProps<{ label: string; table: ChartTable }>()
</script>
<template>
  <details class="chart-data">
    <summary class="chart-data-toggle">{{ label }}</summary>
    <div class="chart-data-scroll" role="group" :aria-label="table.caption" tabindex="0">
      <table class="chart-table">
        <caption>{{ table.caption }}</caption>
        <thead>
          <tr>
            <th v-for="(column, index) in table.columns" :key="index" scope="col">{{ column }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row.key">
            <th scope="row">{{ row.header }}</th>
            <td v-for="(cell, index) in row.cells" :key="index">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </details>
</template>
