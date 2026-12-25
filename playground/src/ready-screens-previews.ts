import './ready-screens-previews.css'
import { getContentLocale, t } from './i18n'
import { FRAMEWORK_IDS, FRAMEWORK_LABELS, getPreferredFramework, type FrameworkId } from './framework-preference'
import { mountReadyScreen, sampleRequest } from './ready-screens-mount'
import { SCREEN_NAMES, type ScreenName } from './ready-screens-names'
import type { LoadScreen } from './screens/screen'

type Cleanup = () => void
const STATES = ['ready', 'loading', 'empty', 'error'] as const
type ShownState = (typeof STATES)[number]

const texts = {
  en: {
    framework: 'Framework',
    state: 'First answer',
    states: { ready: 'Sample data', loading: 'No answer yet', empty: 'Nothing found', error: 'Request failed' },
    note: 'All data is invented. Nothing is sent or stored.',
  },
  uk: {
    framework: 'Фреймворк',
    state: 'Перша відповідь',
    states: { ready: 'Дані для прикладу', loading: 'Відповіді ще немає', empty: 'Нічого не знайдено', error: 'Помилка запиту' },
    note: 'Усі дані вигадані. Нічого не надсилається і не зберігається.',
  },
}

/**
 * The request for the chosen state. Only the first answer is empty or failed: the button on the screen
 * asks again and gets the sample data, the way it would after a real problem.
 */
export function requestFor(state: ShownState, sample: LoadScreen<unknown>, delay = 600): LoadScreen<unknown> {
  if (state === 'ready') return sample
  if (state === 'loading') return () => new Promise(() => {})
  let isFirst = true
  return async (locale, signal) => {
    if (isFirst) {
      isFirst = false
      return { status: state }
    }
    await new Promise(resolve => setTimeout(resolve, delay))
    return sample(locale, signal)
  }
}

function createSelect<Value extends string>(
  label: string, options: readonly Value[], labels: Record<Value, string>, value: Value, name: string,
): [HTMLLabelElement, HTMLSelectElement] {
  const select = document.createElement('select')
  select.dataset[name] = ''
  for (const option of options) select.add(new Option(labels[option], option))
  select.value = value
  const field = document.createElement('label')
  field.className = 'ready-screen__field'
  field.append(label, select)
  return [field, select]
}

export function createReadyScreenPreview(name: ScreenName, mount = mountReadyScreen, sample = sampleRequest) {
  return (container: HTMLElement): Cleanup => {
    const locale = getContentLocale()
    const words = texts[locale]
    const [frameworkField, frameworkSelect] = createSelect(words.framework, FRAMEWORK_IDS, FRAMEWORK_LABELS, getPreferredFramework(), 'readyFramework')
    const [stateField, stateSelect] = createSelect(words.state, STATES, words.states, 'ready', 'readyState')
    const note = document.createElement('p')
    note.className = 'ready-screen__note'
    note.textContent = words.note
    const toolbar = document.createElement('div')
    toolbar.className = 'ready-screen__toolbar'
    toolbar.append(frameworkField, stateField, note)
    const stage = document.createElement('div')
    stage.dataset.readyScreen = name
    container.replaceChildren(toolbar, stage)

    const events = new AbortController()
    let generation = 0
    let cleanup: Cleanup | undefined

    const show = async () => {
      const current = ++generation
      const framework = frameworkSelect.value as FrameworkId
      cleanup?.()
      cleanup = undefined

      const loading = document.createElement('p')
      loading.className = 'preview__loading'
      loading.setAttribute('role', 'status')
      loading.textContent = t('preview.loadingAdapter', { framework: FRAMEWORK_LABELS[framework] })
      stage.replaceChildren(loading)

      const host = document.createElement('div')
      try {
        const load = requestFor(stateSelect.value as ShownState, await sample(name))
        if (current !== generation) return
        stage.append(host)
        const stop = await mount(framework, name, host, { locale, headingLevel: 3, load })
        if (current !== generation) return stop()
        cleanup = stop
        loading.remove()
      } catch (error) {
        if (current === generation) showError(framework, error)
      }
    }

    const showError = (framework: FrameworkId, error: unknown) => {
      const box = document.createElement('div')
      box.className = 'preview__error'
      box.setAttribute('role', 'alert')
      const title = document.createElement('p')
      title.className = 'preview__error-title'
      title.textContent = t('preview.loadAdapterError', { framework: FRAMEWORK_LABELS[framework] })
      const detail = document.createElement('p')
      detail.className = 'preview__error-detail'
      detail.textContent = error instanceof Error ? error.message : String(error)
      const retry = document.createElement('button')
      retry.type = 'button'
      retry.className = 'preview__retry'
      retry.textContent = t('preview.retry')
      retry.addEventListener('click', () => {
        frameworkSelect.focus()
        void show()
      }, { signal: events.signal })
      box.append(title, detail, retry)
      stage.replaceChildren(box)
    }

    // The sample links lead to pages of an invented site, so they must not leave this one.
    stage.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (link && !link.hasAttribute('download') && link.getAttribute('target') !== '_blank') event.preventDefault()
    }, { signal: events.signal })
    frameworkSelect.addEventListener('change', () => { void show() }, { signal: events.signal })
    stateSelect.addEventListener('change', () => { void show() }, { signal: events.signal })
    void show()

    return () => {
      generation++
      events.abort()
      cleanup?.()
      cleanup = undefined
      container.replaceChildren()
    }
  }
}

export const readyScreenPreviews: Record<string, (container: HTMLElement) => Cleanup> = Object.fromEntries(
  SCREEN_NAMES.map(name => [`screen-${name}`, createReadyScreenPreview(name)]),
)
