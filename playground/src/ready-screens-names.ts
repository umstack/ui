import type { FrameworkId } from './framework-preference'

/** Folders of `screens/`. The slug of a screen is `screen-` and its folder. */
export const SCREEN_NAMES = [
  'auth', 'list', 'detail', 'settings', 'members', 'approvals', 'dashboard',
  'chat', 'files', 'notifications', 'audit-log', 'report', 'onboarding', 'shop',
] as const
export type ScreenName = (typeof SCREEN_NAMES)[number]

export function screenFromSlug(slug: string): ScreenName | undefined {
  return SCREEN_NAMES.find(name => slug === `screen-${name}`)
}

/** `AuditLog` for the folder `audit-log`. */
export function screenBaseName(name: ScreenName): string {
  return name.replace(/(^|-)(\w)/g, (_, _dash, letter: string) => letter.toUpperCase())
}

/** Path of the live source of a screen inside `screens/`. */
export function screenFile(name: ScreenName, framework: FrameworkId): string {
  if (framework === 'vue' || framework === 'svelte') return `${name}/${screenBaseName(name)}Screen.${framework}`
  return `${name}/${framework}-${name}.${framework === 'web' || framework === 'angular' ? 'ts' : 'tsx'}`
}
