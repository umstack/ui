<script lang="ts">
  import type { ChartTable } from '@umstack/core'

  let { label, table }: { label: string; table: ChartTable } = $props()
</script>

<details class="chart-data">
  <summary class="chart-data-toggle">{label}</summary>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (a scrollable table needs keyboard access) -->
  <div class="chart-data-scroll" role="group" aria-label={table.caption} tabindex="0">
    <table class="chart-table">
      <caption>{table.caption}</caption>
      <thead>
        <tr>{#each table.columns as column, index (index)}<th scope="col">{column}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each table.rows as row (row.key)}
          <tr>
            <th scope="row">{row.header}</th>
            {#each row.cells as cell, index (index)}<td>{cell}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</details>
