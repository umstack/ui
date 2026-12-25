import type { ComponentType } from 'react'
import type { Component as SolidComponent } from 'solid-js'
import type { Component as VueComponent } from 'vue'
import type { Component as SvelteComponent } from 'svelte'
import type { Type } from '@angular/core'
import type { Handle, RemixNode } from '@remix-run/component'
import type { FrameworkId } from './framework-preference'
import { screenBaseName, screenFile, type ScreenName } from './ready-screens-names'
import type { LoadScreen, ScreenProps } from './screens/screen'

// Each screen loads its own data type, which only the screen itself knows.
type Props = ScreenProps<any>
type Exports = Record<string, unknown>

/** Every file is its own chunk, so a page loads only the screen and the framework that are open. */
const modules = import.meta.glob<Exports>([
  './screens/*/{react,remix,solid}-*.tsx',
  './screens/*/{angular,web}-*.ts',
  './screens/*/*.{vue,svelte}',
])

const logic = import.meta.glob<Exports>(['./screens/*/*.ts', '!./screens/*/{angular,web}-*.ts'])

/** The request that a screen uses when it gets no `load`, with its sample data. */
export async function sampleRequest(name: ScreenName): Promise<LoadScreen<any>> {
  const exports = await logic[`./screens/${name}/${name}.ts`]!()
  return exports[`load${screenBaseName(name)}`] as LoadScreen<any>
}

/** Mounts the real screen of one framework into `host`. Returns a function that removes it. */
export async function mountReadyScreen(
  framework: FrameworkId, name: ScreenName, host: HTMLElement, props: Props,
): Promise<() => void> {
  const load = modules[`./screens/${screenFile(name, framework)}`]
  if (!load) throw new Error(`${framework} has no "${name}" screen`)
  // Angular libraries need the compiler as soon as they are read, so it comes first.
  if (framework === 'angular') await import('@angular/compiler')
  const exports = await load()
  const component = exports[`${screenBaseName(name)}Screen`] ?? exports.default
  switch (framework) {
    case 'web':
      return (exports[`mount${screenBaseName(name)}Screen`] as (host: HTMLElement, props: Props) => () => void)(host, props)
    case 'react': {
      const [{ createElement }, { createRoot }] = await Promise.all([import('react'), import('react-dom/client')])
      const root = createRoot(host)
      root.render(createElement(component as ComponentType<Props>, props))
      return () => root.unmount()
    }
    case 'remix': {
      const { createElement, createRoot } = await import('@remix-run/component')
      const root = createRoot(host)
      root.render(createElement(component as (handle: Handle<Props>) => () => RemixNode, props))
      return () => root.dispose()
    }
    case 'solid': {
      const { createComponent, render } = await import('@solidjs/web')
      return render(() => createComponent(component as SolidComponent<Props>, props), host)
    }
    case 'vue': {
      const { createApp } = await import('vue')
      const app = createApp(component as VueComponent, { ...props })
      app.mount(host)
      return () => app.unmount()
    }
    case 'svelte': {
      const { flushSync, mount, unmount } = await import('svelte')
      const app = mount(component as SvelteComponent<Props>, { target: host, props })
      flushSync()
      return () => void unmount(app)
    }
    case 'angular':
      return (await import('./ready-screens-angular')).mountAngularScreen(component as Type<unknown>, host, props)
  }
}
