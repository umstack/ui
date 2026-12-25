import { createRoot } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { I18nProvider } from '@umstack/remix/i18n'
import { getActiveDemoI18n, subscribeLocale } from './i18n'

function PlaygroundRemixI18n(handle: Handle<{ renderChild: () => RemixNode }>) {
  let demo = getActiveDemoI18n()
  const unsub = subscribeLocale(() => {
    demo = getActiveDemoI18n()
    if (!handle.signal.aborted) void handle.update()
  })
  handle.signal.addEventListener('abort', unsub, { once: true })
  return () => (
    <I18nProvider locale={demo.locale} direction={demo.direction} locales={demo.locales} wrapper={false}>
      {handle.props.renderChild()}
    </I18nProvider>
  )
}

export function mountRemixWithI18n(container: HTMLElement, renderChild: () => RemixNode): () => void {
  const root = createRoot(container)
  root.render(<PlaygroundRemixI18n renderChild={renderChild} />)
  root.flush()
  return () => root.dispose()
}
