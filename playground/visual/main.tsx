import '@fontsource-variable/inter'
import '@umstack/core/css/preflight'
import '@umstack/core/css'
import './page.css'
import type { AngularScene, Scene, SceneActions } from './scene'

declare global {
  interface Window {
    /** Set once the scene is mounted. */
    sceneActions?: SceneActions
  }
}

async function mountReact(root: HTMLElement, scene: Scene) {
  const [{ createRoot }, { flushSync }] = await Promise.all([import('react-dom/client'), import('react-dom')])
  flushSync(() => createRoot(root).render(scene.react()))
}

async function mountWeb(root: HTMLElement, scene: Scene) {
  await import('@umstack/web')
  if (typeof scene.web === 'string') root.innerHTML = scene.web
  else scene.web(root)
}

async function mountAngular(root: HTMLElement, load: () => Promise<AngularScene>) {
  await import('@angular/compiler')
  const [{ Component, createComponent, provideZonelessChangeDetection }, { createApplication }, scene] =
    await Promise.all([import('@angular/core'), import('@angular/platform-browser'), load()])
  const SceneHost = Component({ template: scene.template, imports: [...scene.imports] })(class {})
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  app.attachView(createComponent(SceneHost, { environmentInjector: app.injector, hostElement: root }).hostView)
  await app.whenStable()
}

const query = new URLSearchParams(location.search)
const name = query.get('scene')
const renderer = query.get('renderer')
const theme = query.get('theme')
if (theme) document.documentElement.dataset.theme = theme

// Components that measure text, such as Tabs, must not measure it in a fallback font.
await document.fonts.load('1em "Inter Variable"')

const load = import.meta.glob<Scene>('./scenes/*.tsx', { import: 'default' })[`./scenes/${name}.tsx`]
const root = document.getElementById('scene')
if (!load || !root) throw new Error(`Unknown scene: ${name}`)
const scene = await load()

if (renderer === 'react') await mountReact(root, scene)
else if (renderer === 'web') await mountWeb(root, scene)
else if (renderer === 'angular' && scene.angular) await mountAngular(root, scene.angular)
else throw new Error(`Scene ${name} has no ${renderer} renderer`)

window.sceneActions = { steps: scene.steps, viewport: scene.viewport }
