/** @jsxImportSource react */
import { useEffect, useState, type ReactNode } from 'react'
import { I18nProvider } from '@umstack/react/i18n'
import { getActiveDemoI18n, subscribeLocale } from './i18n'

export function PlaygroundReactI18n({ children }: { children: ReactNode }) {
  const [demo, setDemo] = useState(getActiveDemoI18n)
  useEffect(() => subscribeLocale(() => setDemo(getActiveDemoI18n())), [])
  return (
    <I18nProvider locale={demo.locale} direction={demo.direction} locales={demo.locales} wrapper={false}>
      {children}
    </I18nProvider>
  )
}
