import type { CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions } from '@umstack/core'

export type { CodeFieldDiagnostic, CodeFieldLabels }

export interface CodeFieldProps extends CodeFieldOptions {
  name?: string
}
