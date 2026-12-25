import type { ConnectionBarOptions } from '@umstack/core'

export interface ConnectionBarProps extends ConnectionBarOptions {
  class?: string
}

export { default as ConnectionBar } from './ConnectionBar.svelte'
export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'
