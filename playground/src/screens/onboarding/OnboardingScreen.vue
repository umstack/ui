<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Card, CardBody } from '@umstack/vue/card'
import { Checkbox } from '@umstack/vue/checkbox'
import { Chip } from '@umstack/vue/chip'
import { Progress } from '@umstack/vue/progress'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingStep } from './onboarding'

const { locale = 'en', headingLevel = 1, load = loadOnboarding } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<OnboardingStep[]>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startOnboarding())
const texts = computed(() => onboardingTexts[locale])
const view = computed(() => describeOnboarding(state.value, locale))
const heading = computed(() => `h${nextLevel(headingLevel)}`)

function restart() {
  state.value = restartOnboarding(state.value, locale)
  focusAfterUpdate(() => root.value, '[data-focus]')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="state.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="state = startOnboarding($event)"
  >
    <div ref="root" class="screen-stack">
      <Progress :label="texts.progress" :value="view.percent" :value-label="view.progress" show-value-label />
      <div role="status">
        <Card v-if="view.finished">
          <CardBody>
            <div class="screen-stack">
              <component :is="heading" class="screen-heading">{{ view.finished.title }}</component>
              <p>{{ view.finished.text }}</p>
            </div>
          </CardBody>
        </Card>
      </div>
      <component :is="heading" class="screen-heading" tabindex="-1" data-focus>{{ texts.steps }}</component>
      <ol class="screen-list">
        <li v-for="step in state.steps" :key="step.id" :aria-current="step.id === view.next ? 'step' : undefined">
          <div class="screen-stack">
            <div class="screen-row">
              <Checkbox :model-value="step.status === 'done'" line-through @update:model-value="state = setStep(state, step.id, $event ? 'done' : 'open')">{{ step.title }}</Checkbox>
              <Chip v-if="step.id === view.next" size="sm" variant="flat" color="primary">{{ texts.next }}</Chip>
              <Chip v-if="step.optional" size="sm" variant="flat">{{ step.status === 'skipped' ? texts.skipped : texts.optional }}</Chip>
            </div>
            <p class="screen-text">{{ step.text }}</p>
          </div>
          <div class="screen-row">
            <Button v-if="step.status === 'open'" size="sm" :href="step.href">{{ step.action }}</Button>
            <Button
              v-if="step.optional && step.status !== 'done'" size="sm" variant="light"
              :aria-label="step.status === 'skipped' ? texts.restoreOf(step.title) : texts.skipOf(step.title)"
              @click="state = setStep(state, step.id, step.status === 'skipped' ? 'open' : 'skipped')"
            >
              {{ step.status === 'skipped' ? texts.restore : texts.skip }}
            </Button>
          </div>
        </li>
      </ol>
      <div class="screen-row"><Button variant="light" @click="restart">{{ texts.again }}</Button></div>
    </div>
  </ScreenFrame>
</template>
