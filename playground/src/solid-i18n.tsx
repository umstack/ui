/** @jsxImportSource @solidjs/web */
import { createSignal, onCleanup } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { I18nProvider } from '@umstack/solid/i18n'
import { getActiveDemoI18n, subscribeLocale } from './i18n'

export function PlaygroundSolidI18n(props: { children: JSX.Element }) {
  const [demo, setDemo] = createSignal(getActiveDemoI18n())
  onCleanup(subscribeLocale(() => setDemo(getActiveDemoI18n())))
  return (
    <I18nProvider locale={demo().locale} direction={demo().direction} locales={demo().locales} wrapper={false}>
      {props.children}
    </I18nProvider>
  )
}
