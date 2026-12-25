<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Chip } from '@umstack/vue/chip'
import { EmptyState } from '@umstack/vue/empty-state'
import { Pagination } from '@umstack/vue/pagination'
import { SearchInput } from '@umstack/vue/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import '@umstack/core/css'

const pageSize = 2
const users = [
  { id: '1', name: 'Olena Koval', role: 'Admin', active: true },
  { id: '2', name: 'Taras Bondar', role: 'Editor', active: true },
  { id: '3', name: 'Iryna Melnyk', role: 'Viewer', active: false },
]
const query = ref('')
const page = ref(1)
const matching = computed(() => users.filter(user => user.name.toLowerCase().includes(query.value.trim().toLowerCase())))
const pageCount = computed(() => Math.max(1, Math.ceil(matching.value.length / pageSize)))
const visible = computed(() => matching.value.slice((page.value - 1) * pageSize, page.value * pageSize))

watch(query, () => { page.value = 1 })
</script>

<template>
  <section>
    <SearchInput :value="query" label="Search users" placeholder="Filter by name" @value-change="(next: string) => { query = next }" />
    <Table v-if="visible.length > 0" aria-label="Workspace users">
      <TableHeader>
        <TableColumn>Name</TableColumn>
        <TableColumn>Role</TableColumn>
        <TableColumn>Status</TableColumn>
      </TableHeader>
      <TableBody>
        <TableRow v-for="user in visible" :key="user.id">
          <TableCell>{{ user.name }}</TableCell>
          <TableCell>{{ user.role }}</TableCell>
          <TableCell>
            <Chip :color="user.active ? 'success' : 'default'" variant="flat">{{ user.active ? 'Active' : 'Suspended' }}</Chip>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <EmptyState v-else title="No matching users">Try a different name.</EmptyState>
    <Pagination :total="pageCount" :page="page" show-controls @page-change="(next: number) => { page = next }" />
  </section>
</template>
