<script lang="ts">
  import type { AutocompleteItem, SelectOption } from '@umstack/core'
  import Button from '../src/Button.svelte'
  import Tooltip from '../src/Tooltip.svelte'
  import Select from '../src/Select.svelte'
  import Checkbox from '../src/Checkbox.svelte'
  import CheckboxGroup from '../src/CheckboxGroup.svelte'
  import Radio from '../src/Radio.svelte'
  import RadioGroup from '../src/RadioGroup.svelte'
  import Tabs from '../src/Tabs.svelte'
  import TabList from '../src/TabList.svelte'
  import Tab from '../src/Tab.svelte'
  import TabPanel from '../src/TabPanel.svelte'
  import Accordion from '../src/Accordion.svelte'
  import AccordionItem from '../src/AccordionItem.svelte'
  import Autocomplete from '../src/Autocomplete.svelte'
  import MultiAutocomplete from '../src/MultiAutocomplete.svelte'

  interface Props {
    mode:
      | 'buttons500'
      | 'tooltips500'
      | 'selects500'
      | 'checkboxGroup50'
      | 'radioGroup50'
      | 'tabs50'
      | 'accordion50'
      | 'autocomplete'
      | 'multiAutocomplete'
    disabled?: boolean
    selectOptions?: SelectOption[]
    selectValue?: string
    activeTab?: string
    items?: AutocompleteItem[]
  }

  let {
    mode,
    disabled = false,
    selectOptions = [],
    selectValue = 'item-0',
    activeTab = 't-0',
    items = [],
  }: Props = $props()

  let radioValue = $state<string | undefined>('r-0')
  const count500 = Array.from({ length: 500 }, (_, i) => i)
  const count50 = Array.from({ length: 50 }, (_, i) => i)
</script>

{#if mode === 'buttons500'}
  <div>
    {#each count500 as i (i)}
      <Button {disabled}>Btn {i}</Button>
    {/each}
  </div>
{:else if mode === 'tooltips500'}
  <div>
    {#each count500 as i (i)}
      <Tooltip content={`Tip ${i}`}><button type="button">T{i}</button></Tooltip>
    {/each}
  </div>
{:else if mode === 'selects500'}
  <div>
    {#each count500 as i (i)}
      <Select options={selectOptions} value={selectValue} aria-label={`S${i}`} />
    {/each}
  </div>
{:else if mode === 'checkboxGroup50'}
  <form>
    <CheckboxGroup label="Group" defaultValue={['c-0']}>
      {#each count50 as i (i)}
        <Checkbox value={`c-${i}`}>Item {i}</Checkbox>
      {/each}
    </CheckboxGroup>
  </form>
{:else if mode === 'radioGroup50'}
  <RadioGroup bind:value={radioValue}>
    {#each count50 as i (i)}
      <Radio value={`r-${i}`}>Radio {i}</Radio>
    {/each}
  </RadioGroup>
{:else if mode === 'tabs50'}
  <Tabs>
    <TabList ariaLabel="Bench tabs">
      {#each count50 as i (i)}
        <Tab tabId={`t-${i}`} selected={activeTab === `t-${i}`}>Tab {i}</Tab>
      {/each}
    </TabList>
    {#each count50 as i (i)}
      <TabPanel tabId={`t-${i}`} hidden={activeTab !== `t-${i}`}>Panel {i}</TabPanel>
    {/each}
  </Tabs>
{:else if mode === 'accordion50'}
  <Accordion selectionMode="single">
    {#each count50 as i (i)}
      <AccordionItem title={`Item ${i}`} defaultOpen={i === 0}>Body {i}</AccordionItem>
    {/each}
  </Accordion>
{:else if mode === 'autocomplete'}
  <Autocomplete {items} aria-label="Search" />
{:else if mode === 'multiAutocomplete'}
  <MultiAutocomplete {items} label="Multi" virtualized={true} />
{/if}
