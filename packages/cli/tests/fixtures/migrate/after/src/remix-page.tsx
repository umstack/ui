import { on } from '@remix-run/component'
import type { Handle as RemixHandle, RemixNode } from '@remix-run/component'
import { Counter } from '../components/counter'

interface Theme {
  dark: boolean
}

interface PanelProps {
  title: string
  tone?: 'info' | 'warning'
  children?: RemixNode
}

export function ThemeProvider(handle: RemixHandle<{ children?: RemixNode } & { setup?: Theme }, Theme>) {
  let { setup = { dark: false } } = handle.props
  handle.context.set(setup)

  return () => {
    let { children } = handle.props
    return children
  }
}

export function Panel(handle: RemixHandle<PanelProps>) {
  let open = true

  return () => {
    let { title, tone = 'info', children } = handle.props
    return (
    <section data-tone={tone}>
      <button type="button" mix={[on('click', () => { open = !open; handle.update() })]}>{title}</button>
      {open && children}
    </section>
  )
  }
}

export const Tally = (handle: RemixHandle<({ label: string } | { icon: string }) & { setup: number }>) => {
  let { setup: count } = handle.props
  return () => {
    let props = handle.props
    count++
    return <p>{'label' in props ? props.label : props.icon}: {count}</p>
  }
}

// Already current: not a component, or already reads handle.props.
export function createLabel(handle: RemixHandle, text: string) {
  return () => `${handle.id}-${text}`
}

export function Page(handle: RemixHandle<{ name: string }>) {
  return () => (
    <ThemeProvider setup={{ dark: true }}>
      <Panel title={handle.props.name}>
        <Counter setup={{ initial: 3 }} />
        <Tally setup={4} label="Visits" />
      </Panel>
    </ThemeProvider>
  )
}
