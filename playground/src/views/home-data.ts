import type { DocsPageRoute } from '../docs-pages'
import type { FrameworkId } from '../framework-preference'
import type { MessageKey } from '../i18n'

export const HOME_GITHUB_URL = 'https://github.com/umstack/ui'
export const HOME_SIZE_CHECKED_DATE = '31 December 2026'

export interface SizeComparisonRow {
  readonly id: string
  readonly docLabel: string
  readonly labelKey?: MessageKey
  readonly sizeKb: number
  readonly isUmstack: boolean
}

/**
 * Six React parts (button, text field with label and error, checkbox, select, dialog, tabs),
 * esbuild + gzip, React excluded. Verified against docs/comparison.md by playground/tests/home-landing.test.mjs.
 */
export const HOME_SIZE_ENTRIES: readonly SizeComparisonRow[] = [
  { id: 'umstack-native', docLabel: 'umstack, native select', labelKey: 'home.sizeRowNative', sizeKb: 15.1, isUmstack: true },
  { id: 'umstack-rich', docLabel: 'umstack, `RichSelect` instead', labelKey: 'home.sizeRowRich', sizeKb: 22.0, isUmstack: true },
  { id: 'radix', docLabel: 'Radix (has no button or text field)', labelKey: 'home.sizeRowRadix', sizeKb: 46.6, isUmstack: false },
  { id: 'ark-ui', docLabel: 'Ark UI (has no button)', labelKey: 'home.sizeRowArk', sizeKb: 53.4, isUmstack: false },
  { id: 'mantine', docLabel: 'Mantine', sizeKb: 62.8, isUmstack: false },
  { id: 'react-aria', docLabel: 'React Aria Components', sizeKb: 66.6, isUmstack: false },
  { id: 'base-ui', docLabel: 'Base UI', sizeKb: 70.1, isUmstack: false },
  { id: 'material-ui', docLabel: 'Material UI', sizeKb: 77.1, isUmstack: false },
  { id: 'heroui', docLabel: 'HeroUI', sizeKb: 105.9, isUmstack: false },
  { id: 'chakra-ui', docLabel: 'Chakra UI', sizeKb: 117.0, isUmstack: false },
]

export const HOME_SIZE_MAX_KB = 120
const nativeSelectEntry = HOME_SIZE_ENTRIES.find(row => row.id === 'umstack-native')
export const HOME_NATIVE_SELECT_KB = nativeSelectEntry ? nativeSelectEntry.sizeKb : 15.1

export interface FrameworkSnippet {
  readonly packageName: string
  readonly language: string
  readonly exportsUsed: readonly string[]
  readonly code: string
}

/**
 * Concise, verified snippets showing the same native form controls across all seven packages.
 * Checked against each package's src/index.ts exports by playground/tests/home-landing.test.mjs.
 */
export const HOME_FRAMEWORK_SNIPPETS: Readonly<Record<FrameworkId, FrameworkSnippet>> = {
  web: {
    packageName: '@umstack/web',
    language: 'html',
    exportsUsed: ['UmSelect', 'UmButton'],
    code: `<form>
  <um-select name="role" label="Role" value="dev"
    options='[{"value":"dev","label":"Developer"},{"value":"design","label":"Designer"}]'>
  </um-select>
  <um-button type="submit" color="primary">Send invite</um-button>
</form>

<script type="module">
  import '@umstack/web'
  import '@umstack/core/css'
</script>`,
  },
  react: {
    packageName: '@umstack/react',
    language: 'tsx',
    exportsUsed: ['Button', 'Select'],
    code: `import { Button, Select } from '@umstack/react'
import '@umstack/core/css'

const roles = [
  { value: 'dev', label: 'Developer' },
  { value: 'design', label: 'Designer' },
]

export function InviteForm() {
  return (
    <form>
      <Select name="role" label="Role" defaultValue="dev" options={roles} />
      <Button type="submit" color="primary">Send invite</Button>
    </form>
  )
}`,
  },
  vue: {
    packageName: '@umstack/vue',
    language: 'vue',
    exportsUsed: ['Button', 'Select'],
    code: `<script setup lang="ts">
import { Button, Select } from '@umstack/vue'
import '@umstack/core/css'

const roles = [
  { value: 'dev', label: 'Developer' },
  { value: 'design', label: 'Designer' },
]
</script>

<template>
  <form>
    <Select name="role" label="Role" default-value="dev" :options="roles" />
    <Button type="submit" color="primary">Send invite</Button>
  </form>
</template>`,
  },
  svelte: {
    packageName: '@umstack/svelte',
    language: 'svelte',
    exportsUsed: ['Button', 'Select'],
    code: `<script lang="ts">
  import { Button, Select } from '@umstack/svelte'
  import '@umstack/core/css'

  const roles = [
    { value: 'dev', label: 'Developer' },
    { value: 'design', label: 'Designer' },
  ]
</script>

<form>
  <Select name="role" label="Role" defaultValue="dev" options={roles} />
  <Button type="submit" color="primary">Send invite</Button>
</form>`,
  },
  solid: {
    packageName: '@umstack/solid',
    language: 'tsx',
    exportsUsed: ['Button', 'Select'],
    code: `import { Button, Select } from '@umstack/solid'
import '@umstack/core/css'

const roles = [
  { value: 'dev', label: 'Developer' },
  { value: 'design', label: 'Designer' },
]

export function InviteForm() {
  return (
    <form>
      <Select name="role" label="Role" defaultValue="dev" options={roles} />
      <Button type="submit" color="primary">Send invite</Button>
    </form>
  )
}`,
  },
  angular: {
    packageName: '@umstack/angular',
    language: 'ts',
    exportsUsed: ['UmButton', 'UmSelect'],
    code: `import { Component } from '@angular/core'
import { UmButton, UmSelect } from '@umstack/angular'
import '@umstack/core/css'

@Component({
  selector: 'app-invite-form',
  imports: [UmButton, UmSelect],
  template: \`
    <form>
      <um-select name="role" label="Role" defaultValue="dev" [options]="roles" />
      <um-btn type="submit" color="primary">Send invite</um-btn>
    </form>
  \`,
})
export class InviteForm {
  readonly roles = [
    { value: 'dev', label: 'Developer' },
    { value: 'design', label: 'Designer' },
  ]
}`,
  },
  remix: {
    packageName: '@umstack/remix',
    language: 'tsx',
    exportsUsed: ['Button', 'Select'],
    code: `import { Button, Select } from '@umstack/remix'
import '@umstack/core/css'

const roles = [
  { value: 'dev', label: 'Developer' },
  { value: 'design', label: 'Designer' },
]

export function InviteForm() {
  return () => (
    <form>
      <Select name="role" label="Role" defaultValue="dev" options={roles} />
      <Button setup={{ type: 'submit', color: 'primary' }}>Send invite</Button>
    </form>
  )
}`,
  },
}

export interface HomePageGroup {
  readonly id: 'learn' | 'tools' | 'move'
  readonly titleKey: MessageKey
  readonly routes: readonly DocsPageRoute[]
}

export const HOME_PAGE_GROUPS: readonly HomePageGroup[] = [
  {
    id: 'learn',
    titleKey: 'home.groupLearn',
    routes: ['getting-started', 'guides', 'which-component', 'real-apps'],
  },
  {
    id: 'tools',
    titleKey: 'home.groupTools',
    routes: ['theme-builder', 'localization', 'developer-tools', 'agent-tools', 'props-manifest'],
  },
  {
    id: 'move',
    titleKey: 'home.groupMove',
    routes: ['frameworks-compare', 'migration', 'changelog'],
  },
]
