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

export function ThemeProvider(handle: RemixHandle<Theme>, setup: Theme = { dark: false }) {
  handle.context.set(setup)

  return ({ children }: { children?: RemixNode }) => children
}

export function Panel(handle: RemixHandle) {
  let open = true

  return ({ title, tone = 'info', children }: PanelProps) => (
    <section data-tone={tone}>
      <button type="button" mix={[on('click', () => { open = !open; handle.update() })]}>{title}</button>
      {open && children}
    </section>
  )
}

export const Tally = (handle: RemixHandle, count: number) => {
  return (props: { label: string } | { icon: string }) => {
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
