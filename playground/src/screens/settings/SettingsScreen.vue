<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Chip } from '@umstack/vue/chip'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { Switch } from '@umstack/vue/switch'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/vue/tabs'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, tabFromEvent, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsTab, type SettingsValues } from './settings'

const { locale = 'en', headingLevel = 1, load = loadSettings } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<SettingsValues>
}>()

const root = useTemplateRef<HTMLElement>('root')
const settings = shallowRef(startSettings())
const texts = computed(() => settingsTexts[locale])
const values = computed(() => settings.value.values)
const unsaved = computed(() => hasUnsavedSettings(settings.value))

function change(part: Partial<SettingsValues>) {
  settings.value = changeSettings(settings.value, part)
}
function openTab(event: Event) {
  const tab = tabFromEvent(event)
  if (tab) settings.value = { ...settings.value, tab: tab as SettingsTab }
}
function save() {
  settings.value = saveSettings(settings.value, locale)
  focusAfterUpdate(() => root.value, 'input[aria-invalid="true"]')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="settings.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="settings = startSettings($event)"
  >
    <form ref="root" class="screen-stack" novalidate @submit.prevent="save">
      <Tabs>
        <TabList :aria-label="texts.tabsLabel" @click="openTab" @keydown="openTab">
          <Tab v-for="tab in settingsTabs" :key="tab" :tab-id="tab" :selected="settings.tab === tab">{{ texts.tabs[tab] }}</Tab>
        </TabList>
        <TabPanel tab-id="profile" :hidden="settings.tab !== 'profile'">
          <div class="screen-grid screen-grid-wide">
            <Input :label="texts.name" name="name" auto-complete="name" :clearable="false" :model-value="values.name" :error-message="settings.errors.name" @update:model-value="change({ name: $event })" />
            <Input :label="texts.email" name="email" type="email" auto-complete="email" :clearable="false" :model-value="values.email" :error-message="settings.errors.email" @update:model-value="change({ email: $event })" />
          </div>
        </TabPanel>
        <TabPanel tab-id="region" :hidden="settings.tab !== 'region'">
          <div class="screen-grid screen-grid-wide">
            <Select :label="texts.timeZone" :options="texts.timeZones" :value="values.timeZone" @selection-change="change({ timeZone: $event })" />
            <Select :label="texts.weekStart" :options="texts.weekStarts" :value="values.weekStart" @selection-change="change({ weekStart: $event })" />
          </div>
        </TabPanel>
        <TabPanel tab-id="privacy" :hidden="settings.tab !== 'privacy'">
          <div class="screen-stack">
            <Switch :model-value="values.showProfile" @update:model-value="change({ showProfile: $event })">{{ texts.showProfile }}</Switch>
            <Switch :model-value="values.shareProgress" @update:model-value="change({ shareProgress: $event })">{{ texts.shareProgress }}</Switch>
          </div>
        </TabPanel>
      </Tabs>
      <div class="screen-row">
        <Button type="submit" color="primary">{{ texts.save }}</Button>
        <Button variant="light" @click="settings = discardSettings(settings, locale)">{{ texts.discard }}</Button>
        <Chip size="sm" variant="flat" :color="unsaved ? 'warning' : 'default'">{{ unsaved ? texts.dirty : texts.clean }}</Chip>
      </div>
    </form>
  </ScreenFrame>
</template>
