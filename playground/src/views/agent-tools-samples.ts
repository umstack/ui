import type { FrameworkId } from '../../../packages/mcp/src/tools.js'

/** Code for the checker on the Agent tools page. `pnpm check:examples` compiles every good sample. */
export const SAMPLE_SNIPPETS: Record<FrameworkId, { bad: string; good: string }> = {
  react: {
    bad: `import { AlertDialog, AlertDialogHeader, Button, Input } from '@umstack/react'

export function BadExample({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Input isRequired />
      <Button variant="primary" iconOnly><svg /></Button>
      <Button>Save</Button>
      <AlertDialog open={open} onClose={() => setOpen(false)}>
        <AlertDialogHeader>Delete item?</AlertDialogHeader>
      </AlertDialog>
    </form>
  )
}`,
    good: `import { AlertDialog, AlertDialogHeading, Button, Input } from '@umstack/react'
import '@umstack/core/css'

export function GoodExample({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Input name="email" label="Work email" required />
      <Button color="primary" iconOnly aria-label="Help"><svg /></Button>
      <Button type="submit" color="primary">Save</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogHeading>Delete item?</AlertDialogHeading>
      </AlertDialog>
    </form>
  )
}`,
  },
  remix: {
    bad: `import { useState } from 'react'
import { Button } from '@umstack/remix/button'

export function BadRemix() {
  const [n] = useState(0)
  return <Button variant="solid" color="primary">Count {n}</Button>
}`,
    good: `import type { Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import '@umstack/core/css'

export function GoodRemix(_handle: Handle) {
  return () => <Button setup={{ variant: 'solid', color: 'primary', type: 'submit' }}>Save</Button>
}`,
  },
  vue: {
    bad: `<script setup lang="ts">
import { Button, Input } from '@umstack/vue'
</script>
<template>
  <form @submit.prevent>
    <Input />
    <Button variant="primary">Save</Button>
  </form>
</template>`,
    good: `<script setup lang="ts">
import { ref } from 'vue'
import { Button, Input } from '@umstack/vue'
import '@umstack/core/css'
const email = ref('')
</script>
<template>
  <form @submit.prevent>
    <Input v-model="email" label="Email" name="email" />
    <Button type="submit" color="primary">Save</Button>
  </form>
</template>`,
  },
  svelte: {
    bad: `<script lang="ts">
  import { Drawer, DrawerBody, Switch } from '@umstack/svelte'
  let open = $state(false)
</script>
<Drawer open={open}><DrawerBody><Switch /></DrawerBody></Drawer>`,
    good: `<script lang="ts">
  import { Drawer, DrawerBody, DrawerHeader, Switch } from '@umstack/svelte'
  import '@umstack/core/css'
  let open = $state(false)
</script>
<Drawer bind:open>
  <DrawerHeader>Settings</DrawerHeader>
  <DrawerBody><Switch>Notifications</Switch></DrawerBody>
</Drawer>`,
  },
  solid: {
    bad: `import { render } from 'solid-js/web'
import { splitProps } from 'solid-js'
import { Stat } from '@umstack/solid/stat'
export function BadSolid(props: { label: string }) {
  const [local] = splitProps(props, ['label'])
  void render
  return <Stat label={local.label} value="42" unknownProp="x" />
}`,
    good: `import { omit } from 'solid-js'
import { Stat } from '@umstack/solid/stat'
import '@umstack/core/css'
export function GoodSolid(props: { label: string }) {
  const rest = omit(props, 'label')
  void rest
  return <Stat label={props.label} value="42" />
}`,
  },
  angular: {
    bad: `import { Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
@Component({
  standalone: true,
  imports: [UmButton],
  template: \`<um-btn [iconOnly]="true" variant="primary"><svg></svg></um-btn>\`,
})
export class BadAngular {}`,
    good: `import { Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
@Component({
  standalone: true,
  imports: [UmButton],
  template: \`<um-btn [iconOnly]="true" color="primary" aria-label="Refresh"><svg></svg></um-btn>\`,
})
export class GoodAngular {}`,
  },
  web: {
    bad: `<form action="/save">
  <um-input></um-input>
  <um-button icon-only><svg></svg></um-button>
  <um-button color="primary">Save</um-button>
</form>`,
    good: `<form action="/save">
  <um-input name="title" label="Title"></um-input>
  <um-button icon-only aria-label="Help"><svg></svg></um-button>
  <um-button type="submit" color="primary">Save</um-button>
</form>`,
  },
}
