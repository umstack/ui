<script lang="ts">
  import Listbox from '../src/Listbox.svelte'
  import ListboxItem from '../src/ListboxItem.svelte'
  import ListboxSection from '../src/ListboxSection.svelte'
  import Menu from '../src/Menu.svelte'
  import MenuItem from '../src/MenuItem.svelte'
  import MenuSection from '../src/MenuSection.svelte'

  interface Props {
    mode:
      | 'standalone-listbox'
      | 'standalone-menu'
      | 'listbox-nav'
      | 'listbox-rtl'
      | 'menu-nav'
      | 'menu-keep-open'
      | 'listbox-multi'
      | 'authored-selected-listbox'
      | 'authored-selected-menu'
      | 'latest-callbacks'
      | 'reactive-mutations'
    onAction?: (key: string) => void
    onItemAction?: (key: string) => void
    onItemClick?: (e: MouseEvent) => void
    onDisabledClick?: (e: MouseEvent) => void
    onSelectionChange?: (keys: string[]) => void
    onClose?: (reason: 'select' | 'escape' | 'tab') => void
  }

  let {
    mode,
    onAction,
    onItemAction,
    onItemClick,
    onDisabledClick,
    onSelectionChange,
    onClose,
  }: Props = $props()

  let currentAction = $state<((key: string) => void) | undefined>(undefined)
  let selected = $state<string[]>(['apple'])
  let disabledKeys = $state<string[]>([])
  let items = $state([
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
  ])

  export function setAction(fn: (key: string) => void) {
    currentAction = fn
  }

  export function getSelected() {
    return [...selected]
  }

  export function mutateInPlace() {
    items.push({ value: 'cherry', label: 'Cherry' })
    selected.push('cherry')
    disabledKeys.push('banana')
  }

  export function setItemCount(count: number) {
    items = Array.from({ length: count }, (_, index) => ({ value: `item-${index}`, label: `Item ${index}` }))
  }

  export function replaceFirstItem() {
    items[0] = { value: 'apricot', label: 'Apricot' }
    selected[0] = 'apricot'
  }
</script>

{#if mode === 'standalone-listbox'}
  <div>
    <ListboxItem onclick={onItemClick}>Rename <button type="button">Help</button></ListboxItem>
    <ListboxItem disabled onclick={onItemClick}>Delete</ListboxItem>
  </div>
{:else if mode === 'standalone-menu'}
  <div>
    <MenuItem onclick={onItemClick}>Rename <button type="button">Help</button></MenuItem>
    <MenuItem disabled onclick={onItemClick}>Delete</MenuItem>
  </div>
{:else if mode === 'listbox-nav'}
  <Listbox label="Fruit" selectionMode="single" {onAction} {onSelectionChange}>
    <ListboxSection title="Available">
      <ListboxItem value="apple" onAction={onItemAction} onclick={onItemClick}>Apple</ListboxItem>
      <ListboxItem value="banana" disabled onclick={onItemClick}>Banana</ListboxItem>
      <ListboxItem value="cherry">Cherry</ListboxItem>
    </ListboxSection>
  </Listbox>
{:else if mode === 'listbox-rtl'}
  <div dir="rtl">
    <Listbox aria-label="Steps" orientation="horizontal" loop={false}>
      <ListboxItem value="one">One</ListboxItem>
      <ListboxItem value="two">Two</ListboxItem>
      <ListboxItem value="three">Three</ListboxItem>
    </Listbox>
  </div>
{:else if mode === 'menu-nav'}
  <Menu aria-label="File" selectionMode="single" {onAction} {onClose}>
    <MenuSection title="Actions">
      <MenuItem value="open" onclick={onItemClick}>Open</MenuItem>
      <MenuItem value="share" disabled onclick={onDisabledClick}>Share</MenuItem>
      <MenuItem value="delete">Delete</MenuItem>
    </MenuSection>
  </Menu>
{:else if mode === 'menu-keep-open'}
  <Menu aria-label="Columns" selectionMode="multiple" closeOnSelect={false} bind:selectedKeys={selected} {onClose}>
    <MenuItem value="apple">Apple</MenuItem>
    <MenuItem value="banana">Banana</MenuItem>
  </Menu>
{:else if mode === 'listbox-multi'}
  <Listbox aria-label="Cities" selectionMode="multiple" disabledKeys={['odesa']} {onSelectionChange}>
    <ListboxItem value="kyiv" onclick={onItemClick} onAction={onItemAction}>Kyiv</ListboxItem>
    <ListboxItem value="lviv">Lviv</ListboxItem>
    <ListboxItem value="odesa" onclick={onDisabledClick}>Odesa</ListboxItem>
    <ListboxItem value="kharkiv">Kharkiv</ListboxItem>
  </Listbox>
{:else if mode === 'authored-selected-listbox'}
  <Listbox aria-label="Views">
    <ListboxItem selected>List</ListboxItem>
    <ListboxItem>Grid</ListboxItem>
  </Listbox>
{:else if mode === 'authored-selected-menu'}
  <Menu aria-label="Views">
    <MenuItem selected>List</MenuItem>
    <MenuItem>Grid</MenuItem>
  </Menu>
{:else if mode === 'latest-callbacks'}
  <Listbox aria-label="Letters" onAction={currentAction ?? onAction}>
    <ListboxItem value="a">Alpha</ListboxItem>
  </Listbox>
{:else if mode === 'reactive-mutations'}
  <Listbox
    aria-label="Fruit"
    selectionMode="multiple"
    bind:selectedKeys={selected}
    {disabledKeys}
  >
    {#each items as item (item.value)}
      <ListboxItem value={item.value}>{item.label}</ListboxItem>
    {/each}
  </Listbox>
{/if}
