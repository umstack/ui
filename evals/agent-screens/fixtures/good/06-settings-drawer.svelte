<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@umstack/svelte/drawer'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import '@umstack/core/css'

  let open = $state(false)
  let notifications = $state(true)
  let locale = $state('uk')
  const options = [
    { value: 'uk', label: 'Українська' },
    { value: 'en', label: 'English' },
  ]
</script>

<Button variant="flat" onclick={() => { open = true }}>Workspace settings</Button>

<Drawer bind:open placement="right">
  <DrawerHeader>Workspace settings</DrawerHeader>
  <DrawerBody>
    <Switch checked={notifications} onValueChange={(next) => { notifications = next }}>
      Email notifications
    </Switch>
    <Select label="Default language" {options} value={locale} onSelectionChange={(next) => { locale = next }} />
  </DrawerBody>
  <DrawerFooter>
    <Button variant="light" onclick={() => { open = false }}>Close</Button>
  </DrawerFooter>
</Drawer>
