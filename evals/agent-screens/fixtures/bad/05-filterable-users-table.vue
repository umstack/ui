<script setup lang="ts">
import { SearchInput } from 'packages/vue/src/search-input.ts'
import { Pagination } from '@umstack/vue/pagination'
</script>

<template>
  <section style="color: #333333">
    <SearchInput />
    <Pagination :total="8" size="xxl" />
  </section>
</template>
