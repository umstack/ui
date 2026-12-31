import type { SessionWarningOptions } from '@umstack/core'

export interface SessionWarningProps extends SessionWarningOptions {
  class?: string
}

export { default as SessionWarning } from './SessionWarning.svelte'
export type { SessionWarningOptions } from '@umstack/core'
