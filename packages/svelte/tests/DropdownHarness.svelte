<script lang="ts">
  import Dropdown from '../src/Dropdown.svelte'
  import DropdownItem from '../src/DropdownItem.svelte'

  interface Props {
    controlled?: boolean
    open?: boolean
    onChoose?: (id: string) => void
  }

  let { controlled = true, open = $bindable(false), onChoose }: Props = $props()
</script>

{#if controlled}
  <Dropdown bind:open>
    {#snippet trigger()}Actions{/snippet}
    <DropdownItem disabled onclick={() => onChoose?.('disabled')}>Disabled</DropdownItem>
    <DropdownItem onclick={() => onChoose?.('edit')}>Edit</DropdownItem>
    <DropdownItem onclick={() => onChoose?.('delete')}>Delete</DropdownItem>
  </Dropdown>
{:else}
  <Dropdown>
    {#snippet trigger()}Actions{/snippet}
    <DropdownItem disabled onclick={() => onChoose?.('disabled')}>Disabled</DropdownItem>
    <DropdownItem onclick={() => onChoose?.('edit')}>Edit</DropdownItem>
    <DropdownItem onclick={() => onChoose?.('delete')}>Delete</DropdownItem>
  </Dropdown>
{/if}
