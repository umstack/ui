<script lang="ts">
  import {
    Accordion,
    AccordionItem,
    Alert,
    Badge,
    Button,
    Checkbox,
    Input,
    Select,
    Switch,
    Tab,
    TabList,
    TabPanel,
    Tabs,
    Textarea,
  } from '../src/index.js'
</script>

<main>
  <Button color="primary" variant="solid" type="submit">Save changes</Button>
  <Button href="/guide" variant="light">Read guide</Button>
  <Alert color="warning" title="Heads up" dismissible>Session expires soon.</Alert>
  <Badge content={5} color="danger"><span>Inbox</span></Badge>

  <form>
    <Input label="Email" name="email" value="ada@example.com" errorMessage="Required field" required />
    <Textarea label="Notes" name="notes" value="Initial notes" description="Max 200 chars" />
    <Switch name="alerts" defaultChecked>Enable alerts</Switch>
    <Checkbox name="terms" defaultChecked>Accept terms</Checkbox>
    <Select
      label="Country"
      name="country"
      defaultValue="ua"
      options={[
        { value: 'ua', label: 'Ukraine' },
        { value: 'pl', label: 'Poland' },
      ]}
    />
  </form>

  <Tabs id="account-tabs" variant="underlined">
    <TabList ariaLabel="Account sections">
      <Tab tabId="profile" selected>Profile</Tab>
      <Tab tabId="security">Security</Tab>
    </TabList>
    <TabPanel tabId="profile">Profile content</TabPanel>
    <TabPanel tabId="security" hidden>Security content</TabPanel>
  </Tabs>

  <Accordion selectionMode="single" variant="bordered">
    <AccordionItem title="FAQ 1" defaultOpen>Answer 1</AccordionItem>
    <AccordionItem title="FAQ 2" disabled>Answer 2</AccordionItem>
  </Accordion>
</main>
