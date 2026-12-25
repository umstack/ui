<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { User } from '@umstack/vue/user'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData } from './members'

const { locale = 'en', headingLevel = 1, load = loadMembers } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<MembersData>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startMembers())
const texts = computed(() => membersTexts[locale])
const heading = computed(() => `h${nextLevel(headingLevel)}`)

function invite() {
  state.value = sendInvitation(state.value, locale)
  focusAfterUpdate(() => root.value, 'input')
}
function remove(id: string) {
  state.value = removeFromMembers(state.value, id, locale)
  // The row is gone, so the button that brings it back gets the focus.
  focusAfterUpdate(() => root.value, '[data-undo] button')
}
function undo() {
  state.value = undoRemoval(state.value, locale)
  focusAfterUpdate(() => root.value, '[data-focus]')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="state.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="state = startMembers($event)"
  >
    <div ref="root" class="screen-stack">
      <div v-if="state.undo" class="screen-row" data-undo><Button size="sm" @click="undo">{{ texts.undo }}</Button></div>
      <component :is="heading" class="screen-heading">{{ texts.invite }}</component>
      <form class="screen-row screen-row-end" novalidate @submit.prevent="invite">
        <div class="screen-grow">
          <Input :label="texts.email" name="email" type="email" auto-complete="off" :clearable="false" :model-value="state.email" :error-message="state.error" @update:model-value="state = changeInvitation(state, { email: $event ?? '' })" />
        </div>
        <Select :label="texts.role" :options="texts.roles" :value="state.role" @selection-change="state = changeInvitation(state, { role: $event })" />
        <Button type="submit" color="primary">{{ texts.send }}</Button>
      </form>
      <component :is="heading" class="screen-heading" tabindex="-1" data-focus>{{ texts.members }}</component>
      <p class="screen-text">{{ membersCount(state, locale) }}</p>
      <ul class="screen-list">
        <li v-for="member in state.members" :key="member.id">
          <User :name="member.name" :description="member.email" />
          <div class="screen-row">
            <Select :aria-label="texts.roleOf(member.name)" :options="texts.roles" :value="member.role" @update:value="role => { if (role) state = changeRole(state, member.id, role, locale) }" />
            <Button size="sm" variant="light" color="danger" :aria-label="texts.removeOf(member.name)" @click="remove(member.id)">{{ texts.remove }}</Button>
          </div>
        </li>
      </ul>
      <component :is="heading" class="screen-heading">{{ texts.invitations }}</component>
      <p v-if="state.invitations.length === 0" class="screen-text">{{ texts.noInvitations }}</p>
      <ul class="screen-list">
        <li v-for="invitation in state.invitations" :key="invitation.id">
          <div>
            <p>{{ invitation.email }}</p>
            <p class="screen-text">{{ texts.roles.find(role => role.value === invitation.role)?.label }}. {{ texts.invited(formatDate(locale, invitation.date)) }}</p>
          </div>
          <Button size="sm" variant="light" :aria-label="texts.revokeOf(invitation.email)" @click="remove(invitation.id)">{{ texts.revoke }}</Button>
        </li>
      </ul>
    </div>
  </ScreenFrame>
</template>
