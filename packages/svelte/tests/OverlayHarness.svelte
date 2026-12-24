<script lang="ts">
  import Button from '../src/Button.svelte'
  import Dropdown from '../src/Dropdown.svelte'
  import DropdownItem from '../src/DropdownItem.svelte'
  import Popover from '../src/Popover.svelte'

  interface Props {
    mode:
      | 'controlled-popover'
      | 'controlled-dropdown'
      | 'uncontrolled-popover'
      | 'nested-buttons'
      | 'close-on-select'
    open?: boolean
    onOpenChange?: (open: boolean) => void
    onChoose?: (id: string) => void
    onNativeClick?: () => void
    onButtonClick?: () => void
  }

  let {
    mode,
    open = $bindable(false),
    onOpenChange,
    onChoose,
    onNativeClick,
    onButtonClick,
  }: Props = $props()

  export function setOpen(next: boolean) {
    open = next
  }
</script>

{#if mode === 'controlled-popover'}
  <Popover bind:open {onOpenChange}>
    {#snippet trigger()}Details{/snippet}
    <p class="inside">Body</p>
  </Popover>
{:else if mode === 'controlled-dropdown'}
  <Dropdown bind:open {onOpenChange}>
    {#snippet trigger()}Actions{/snippet}
    <DropdownItem onclick={() => onChoose?.('edit')}>Edit</DropdownItem>
    <DropdownItem danger onclick={() => onChoose?.('delete')}>Delete</DropdownItem>
  </Dropdown>
{:else if mode === 'uncontrolled-popover'}
  <Popover {onOpenChange}>
    {#snippet trigger()}Uncontrolled{/snippet}
    <p>Popover body</p>
  </Popover>
{:else if mode === 'nested-buttons'}
  <Dropdown triggerAsChild>
    {#snippet trigger(props)}
      <button {...props} id="authored-btn" class={['authored', props.class]} onclick={onNativeClick}>
        Authored
      </button>
    {/snippet}
    <DropdownItem>Item</DropdownItem>
  </Dropdown>
  <Dropdown triggerAsChild>
    {#snippet trigger(props)}
      <Button {...props} color="primary" onclick={onButtonClick}>Primary Menu</Button>
    {/snippet}
    <DropdownItem>Item</DropdownItem>
  </Dropdown>
  <Popover bind:open {onOpenChange} triggerAsChild>
    {#snippet trigger(props)}
      <Button {...props}>Pop Button</Button>
    {/snippet}
    <p>Pop body</p>
  </Popover>
{:else if mode === 'close-on-select'}
  <Dropdown>
    {#snippet trigger()}Default Close{/snippet}
    <DropdownItem onclick={() => onChoose?.('default')}>Close Me</DropdownItem>
  </Dropdown>
  <Dropdown closeOnSelect={false}>
    {#snippet trigger()}Stay Open{/snippet}
    <DropdownItem onclick={() => onChoose?.('stay')}>Keep Open</DropdownItem>
  </Dropdown>
{/if}
