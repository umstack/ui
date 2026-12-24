import type { Edit } from '../edits'
import { inputDefaultValue } from './input-default-value'
import { remixComponentProps } from './remix-component-props'

export interface ManualChange {
  /** Offset in the source, used to report a line number. */
  offset: number
  message: string
}

export interface MigrationResult {
  edits: Edit[]
  manual: ManualChange[]
}

export interface Migration {
  /** Kebab-case name used by `--only`. Never reuse or rename one. */
  name: string
  /** Date of the breaking change, or the release that contains it once there are releases. */
  changed: string
  summary: string
  /** Paths, with forward slashes, that the migration wants to read. */
  files: RegExp
  /** Must return no edits for source it has already migrated. */
  migrate(path: string, source: string): MigrationResult
}

/** Oldest first: every run applies them in this order. */
export const migrations: readonly Migration[] = [remixComponentProps, inputDefaultValue]
