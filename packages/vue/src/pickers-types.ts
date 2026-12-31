import type {
  CountryPickerOptions,
  CurrencyPickerOptions,
  EmojiPickerOptions,
  FilterBuilderOptions,
  InputVariant,
  LanguagePickerOptions,
  MentionFieldOptions,
  Radius,
  Size,
  TimeZonePickerOptions,
} from '@umstack/core'

export interface PickerAppearanceProps {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
}

export interface CountryPickerProps extends PickerAppearanceProps, CountryPickerOptions {}
export interface LanguagePickerProps extends PickerAppearanceProps, LanguagePickerOptions {}
export interface TimeZonePickerProps extends PickerAppearanceProps, TimeZonePickerOptions {}
export interface CurrencyPickerProps extends PickerAppearanceProps, CurrencyPickerOptions {}

export interface MentionFieldProps extends PickerAppearanceProps, MentionFieldOptions {
  mentionsName?: string
}

export interface FilterBuilderProps extends FilterBuilderOptions {
  name?: string
}

export interface EmojiPickerProps extends PickerAppearanceProps, EmojiPickerOptions {}
