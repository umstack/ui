import '@umstack/core/css/kbd'
import { cls, kbdKeyLabel } from '@umstack/core'
import type { Size, KbdKey } from '@umstack/core'
import { omit, For, type ParentProps } from 'solid-js'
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

export interface KbdProps extends ParentProps {
  size?: Size
  keys?: KbdKey[]
  class?: string
}

export function Kbd(props: KbdProps) {
  const i18n = useI18n()
  const others = omit(props, 'size', 'keys', 'class', 'children')

  return (
    <kbd class={cls('kbd', props.class)} data-size={props.size} {...others}>
      <For each={props.keys}>
        {(key) => (
          <abbr class="kbd-abbr" title={kbdKeyLabel(key, i18n())}>
            {symbols[key]}
          </abbr>
        )}
      </For>
      {props.children && <span>{props.children}</span>}
    </kbd>
  )
}
