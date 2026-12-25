export const motionDurationNames = ['instant', 'fast', 'normal', 'moderate', 'slow', 'slower'] as const
export type MotionDurationName = (typeof motionDurationNames)[number]

export const motionEasingNames = ['standard', 'enter', 'exit', 'spring', 'linear'] as const
export type MotionEasingName = (typeof motionEasingNames)[number]

/** Named motion durations in milliseconds, matching `--um-motion-*` in `theme.css`. */
export const motionDurations: Readonly<Record<MotionDurationName, number>> = {
  instant: 100,
  fast: 150,
  normal: 200,
  moderate: 250,
  slow: 300,
  slower: 500,
}

/** Named motion curves, matching `--um-motion-ease-*` in `theme.css`. */
export const motionEasings: Readonly<Record<MotionEasingName, string>> = {
  standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
  enter: 'cubic-bezier(0, 0, 0.2, 1)',
  exit: 'cubic-bezier(0.4, 0, 1, 1)',
  spring: 'cubic-bezier(0.155, 1.105, 0.295, 1.12)',
  linear: 'linear',
}

/** CSS custom property name for a named duration. */
export function motionDurationToken(name: MotionDurationName): `--um-motion-${MotionDurationName}` {
  return `--um-motion-${name}`
}

/** CSS custom property name for a named easing curve. */
export function motionEasingToken(name: MotionEasingName): `--um-motion-ease-${MotionEasingName}` {
  return `--um-motion-ease-${name}`
}

/** Build a CSS `transition` shorthand backed by the named motion tokens. */
export function motionTransition(
  properties: string | readonly string[],
  duration: MotionDurationName = 'normal',
  easing: MotionEasingName = 'standard',
): string {
  const list = typeof properties === 'string' ? [properties] : properties
  return list
    .map(property => `${property} var(--um-motion-${duration}) var(--um-motion-ease-${easing})`)
    .join(', ')
}
