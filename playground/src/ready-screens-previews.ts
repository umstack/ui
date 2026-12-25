import './ready-screens.css'
import { getLocale, t } from './i18n'
import { FRAMEWORK_IDS, FRAMEWORK_LABELS, type FrameworkId } from './framework-preference'
import {
  getScreenChromeCopy,
  READY_SCREEN_SLUGS,
  type ReadyScreenSlug,
  type ScreenViewState,
} from './ready-screens-data'
import { mountWebReadyScreen, type ReadyScreenMountOptions } from './ready-screens-web'

type Cleanup = () => void
type ScreenMountFn = (
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
) => Cleanup | Promise<Cleanup>

export type ReadyScreenFrameworkLoaders = Record<FrameworkId, () => Promise<ScreenMountFn>>

export const defaultReadyScreenLoaders: ReadyScreenFrameworkLoaders = {
  web: async () => mountWebReadyScreen,
  remix: async () => (await import('./remix-ready-screens')).mountRemixReadyScreen,
  react: async () => (await import('./react-ready-screens')).mountReactReadyScreen,
  vue: async () => (await import('./vue-ready-screens')).mountVueReadyScreen,
  svelte: async () => {
    const [{ mount, unmount }, { default: Screen }] = await Promise.all([
      import('svelte'),
      import('./SvelteReadyScreens.svelte'),
    ])
    return (target, slug, options) => {
      const app = mount(Screen, { target, props: { slug, options } })
      return () => { void unmount(app) }
    }
  },
  solid: async () => (await import('./solid-ready-screens')).mountSolidReadyScreen,
  angular: async () => (await import('./angular-ready-screens')).mountAngularReadyScreen,
}

function formatError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim()
  return String(error)
}

export function createReadyScreenPreview(
  slug: ReadyScreenSlug,
  loaders: ReadyScreenFrameworkLoaders = defaultReadyScreenLoaders,
): (container: HTMLElement) => Cleanup {
  return (container: HTMLElement) => {
    const locale = getLocale()
    const chrome = getScreenChromeCopy(locale)

    const root = document.createElement('div')
    root.className = 'rs-preview'

    const toolbar = document.createElement('div')
    toolbar.className = 'rs-toolbar'

    const controls = document.createElement('div')
    controls.className = 'rs-toolbar__group'

    const fwLabel = document.createElement('label')
    fwLabel.className = 'rs-toolbar__label'
    fwLabel.textContent = chrome.frameworkLabel

    const fwSelect = document.createElement('select')
    fwSelect.className = 'rs-toolbar__select'
    fwSelect.dataset.readyFramework = 'true'
    fwSelect.setAttribute('aria-label', chrome.frameworkLabel)
    for (const fw of FRAMEWORK_IDS) {
      fwSelect.add(new Option(FRAMEWORK_LABELS[fw], fw))
    }
    fwSelect.value = 'web'
    fwLabel.append(fwSelect)

    const stateLabel = document.createElement('label')
    stateLabel.className = 'rs-toolbar__label'
    stateLabel.textContent = chrome.stateLabel

    const stateSelect = document.createElement('select')
    stateSelect.className = 'rs-toolbar__select'
    stateSelect.dataset.readyState = 'true'
    stateSelect.setAttribute('aria-label', chrome.stateLabel)
    for (const key of ['ready', 'empty', 'loading', 'error'] as const) {
      stateSelect.add(new Option(chrome.states[key], key))
    }
    stateSelect.value = 'ready'
    stateLabel.append(stateSelect)

    const notice = document.createElement('p')
    notice.className = 'rs-toolbar__notice'
    notice.textContent = chrome.demoNotice

    controls.append(fwLabel, stateLabel)
    toolbar.append(controls, notice)

    const stage = document.createElement('div')
    stage.className = 'rs-stage'
    root.append(toolbar, stage)
    container.replaceChildren(root)

    let activeFramework: FrameworkId = 'web'
    let activeState: ScreenViewState = 'ready'
    let generation = 0
    let activeCleanup: Cleanup | undefined
    const events = new AbortController()

    const requestState = (next: ScreenViewState) => {
      activeState = next
      stateSelect.value = next
      void mountActive()
    }

    const mountActive = async () => {
      const current = ++generation
      activeCleanup?.()
      activeCleanup = undefined
      stage.replaceChildren()
      stage.removeAttribute('aria-busy')

      const options: ReadyScreenMountOptions = {
        locale,
        viewState: activeState,
        onRequestState: requestState,
      }

      // Mount Web Components synchronously so initial render has zero async flicker.
      if (activeFramework === 'web' && loaders.web === defaultReadyScreenLoaders.web) {
        const host = document.createElement('div')
        stage.append(host)
        activeCleanup = mountWebReadyScreen(host, slug, options)
        return
      }

      const fwName = FRAMEWORK_LABELS[activeFramework]
      const loading = document.createElement('div')
      loading.className = 'preview__loading'
      loading.setAttribute('role', 'status')
      loading.textContent = t('preview.loadingAdapter', { framework: fwName })
      stage.setAttribute('aria-busy', 'true')
      stage.append(loading)

      const host = document.createElement('div')
      host.hidden = true
      stage.append(host)

      try {
        const mount = await loaders[activeFramework]()
        if (current !== generation) return
        host.hidden = false
        const stop = await mount(host, slug, options)
        if (current !== generation) {
          stop()
          return
        }
        loading.remove()
        stage.removeAttribute('aria-busy')
        activeCleanup = stop
      } catch (error) {
        if (current !== generation) return
        stage.removeAttribute('aria-busy')

        const box = document.createElement('div')
        box.className = 'preview__error'
        box.setAttribute('role', 'alert')

        const title = document.createElement('p')
        title.className = 'preview__error-title'
        title.textContent = t('preview.loadAdapterError', { framework: fwName })

        const detail = document.createElement('p')
        detail.className = 'preview__error-detail'
        detail.textContent = formatError(error)

        const retry = document.createElement('button')
        retry.type = 'button'
        retry.className = 'preview__retry'
        retry.textContent = t('preview.retry')
        retry.addEventListener('click', () => { void mountActive() }, { signal: events.signal })

        box.append(title, detail, retry)
        stage.replaceChildren(box)
      }
    }

    fwSelect.addEventListener('change', () => {
      activeFramework = fwSelect.value as FrameworkId
      void mountActive()
    }, { signal: events.signal })

    stateSelect.addEventListener('change', () => {
      activeState = stateSelect.value as ScreenViewState
      void mountActive()
    }, { signal: events.signal })

    void mountActive()

    return () => {
      generation++
      events.abort()
      activeCleanup?.()
      activeCleanup = undefined
      container.replaceChildren()
    }
  }
}

export const readyScreenPreviews: Record<ReadyScreenSlug, (container: HTMLElement) => Cleanup> = Object.fromEntries(
  READY_SCREEN_SLUGS.map(slug => [slug, createReadyScreenPreview(slug)]),
) as Record<ReadyScreenSlug, (container: HTMLElement) => Cleanup>
