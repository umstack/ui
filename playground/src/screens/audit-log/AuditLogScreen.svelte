<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Chip } from '@umstack/svelte/chip'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { SearchInput } from '@umstack/svelte/search-input'
  import { Select } from '@umstack/svelte/select'
  import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/svelte/table'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { downloadFile, focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
  import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent } from './audit-log'

  let { locale = 'en', headingLevel = 1, load = loadAuditLog }: ScreenProps<AuditEvent[]> = $props()

  let root = $state<HTMLElement>()
  let log = $state.raw(startAuditLog())
  const texts = $derived(auditLogTexts[locale])
  const events = $derived(visibleEvents(log))
  const severities = $derived(Object.entries(texts.severities).map(([value, label]) => ({ value, label })))

  function save(format: 'csv' | 'json') {
    downloadFile(exportAuditLog(log, format, locale))
    log = noteExport(log, locale)
  }
  function clear() {
    log = startAuditLog(log.events)
    focusAfterUpdate(() => root, 'input')
  }
</script>

<ScreenFrame {...texts} message={auditStatus(log, locale)} {locale} {headingLevel} {load} onData={data => { log = startAuditLog(data) }}>
  <div bind:this={root} class="screen-stack">
    <div class="screen-row screen-row-end">
      <div class="screen-grow">
        <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={log.query} onValueChange={query => { log = filterAuditLog(log, { query }) }} />
      </div>
      <Select label={texts.severity} options={severities} value={log.severity} onSelectionChange={severity => { log = filterAuditLog(log, { severity }) }} />
    </div>
    {#if events.length > 0}
      <Table aria-label={texts.title}>
        <TableHeader>
          <TableRow>{#each auditColumns as column (column)}<TableColumn>{texts.columns[column]}</TableColumn>{/each}</TableRow>
        </TableHeader>
        <TableBody>
          {#each events as event (event.id)}
            <TableRow>
              {#each auditColumns as column (column)}
                <TableCell>
                  {#if column === 'severity'}
                    <Chip size="sm" variant="flat" color={severityColors[event.severity]}>{texts.severities[event.severity]}</Chip>
                  {:else}
                    {auditCells(event, locale)[column]}
                  {/if}
                </TableCell>
              {/each}
            </TableRow>
          {/each}
        </TableBody>
      </Table>
      <div class="screen-row">
        <Button onclick={() => save('csv')}>{texts.csv}</Button>
        <Button variant="light" onclick={() => save('json')}>{texts.json}</Button>
      </div>
    {:else}
      <EmptyState title={texts.noMatchTitle} description={texts.noMatchText} headingLevel={nextLevel(headingLevel)}>
        {#snippet action()}<Button onclick={clear}>{texts.clear}</Button>{/snippet}
      </EmptyState>
    {/if}
  </div>
</ScreenFrame>
