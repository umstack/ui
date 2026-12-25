<script setup lang="ts">
import { ref } from 'vue'
import type { SelectOption } from '@umstack/core/types'

// Components (<UmCard>, <UmInput>, <UmSelect>, <UmButton>, <UmAlert>) and
// composables (useDisclosure) are auto-imported by `@umstack/vue/nuxt`.
const studentName = ref('')
const department = ref('cs')
const savedMessage = ref('')
const errorMessage = ref('')

const departments: SelectOption[] = [
  { value: 'cs', label: 'Computer Science' },
  { value: 'math', label: 'Applied Mathematics' },
  { value: 'design', label: 'Interaction Design' },
]

function onSubmit() {
  if (!studentName.value.trim()) {
    errorMessage.value = 'Enter a student name.'
    savedMessage.value = ''
    return
  }
  errorMessage.value = ''
  savedMessage.value = `Saved ${studentName.value.trim()} (${department.value}).`
}
</script>

<template>
  <main>
    <form @submit.prevent="onSubmit" novalidate>
      <UmCard>
        <UmCardHeader>
          <h1>umstack + Nuxt 4 Auto-Import</h1>
        </UmCardHeader>
        <UmCardBody>
          <div style="display: grid; gap: 1rem;">
            <UmInput
              v-model="studentName"
              name="studentName"
              label="Student name"
              placeholder="Oksana Melnyk"
              :error-message="errorMessage || undefined"
              required
            />
            <UmSelect
              v-model:value="department"
              name="department"
              label="Department"
              :options="departments"
            />
            <UmAlert v-if="savedMessage" color="success" :title="savedMessage" />
          </div>
        </UmCardBody>
        <UmCardFooter>
          <UmButton type="submit" color="primary">Save profile</UmButton>
        </UmCardFooter>
      </UmCard>
    </form>
  </main>
</template>
