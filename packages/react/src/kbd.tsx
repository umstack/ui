import '@umstack/core/css/kbd'
import { kbdKeyLabel } from '@umstack/core'
import type { Size, KbdKey } from '@umstack/core'
import type { ReactNode, Ref } from 'react'
import { cls } from './cls.js'
import { useI18n } from './i18n.js'

const symbols: Record<KbdKey, string> = {
  command: '\u2318',
  shift: '\u21E7',
  ctrl: '\u2303',
  option: '\u2325',
  enter: '\u21B5',
  delete: '\u232B',
  escape: '\u238B',
  tab: '\u21E5',
  capslock: '\u21EA',
  up: '\u2191',
  right: '\u2192',
  down: '\u2193',
  left: '\u2190',
  pageup: '\u21DE',
  pagedown: '\u21DF',
  home: '\u2196',
  end: '\u2198',
  help: '?',
  space: '\u2423',
}

export interface KbdProps {
  size?: Size
  keys?: KbdKey[]
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Kbd({
  size,
  keys,
  className,
  children,
  ref,
}: KbdProps) {
  const i18n = useI18n()
  return (
    <kbd ref={ref} className={cls('kbd', className)} data-size={size}>
      {keys?.map((key) => (
        <abbr key={key} className="kbd-abbr" title={kbdKeyLabel(key, i18n)}>
          {symbols[key]}
        </abbr>
      ))}
      {children && <span>{children}</span>}
    </kbd>
  )
}
