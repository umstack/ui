<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Alert } from '@umstack/vue/alert'
import { Button } from '@umstack/vue/button'
import { Input } from '@umstack/vue/input'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthState } from './auth'

const { locale = 'en', headingLevel = 1, load = loadAuth } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<AuthData>
}>()

const root = useTemplateRef<HTMLElement>('root')
const data = shallowRef(sampleAuth)
const auth = shallowRef(startAuth())
const texts = computed(() => authTexts[locale])
const step = computed(() => texts.value.steps[auth.value.step])
const form = computed(() => authForm(auth.value.step, locale))

function show(next: AuthState) {
  focusAfterUpdate(() => root.value, authFocus(auth.value, next))
  auth.value = next
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="auth.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="data = $event"
  >
    <div ref="root" class="screen-stack screen-narrow">
      <component :is="`h${nextLevel(headingLevel)}`" class="screen-heading" tabindex="-1" data-focus>{{ step.title }}</component>
      <p class="screen-text">{{ step.text }}</p>
      <form :key="auth.step" class="screen-stack" novalidate @submit.prevent="show(submitAuth(auth, data, locale))">
        <Input
          v-for="field in form.fields" :key="field.name"
          :label="field.label" :name="field.name" :type="field.type" :auto-complete="field.autocomplete"
          :description="field.hint" :error-message="auth.errors[field.name]" :clearable="false"
          :model-value="auth.values[field.name]" @update:model-value="auth = changeAuth(auth, field.name, $event ?? '')"
        />
        <Alert v-if="auth.formError" color="danger">{{ auth.formError }}</Alert>
        <Button type="submit" color="primary" full-width>{{ step.submit }}</Button>
      </form>
      <Button v-for="link in form.links" :key="link.step" variant="light" @click="show(goToAuth(auth, link.step))">{{ link.label }}</Button>
      <p class="screen-text">{{ texts.sample(data) }}</p>
    </div>
  </ScreenFrame>
</template>
