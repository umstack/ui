import type { SelectOption } from '@umstack/core'
import type { FrameworkId } from './framework-preference'
import { getLocale, type Locale } from './i18n'

export interface CompareScreenCopy {
  readonly heading: string
  readonly studentLabel: string
  readonly studentPlaceholder: string
  readonly studentError: string
  readonly trackLabel: string
  readonly tracks: SelectOption[]
  readonly remindersLabel: string
  readonly termsLabel: string
  readonly termsError: string
  readonly submitLabel: string
  readonly resetLabel: string
  readonly savedTitle: string
  readonly savedBody: (student: string, trackLabel: string, reminders: boolean) => string
  readonly errorTitle: string
  readonly remindersOn: string
  readonly remindersOff: string
}

export function getCompareScreenCopy(locale: Locale = getLocale()): CompareScreenCopy {
  if (locale === 'uk') {
    return {
      heading: 'Запис на курс',
      studentLabel: 'Ім’я студента',
      studentPlaceholder: 'Наприклад, Олена Коваль',
      studentError: 'Введіть ім’я студента перед надсиланням.',
      trackLabel: 'Напрямок навчання',
      tracks: [
        { value: 'web', label: 'Веброзробка' },
        { value: 'data', label: 'Аналіз даних' },
        { value: 'security', label: 'Кібербезпека' },
      ],
      remindersLabel: 'Щотижневі нагадування про дедлайни',
      termsLabel: 'Погоджуюся з правилами силабусу',
      termsError: 'Потрібна згода з правилами силабусу.',
      submitLabel: 'Записатися',
      resetLabel: 'Скинути',
      savedTitle: 'Заявку збережено',
      savedBody: (student, track, reminders) =>
        `${student} · ${track} · ${reminders ? 'нагадування увімкнено' : 'без нагадувань'}`,
      errorTitle: 'Перевірте поля форми',
      remindersOn: 'увімкнено',
      remindersOff: 'вимкнено',
    }
  }

  return {
    heading: 'Course enrollment',
    studentLabel: 'Student name',
    studentPlaceholder: 'e.g. Olena Koval',
    studentError: 'Enter a student name before submitting.',
    trackLabel: 'Study track',
    tracks: [
      { value: 'web', label: 'Web engineering' },
      { value: 'data', label: 'Data analysis' },
      { value: 'security', label: 'Cybersecurity' },
    ],
    remindersLabel: 'Send weekly deadline reminders',
    termsLabel: 'I agree to the syllabus terms',
    termsError: 'Accept the syllabus terms to continue.',
    submitLabel: 'Enroll',
    resetLabel: 'Reset',
    savedTitle: 'Enrollment saved',
    savedBody: (student, track, reminders) =>
      `${student} · ${track} · ${reminders ? 'reminders on' : 'reminders off'}`,
    errorTitle: 'Check the highlighted fields',
    remindersOn: 'on',
    remindersOff: 'off',
  }
}

export function trackLabelFor(tracks: readonly SelectOption[], value: string): string {
  return tracks.find(item => item.value === value)?.label ?? value
}

export const COMPARE_SNIPPETS: Readonly<Record<FrameworkId, { language: string; code: string }>> = {
  web: {
    language: 'html',
    code: `<script type="module">
  import '@umstack/web'
</script>

<form id="enroll-form">
  <um-input name="student" label="Student name" required></um-input>
  <um-select name="track" label="Study track" value="web"
    options='[{"value":"web","label":"Web engineering"},{"value":"data","label":"Data analysis"},{"value":"security","label":"Cybersecurity"}]'>
  </um-select>
  <um-switch name="reminders" checked>Send weekly deadline reminders</um-switch>
  <um-checkbox name="terms" required>I agree to the syllabus terms</um-checkbox>
  <um-button type="submit" color="primary">Enroll</um-button>
  <um-button type="reset" variant="bordered">Reset</um-button>
</form>`,
  },
  remix: {
    language: 'tsx',
    code: `import { on, type Handle } from '@remix-run/component'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/remix'

export function EnrollmentScreen(handle: Handle) {
  let student = '', track = 'web', reminders = true, terms = false, saved = ''
  return () => (
    <form mix={on('submit', e => { e.preventDefault(); saved = student; void handle.update() })}>
      <Input name="student" label="Student name" value={student} required
        onValueChange={next => { student = next; void handle.update() }} />
      <Select name="track" label="Study track" value={track} options={tracks}
        onSelectionChange={next => { track = next; void handle.update() }} />
      <Switch name="reminders" checked={reminders}
        onValueChange={next => { reminders = next; void handle.update() }}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" checked={terms} required
        onValueChange={next => { terms = next; void handle.update() }}>
        I agree to the syllabus terms
      </Checkbox>
      <Button setup={{ type: 'submit', color: 'primary' }}>Enroll</Button>
      <Button setup={{ type: 'reset', variant: 'bordered' }}>Reset</Button>
      {saved && <Alert setup={{ color: 'success' }} title="Enrollment saved">{saved}</Alert>}
    </form>
  )
}`,
  },
  react: {
    language: 'tsx',
    code: `import { useState } from 'react'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/react'

export function EnrollmentScreen() {
  const [student, setStudent] = useState('')
  const [track, setTrack] = useState('web')
  const [reminders, setReminders] = useState(true)
  const [terms, setTerms] = useState(false)
  const [saved, setSaved] = useState('')

  return (
    <form onSubmit={e => { e.preventDefault(); setSaved(student) }}>
      <Input name="student" label="Student name" value={student} required
        onChange={e => setStudent(e.target.value)} />
      <Select name="track" label="Study track" value={track} options={tracks}
        onSelectionChange={setTrack} />
      <Switch name="reminders" checked={reminders}
        onChange={e => setReminders(e.target.checked)}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" checked={terms} required onValueChange={setTerms}>
        I agree to the syllabus terms
      </Checkbox>
      <Button type="submit" color="primary">Enroll</Button>
      <Button type="reset" variant="bordered">Reset</Button>
      {saved && <Alert color="success" title="Enrollment saved">{saved}</Alert>}
    </form>
  )
}`,
  },
  vue: {
    language: 'vue',
    code: `<script setup lang="ts">
import { ref } from 'vue'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/vue'

const student = ref('')
const track = ref('web')
const reminders = ref(true)
const terms = ref(false)
const saved = ref('')
</script>

<template>
  <form @submit.prevent="saved = student">
    <Input v-model="student" name="student" label="Student name" required />
    <Select v-model:value="track" name="track" label="Study track" :options="tracks" />
    <Switch v-model="reminders" name="reminders">Send weekly deadline reminders</Switch>
    <Checkbox v-model="terms" name="terms" required>I agree to the syllabus terms</Checkbox>
    <Button type="submit" color="primary">Enroll</Button>
    <Button type="reset" variant="bordered">Reset</Button>
    <Alert v-if="saved" color="success" title="Enrollment saved">{{ saved }}</Alert>
  </form>
</template>`,
  },
  svelte: {
    language: 'svelte',
    code: `<script lang="ts">
  import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/svelte'

  let student = $state('')
  let track = $state('web')
  let reminders = $state(true)
  let terms = $state(false)
  let saved = $state('')
</script>

<form onsubmit={e => { e.preventDefault(); saved = student }}>
  <Input name="student" label="Student name" bind:value={student} required />
  <Select name="track" label="Study track" bind:value={track} options={tracks} />
  <Switch name="reminders" bind:checked={reminders}>Send weekly deadline reminders</Switch>
  <Checkbox name="terms" bind:checked={terms} required>I agree to the syllabus terms</Checkbox>
  <Button type="submit" color="primary">Enroll</Button>
  <Button type="reset" variant="bordered">Reset</Button>
  {#if saved}<Alert color="success" title="Enrollment saved">{saved}</Alert>{/if}
</form>`,
  },
  solid: {
    language: 'tsx',
    code: `import { createSignal, Show } from 'solid-js'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/solid'

export function EnrollmentScreen() {
  const [student, setStudent] = createSignal('')
  const [track, setTrack] = createSignal('web')
  const [reminders, setReminders] = createSignal(true)
  const [terms, setTerms] = createSignal(false)
  const [saved, setSaved] = createSignal('')

  return (
    <form onSubmit={e => { e.preventDefault(); setSaved(student()) }}>
      <Input name="student" label="Student name" value={student()} required
        onValueChange={setStudent} />
      <Select name="track" label="Study track" value={track()} options={tracks}
        onSelectionChange={setTrack} />
      <Switch name="reminders" checked={reminders()}
        onChange={e => setReminders(e.currentTarget.checked)}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" checked={terms()} required onValueChange={setTerms}>
        I agree to the syllabus terms
      </Checkbox>
      <Button type="submit" color="primary">Enroll</Button>
      <Button type="reset" variant="bordered">Reset</Button>
      <Show when={saved()}><Alert color="success" title="Enrollment saved">{saved()}</Alert></Show>
    </form>
  )
}`,
  },
  angular: {
    language: 'ts',
    code: `import { Component, signal } from '@angular/core'
import { UmAlert, UmButton, UmCheckbox, UmInput, UmSelect, UmSwitch } from '@umstack/angular'

@Component({
  selector: 'app-enrollment-screen',
  imports: [UmAlert, UmButton, UmCheckbox, UmInput, UmSelect, UmSwitch],
  template: \`
    <form (submit)="$event.preventDefault(); save()">
      <um-inp name="student" label="Student name" [value]="student()" (valueChange)="student.set($event)" [required]="true" />
      <um-select name="track" label="Study track" [(value)]="track" [options]="tracks" />
      <um-switch name="reminders" [(checked)]="reminders">Send weekly deadline reminders</um-switch>
      <um-checkbox name="terms" [(checked)]="terms" [required]="true">I agree to the syllabus terms</um-checkbox>
      <um-btn type="submit" color="primary">Enroll</um-btn>
      <um-btn type="reset" variant="bordered">Reset</um-btn>
      @if (saved()) { <um-alert color="success" title="Enrollment saved">{{ saved() }}</um-alert> }
    </form>
  \`,
})
export class EnrollmentScreen {
  readonly student = signal('')
  readonly track = signal('web')
  readonly reminders = signal(true)
  readonly terms = signal(false)
  readonly saved = signal('')
}`,
  },
}
