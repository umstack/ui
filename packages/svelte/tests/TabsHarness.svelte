<script lang="ts">
  import Tab from '../src/Tab.svelte'
  import TabList from '../src/TabList.svelte'
  import TabPanel from '../src/TabPanel.svelte'
  import Tabs from '../src/Tabs.svelte'

  interface Props {
    mode?: 'groups' | 'standalone'
  }

  let { mode = 'groups' }: Props = $props()
</script>

{#if mode === 'groups'}
  <div>
    <Tabs>
      <TabList ariaLabel="First group">
        <Tab tabId="summary" selected>Summary</Tab>
        <Tab tabId="a/b c">Special</Tab>
      </TabList>
      <TabPanel tabId="summary">First summary</TabPanel>
      <TabPanel tabId="a/b c" hidden>First special</TabPanel>
    </Tabs>
    <Tabs>
      <TabList ariaLabel="Second group">
        <Tab tabId="summary" selected>Summary</Tab>
        <Tab tabId="a/b c">Special</Tab>
      </TabList>
      <TabPanel tabId="summary">Second summary</TabPanel>
      <TabPanel tabId="a/b c" hidden>Second special</TabPanel>
    </Tabs>
    <Tabs id="billing">
      <TabList ariaLabel="Billing group">
        <Tab tabId="summary" selected>Summary</Tab>
      </TabList>
      <TabPanel tabId="summary">Billing summary</TabPanel>
    </Tabs>
  </div>
{:else}
  <div>
    <Tab tabId="a/b c" selected>Standalone</Tab>
    <TabPanel tabId="a/b c">Standalone panel</TabPanel>
  </div>
{/if}
