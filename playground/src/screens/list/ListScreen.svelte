<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Chip } from '@umstack/svelte/chip'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { Pagination } from '@umstack/svelte/pagination'
  import { SearchInput } from '@umstack/svelte/search-input'
  import { Select } from '@umstack/svelte/select'
  import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/svelte/table'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
  import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

  let { locale = 'en', headingLevel = 1, load = loadList }: ScreenProps<CourseRow[]> = $props()

  let root = $state<HTMLElement>()
  let list = $state.raw(startList())
  const texts = $derived(listTexts[locale])
  const visible = $derived(visibleList(list))
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

  function clear() {
    list = startList(list.rows)
    focusAfterUpdate(() => root, 'input')
  }
</script>

<ScreenFrame {...texts} message={listCount(list, locale)} {locale} {headingLevel} {load} onData={data => { list = startList(data) }}>
  <div bind:this={root} class="screen-stack">
    <div class="screen-row screen-row-end">
      <div class="screen-grow">
        <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={list.query} onValueChange={query => { list = filterList(list, { query }) }} />
      </div>
      <Select label={texts.status} options={options(texts.statuses)} value={list.status} onSelectionChange={status => { list = filterList(list, { status: status as ListState['status'] }) }} />
      <Select label={texts.format} options={options(texts.formats)} value={list.format} onSelectionChange={format => { list = filterList(list, { format: format as ListState['format'] }) }} />
    </div>
    {#if visible.rows.length > 0}
      <Table aria-label={texts.title}>
        <TableHeader>
          <TableRow>{#each Object.entries(texts.columns) as [key, label] (key)}<TableColumn>{label}</TableColumn>{/each}</TableRow>
        </TableHeader>
        <TableBody>
          {#each visible.rows as row (row.id)}
            <TableRow>
              <TableCell>{row.name}</TableCell>
              <TableCell>{row.teacher}</TableCell>
              <TableCell><Chip size="sm" variant="flat" color={courseColors[row.status]}>{texts.statuses[row.status]}</Chip></TableCell>
              <TableCell>{texts.formats[row.format]}</TableCell>
              <TableCell>{formatDate(locale, row.starts)}</TableCell>
              <TableCell>{formatNumber(locale, row.students)}</TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    {:else}
      <EmptyState title={texts.noMatchTitle} description={texts.noMatchText} headingLevel={nextLevel(headingLevel)}>
        {#snippet action()}<Button onclick={clear}>{texts.clear}</Button>{/snippet}
      </EmptyState>
    {/if}
    {#if visible.pages > 1}
      <Pagination
        total={visible.pages}
        page={list.page}
        showControls
        label={texts.pages}
        getItemAriaLabel={listPageLabel(locale)}
        onPageChange={page => { list = { ...list, page } }}
      />
    {/if}
  </div>
</ScreenFrame>
