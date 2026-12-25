import type {
  DurationFieldOptions,
  InputVariant,
  LabelPlacement,
  MonthPickerOptions,
  Radius,
  RepeatRuleOptions,
  SemanticColor,
  Size,
  WeekPickerOptions,
  WorkingHoursOptions,
} from '@umstack/core'

export interface MonthPickerProps extends MonthPickerOptions {
  color?: SemanticColor
  name?: string
}

export interface WeekPickerProps extends WeekPickerOptions {
  color?: SemanticColor
  name?: string
}

export interface DurationFieldProps extends DurationFieldOptions {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  name?: string
  minutesName?: string
}

export interface WorkingHoursProps extends WorkingHoursOptions {
  name?: string
}

export interface RepeatRuleProps extends RepeatRuleOptions {
  color?: SemanticColor
  name?: string
}
