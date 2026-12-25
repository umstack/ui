<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Card, CardBody } from '@umstack/vue/card'
import { Chip } from '@umstack/vue/chip'
import { EmptyState } from '@umstack/vue/empty-state'
import { Select } from '@umstack/vue/select'
import { Textarea } from '@umstack/vue/textarea'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

const { locale = 'en', headingLevel = 1, load = loadApprovals } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<ApprovalRequest[]>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startApprovals())
const texts = computed(() => approvalsTexts[locale])
const level = computed(() => nextLevel(headingLevel))
const requests = computed(() => visibleApprovals(state.value))
const request = computed(() => selectedApproval(state.value))

function show(next: ApprovalsState) {
  state.value = next
  focusAfterUpdate(() => root.value, next.error ? 'textarea' : '[data-focus]')
}
function decide(decision: Decision) {
  show(decideApproval(state.value, decision, locale))
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="state.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="state = startApprovals($event)"
  >
    <div ref="root" class="screen-stack">
      <div class="screen-row screen-row-end">
        <Select :label="texts.filter" :options="texts.filters" :value="state.filter" @selection-change="state = filterApprovals(state, $event)" />
        <p class="screen-text">{{ approvalsCount(state, locale) }}</p>
      </div>
      <div v-if="requests.length === 0" class="screen-stack">
        <component :is="`h${level}`" class="screen-heading" tabindex="-1" data-focus>{{ state.filter === 'pending' ? texts.clearTitle : texts.noneTitle }}</component>
        <EmptyState :title="state.filter === 'pending' ? texts.clearText : texts.noneText" :heading-level="nextLevel(level)">
          <template #action><Button @click="show(filterApprovals(state, 'all'))">{{ texts.showAll }}</Button></template>
        </EmptyState>
      </div>
      <div v-else class="screen-split">
        <ul class="screen-list" :aria-label="texts.list">
          <li v-for="item in requests" :key="item.id">
            <button type="button" class="screen-choice" :aria-current="item.id === request?.id" @click="show(selectApproval(state, item.id))">
              <span>{{ item.title }}</span>
              <span class="screen-text">{{ item.author }}</span>
              <Chip size="sm" variant="flat" :color="approvalColors[item.status]">{{ texts.statuses[item.status] }}</Chip>
            </button>
          </li>
        </ul>
        <Card v-if="request" :key="request.id">
          <CardBody>
            <div class="screen-stack">
              <component :is="`h${level}`" class="screen-heading" tabindex="-1" data-focus>{{ request.title }}</component>
              <p class="screen-text">{{ texts.from }}: {{ request.author }}. {{ texts.sent }}: {{ formatDate(locale, request.date, true) }}</p>
              <p>{{ request.text }}</p>
              <template v-if="request.status === 'pending'">
                <Textarea :label="texts.note" label-placement="outside" :description="texts.noteHint" :model-value="state.note" :error-message="state.error" @update:model-value="state = writeApprovalNote(state, $event ?? '')" />
                <div class="screen-row">
                  <Button color="success" @click="decide('approved')">{{ texts.approve }}</Button>
                  <Button @click="decide('changes')">{{ texts.changes }}</Button>
                  <Button color="danger" variant="light" @click="decide('rejected')">{{ texts.reject }}</Button>
                </div>
              </template>
              <p v-else>{{ texts.statuses[request.status] }}{{ request.note && `: ${request.note}` }}</p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  </ScreenFrame>
</template>
