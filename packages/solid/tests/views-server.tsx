import { renderToString } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import * as views from './views.js'

/** Runs in Vite's server build, where Solid writes strings instead of elements. */
export function renderViewComponent(name: keyof typeof views, props: object): string {
  const View = views[name] as (props: object) => JSX.Element
  return renderToString(() => <View {...props} />)
}
