import { createApp, defineComponent, h, onBeforeUnmount, shallowRef, type App, type VNodeChild } from 'vue'
import { I18nProvider } from '@umstack/vue/i18n'
import { getActiveDemoI18n, subscribeLocale } from './i18n'

const PlaygroundVueI18n = defineComponent({
  name: 'PlaygroundVueI18n',
  setup(_, { slots }) {
    const demo = shallowRef(getActiveDemoI18n())
    const unsub = subscribeLocale(() => { demo.value = getActiveDemoI18n() })
    onBeforeUnmount(unsub)
    return () => h(
      I18nProvider,
      { locale: demo.value.locale, direction: demo.value.direction, locales: demo.value.locales, wrapper: false },
      { default: () => slots.default?.() },
    )
  },
})

/** An app whose content follows the playground language. The content keeps its state when the language changes. */
export function createDemoApp(content: { render: () => VNodeChild }): App {
  const Content = defineComponent(content)
  return createApp({ render: () => h(PlaygroundVueI18n, null, { default: () => h(Content) }) })
}
