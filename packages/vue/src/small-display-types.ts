import type {
  CountUpOptions,
  CountdownOptions,
  ErrorPageOptions,
  MeterOptions,
  ReactionBarOptions,
  RelativeTimeOptions,
  ResultPageOptions,
  SettingsListOptions,
  StatusDotOptions,
  WatermarkOptions,
} from '@umstack/core'

export interface RelativeTimeProps extends RelativeTimeOptions {}
export interface CountdownProps extends Omit<CountdownOptions, 'onTick' | 'onComplete'> {}
export interface CountUpProps extends Omit<CountUpOptions, 'onComplete'> {}
export interface MeterProps extends MeterOptions {}
export interface StatusDotProps extends StatusDotOptions {}
export interface ReactionBarProps extends Omit<ReactionBarOptions, 'onToggle' | 'onAdd' | 'onReactionsChange'> {}
export interface ResultPageProps extends ResultPageOptions {}
export interface ErrorPageProps extends Omit<ErrorPageOptions, 'onReconnect'> {}
export interface SettingsListProps extends Omit<SettingsListOptions, 'onItemChange' | 'onValuesChange'> {}
export interface WatermarkProps extends WatermarkOptions {}
