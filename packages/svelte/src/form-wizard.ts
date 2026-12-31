import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep, FormWizardValues } from '@umstack/core'

export interface FormWizardProps
  extends FormWizardOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FormWizardOptions> {
  children?: Snippet
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: FormWizardValues) => void
  onComplete?: (values: FormWizardValues) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
}

export { default as FormWizard } from './FormWizard.svelte'
export type { FormWizardDraft, FormWizardLabels, FormWizardStep, FormWizardValues }
