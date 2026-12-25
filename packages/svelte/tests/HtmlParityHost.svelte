<script lang="ts">
  import Button from '../src/Button.svelte'
  import Badge from '../src/Badge.svelte'
  import Alert from '../src/Alert.svelte'
  import Divider from '../src/Divider.svelte'
  import Code from '../src/Code.svelte'
  import Kbd from '../src/Kbd.svelte'
  import Spinner from '../src/Spinner.svelte'
  import Progress from '../src/Progress.svelte'
  import Skeleton from '../src/Skeleton.svelte'
  import Link from '../src/Link.svelte'
  import Chip from '../src/Chip.svelte'
  import Card from '../src/Card.svelte'
  import CardBody from '../src/CardBody.svelte'
  import Input from '../src/Input.svelte'
  import Textarea from '../src/Textarea.svelte'
  import Select from '../src/Select.svelte'
  import Checkbox from '../src/Checkbox.svelte'
  import Switch from '../src/Switch.svelte'
  import Tabs from '../src/Tabs.svelte'
  import TabList from '../src/TabList.svelte'
  import Tab from '../src/Tab.svelte'
  import TabPanel from '../src/TabPanel.svelte'
  import Pagination from '../src/Pagination.svelte'
  import Modal from '../src/Modal.svelte'
  import ModalBody from '../src/ModalBody.svelte'
  import EmptyState from '../src/EmptyState.svelte'
  import Stat from '../src/Stat.svelte'
  import Banner from '../src/Banner.svelte'

  let { slug }: { slug: string } = $props()
</script>

{#if slug === 'button'}
  <Button variant="solid" color="primary" size="md">Save</Button>
{:else if slug === 'badge'}
  <Badge content="New"><span>Inbox</span></Badge>
{:else if slug === 'alert'}
  <Alert color="warning" title="Heads up">Check settings</Alert>
{:else if slug === 'divider'}
  <Divider />
{:else if slug === 'code'}
  <Code>pnpm test</Code>
{:else if slug === 'kbd'}
  <Kbd>K</Kbd>
{:else if slug === 'spinner'}
  <Spinner label="Loading" />
{:else if slug === 'progress'}
  <Progress value={40} label="Upload" />
{:else if slug === 'skeleton'}
  <Skeleton />
{:else if slug === 'link'}
  <Link href="https://example.com">Docs</Link>
{:else if slug === 'chip'}
  <Chip color="primary">Beta</Chip>
{:else if slug === 'card'}
  <Card><CardBody>Summary</CardBody></Card>
{:else if slug === 'input'}
  <Input label="Email" name="email" />
{:else if slug === 'textarea'}
  <Textarea label="Notes" name="notes" />
{:else if slug === 'select'}
  <Select label="City" options={[{ value: 'kyiv', label: 'Kyiv' }]} />
{:else if slug === 'checkbox'}
  <Checkbox>Accept</Checkbox>
{:else if slug === 'switch'}
  <Switch>Alerts</Switch>
{:else if slug === 'tabs'}
  <Tabs>
    <TabList>
      <Tab tabId="one" selected={true}>One</Tab>
      <Tab tabId="two" selected={false}>Two</Tab>
    </TabList>
    <TabPanel tabId="one" hidden={false}>First</TabPanel>
    <TabPanel tabId="two" hidden={true}>Second</TabPanel>
  </Tabs>
{:else if slug === 'pagination'}
  <Pagination total={5} defaultPage={1} />
{:else if slug === 'modal'}
  <Modal><ModalBody>Dialog body</ModalBody></Modal>
{:else if slug === 'empty-state'}
  <EmptyState title="No items" />
{:else if slug === 'stat'}
  <Stat label="Active" value="42" />
{:else if slug === 'banner'}
  <Banner>Maintenance tonight</Banner>
{/if}
