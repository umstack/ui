# Vue 3 composition with umstack

Import `@umstack/core/css` once in `src/main.ts`, then use `<script setup lang="ts">` with `@umstack/vue` components and composables:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@umstack/vue/button'
import { Input } from '@umstack/vue/input'
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@umstack/vue/modal'
import { useDebouncedValue } from '@umstack/vue/hooks'

const query = ref('')
const debounced = useDebouncedValue(query, 250)
const open = ref(false)

function onSubmit() {
  open.value = true
}
</script>

<template>
  <form @submit.prevent="onSubmit">
    <Input
      v-model="query"
      name="query"
      label="Filter catalog"
      placeholder="Search components"
    />
    <Button type="submit" color="primary" variant="solid">
      Apply filter
    </Button>
    <output aria-live="polite">Active query: {{ debounced }}</output>
  </form>

  <Modal v-model:open="open" size="md">
    <ModalHeader>Filter applied</ModalHeader>
    <ModalBody>Showing results for "{{ query || 'all items' }}".</ModalBody>
    <ModalFooter>
      <Button variant="light" @click="open = false">Close</Button>
    </ModalFooter>
  </Modal>
</template>
```

Key checks:

- `Input` binds via `v-model`, while `Modal` binds via `v-model:open` so Escape, backdrop clicks, and the close button stay synchronized.
- `Button` explicitly sets `type="submit"` inside `<form>`.
- `@umstack/vue` components are native Vue SFCs; do not configure `isCustomElement` for them.
