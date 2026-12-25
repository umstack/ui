<script lang="ts">
  import { Drawer, DrawerBody } from '@umstack/svelte/drawer'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  let open = $state(false)
</script>

<Drawer open={open}>
  <DrawerBody>
    <Switch />
    <Select />
  </DrawerBody>
</Drawer>
