<script setup lang="ts">
import { ref } from 'vue'
import { Chip } from '@umstack/vue/chip'
import { EmptyState } from '@umstack/vue/empty-state'
import { Pagination } from '@umstack/vue/pagination'
import { SearchInput } from '@umstack/vue/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import '@umstack/core/css'

const query = ref('')
const page = ref(1)
const users = ref([{ id: '1', name: 'Olena Koval', role: 'Admin' }])
</script>

<template>
  <section>
    <SearchInput :value="query" :on-value-change="(next: string) => { query = next }" label="Search users" placeholder="Filter by name" />
    <Table v-if="users.length > 0" aria-label="Workspace users">
      <TableHeader>
        <TableColumn>Name</TableColumn>
        <TableColumn>Status</TableColumn>
      </TableHeader>
      <TableBody>
        <TableRow v-for="user in users" :key="user.id">
          <TableCell>{{ user.name }}</TableCell>
          <TableCell><Chip color="success" variant="flat">{{ user.role }}</Chip></TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <EmptyState v-else title="No matching users">Try a different search query.</EmptyState>
    <Pagination :total="8" :page="page" @page-change="(next) => { page = next }" show-controls />
  </section>
</template>
