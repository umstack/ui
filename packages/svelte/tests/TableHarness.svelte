<script lang="ts">
  import Table from '../src/Table.svelte'
  import TableColumn from '../src/TableColumn.svelte'
  import TableHeader from '../src/TableHeader.svelte'
  import TableRow from '../src/TableRow.svelte'

  interface Props {
    mode?: 'sortable' | 'authored-button'
    sortDirection?: 'asc' | 'desc'
    onSort?: (direction: 'asc' | 'desc') => void
    onSubmit?: (event: SubmitEvent) => void
  }

  let {
    mode = 'sortable',
    sortDirection,
    onSort,
    onSubmit,
  }: Props = $props()

  let direction = $state<'asc' | 'desc' | undefined>(undefined)

  export function setDirection(next: 'asc' | 'desc' | undefined) {
    direction = next
  }
</script>

{#if mode === 'sortable'}
  <form onsubmit={onSubmit}>
    <Table aria-label="Courses">
      <TableHeader>
        <TableRow>
          <TableColumn sortable sortDirection={direction ?? sortDirection} {onSort}>Title</TableColumn>
          <TableColumn>Department</TableColumn>
        </TableRow>
      </TableHeader>
    </Table>
  </form>
{:else}
  <Table aria-label="Courses">
    <TableHeader>
      <TableRow>
        <TableColumn sortable><button type="button">Title</button></TableColumn>
      </TableRow>
    </TableHeader>
  </Table>
{/if}
